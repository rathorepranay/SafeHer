from flask import Flask, jsonify, request
from flask_cors import CORS
import json
import os
import requests
from shapely.geometry import shape, Point

app = Flask(__name__)
CORS(app)

GEOJSON_PATH = 'crime_risk_map.geojson'

# Global cache for the polygons to speed up Point-in-Polygon checks
districts_cache = []

def load_districts():
    global districts_cache
    if not os.path.exists(GEOJSON_PATH):
        print("Risk map not found. Cannot load district polygons.")
        return
    with open(GEOJSON_PATH, 'r') as f:
        data = json.load(f)
    
    for feature in data.get('features', []):
        try:
            geom = shape(feature['geometry'])
            props = feature['properties']
            districts_cache.append({
                'name': props.get('District', 'Unknown'),
                'risk_score': props.get('Risk_Score', 0),
                'geom': geom
            })
        except Exception as e:
            print(f"Error parsing geometry: {e}")

load_districts()

@app.route('/crime-map', methods=['GET'])
def get_crime_map():
    if not os.path.exists(GEOJSON_PATH):
        return jsonify({"error": "Risk map not generated yet. Run risk_engine.py first."}), 404
    
    try:
        with open(GEOJSON_PATH, 'r') as f:
            data = json.load(f)
        return jsonify(data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/safest-route', methods=['GET'])
def get_safest_route():
    start_lat = request.args.get('start_lat')
    start_lon = request.args.get('start_lon')
    end_lat = request.args.get('end_lat')
    end_lon = request.args.get('end_lon')
    time_of_day = request.args.get('time_of_day', 'day') # 'day' or 'night'
    
    if not all([start_lat, start_lon, end_lat, end_lon]):
        return jsonify({"error": "Missing coordinates. Must provide start_lat, start_lon, end_lat, end_lon"}), 400
    safe_points = []
    if time_of_day == 'night':
        try:
            pad = 0.06
            south = min(float(start_lat), float(end_lat)) - pad
            north = max(float(start_lat), float(end_lat)) + pad
            west = min(float(start_lon), float(end_lon)) - pad
            east = max(float(start_lon), float(end_lon)) + pad
            # Request all relevant infrastructures from OpenStreetMap natively
            # Implement graceful degradation: drop StreetLamps if BBOX is too monstrous and crashes OSRM
            try:
                overpass_q = f'[out:json][timeout:15];(nwr["amenity"="police"]({south},{west},{north},{east});nwr["man_made"="surveillance"]({south},{west},{north},{east});nwr["highway"="street_lamp"]({south},{west},{north},{east}););out center;'
                poi_resp = requests.get("https://overpass-api.de/api/interpreter", params={'data': overpass_q}, timeout=15)
                if poi_resp.status_code != 200:
                    raise Exception("Overpass Density Timeout")
                data = poi_resp.json()
            except Exception as e:
                # Self-healing fallback: Salvalge the query by dropping the lightbulbs
                overpass_q = f'[out:json][timeout:10];(nwr["amenity"="police"]({south},{west},{north},{east});nwr["man_made"="surveillance"]({south},{west},{north},{east}););out center;'
                poi_resp = requests.get("https://overpass-api.de/api/interpreter", params={'data': overpass_q}, timeout=10)
                data = poi_resp.json() if poi_resp.status_code == 200 else {'elements': []}
                
            for e in data.get('elements', []):
                if 'center' in e:
                    safe_points.append((e['center']['lon'], e['center']['lat']))
                elif 'lat' in e:
                    safe_points.append((e['lon'], e['lat']))
        except Exception as e:
            print("Overpass backend fetch failed or timed out during calculation:", e)

    osrm_base = "http://router.project-osrm.org/route/v1/driving"
    urls_to_fetch = [
        f"{osrm_base}/{start_lon},{start_lat};{end_lon},{end_lat}?alternatives=true&geometries=geojson&overview=full"
    ]
    
    # AI Waypoint Magnetism: Force OSRM to literally calculate routes physically bending to safe points
    if time_of_day == 'night' and safe_points:
        import math
        def euclidean(lon1, lat1, lon2, lat2):
            return math.sqrt((lon1-lon2)**2 + (lat1-lat2)**2)
            
        sp_sorted = []
        for sp in safe_points:
            # Calculate detour penalty (Start -> SP -> End) against direct line
            detour = euclidean(float(start_lon), float(start_lat), sp[0], sp[1]) + euclidean(sp[0], sp[1], float(end_lon), float(end_lat))
            sp_sorted.append((detour, sp))
            
        sp_sorted.sort(key=lambda x: x[0])
        
        # Generate up to 10 wildly distributed OSRM detours (testing both straight-line hugs and massive detours)
        step = max(1, len(sp_sorted) // 10)
        best_waypoints = sp_sorted[::step][:10]
        for detour, sp in best_waypoints:
            urls_to_fetch.append(f"{osrm_base}/{start_lon},{start_lat};{sp[0]},{sp[1]};{end_lon},{end_lat}?alternatives=false&geometries=geojson&overview=full")
            
    routes = []
    for url in urls_to_fetch:
        try:
            resp = requests.get(url)
            data = resp.json()
            if data.get('code') == 'Ok':
                routes.extend(data.get('routes', []))
        except:
            pass

    if not routes:
        return jsonify({"error": "No routes found"}), 404

    # Evaluate routes exactly matching the mathematical model
    evaluated_routes = []
    
    for route in routes:
        coords = route['geometry']['coordinates']
        distance = route.get('distance', 0)
        duration = route.get('duration', 0)
        
        total_risk = 0
        safety_bonus = 0
        districts_crossed = set()
        
        # Sub-sample to speed up Point-in-Polygon
        sample_step = max(1, len(coords) // 50)
        sampled_coords = coords[::sample_step]
        
        for lon, lat in sampled_coords:
            pt = Point(lon, lat)
            for d in districts_cache:
                if d['geom'].contains(pt):
                    total_risk += d['risk_score']
                    districts_crossed.add(d['name'])
                    break
            
        # AI Check proximity to known safe points on EVERY single coordinate natively
        for lon, lat in coords:
            for sp_lon, sp_lat in safe_points:
                # Roughly 0.01 degrees is ~1km. If within ~400m (0.004 degrees), grant a huge risk reduction
                if abs(lon - sp_lon) < 0.004 and abs(lat - sp_lat) < 0.004:
                    safety_bonus += 300 # Massive risk reduction pulling AI gravity
                    break # Stop checking other safe points for this specific vertex
        
        # Apply the infrastructure bonus shrinking the cumulative threat scaling
        adjusted_risk = total_risk - safety_bonus
        
        evaluated_routes.append({
            "route": route,
            "distance": distance,
            "duration": duration,
            "raw_risk": adjusted_risk,
            "districts_crossed": list(districts_crossed)
        })
        
    if not evaluated_routes:
        return jsonify({"error": "Failed to evaluate routes"}), 500
        
    # Safely normalize risk allowing massive Negative Gravity Wells (where safety far outweighs underlying risk)
    max_dist = max(r['distance'] for r in evaluated_routes) or 1
    min_raw_risk = min(r['raw_risk'] for r in evaluated_routes)
    max_raw_risk = max(r['raw_risk'] for r in evaluated_routes)
    risk_range = (max_raw_risk - min_raw_risk) if (max_raw_risk - min_raw_risk) > 0 else 1
    
    best_route = None
    min_route_risk = float('inf')
    
    for r in evaluated_routes:
        # Normalize mathematically between 0 and 1 based purely on relative route superiority
        normalized_risk = (r['raw_risk'] - min_raw_risk) / risk_range
        
        # Dynamic Time Assessment Optimization
        if time_of_day == 'night':
             # Night-Time Modifier: Aggressive safety priority (90% Safety vs 10% Distance)
             score = (r['distance'] / max_dist) * 0.1 + normalized_risk * 0.9
        else:
             # Day-Time Modifier: Balanced routing (60% Safety vs 40% Distance)
             score = (r['distance'] / max_dist) * 0.4 + normalized_risk * 0.6
             
        r['hybrid_score'] = score
        if score < min_route_risk:
            min_route_risk = score
            best_route = r

    return jsonify({
        "status": "success",
        "best_route": best_route,
        "all_routes": evaluated_routes
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
