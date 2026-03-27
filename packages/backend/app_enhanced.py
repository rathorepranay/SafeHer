"""
Enhanced Flask app with offline bundle API routes
Integrates offline_bundle_routes.py with existing app.py
Includes authentication system
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import json
import os
import requests
from shapely.geometry import shape, Point
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Import offline bundle routes
from offline_bundle_routes import register_offline_bundle_routes

# Import authentication
from db_init import init_db, get_session
from auth_routes import auth_bp

# Import SMS service
from sms_service import sms_service

app = Flask(__name__)
CORS(app)

# Initialize database
try:
    engine = init_db()
    app.db_session = get_session(engine)
    print("[INFO] Database initialized successfully")
except Exception as e:
    print(f"[ERROR] Database initialization failed: {e}")
    app.db_session = None

# Register authentication blueprint
app.register_blueprint(auth_bp)

GEOJSON_PATH = 'crime_risk_map.geojson'

# Global cache for the polygons to speed up Point-in-Polygon checks
districts_cache = []

def load_districts():
    global districts_cache
    if not os.path.exists(GEOJSON_PATH):
        print("Risk map not found. Cannot load district polygons.")
        return
    try:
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

        print(f"[INFO] Loaded {len(districts_cache)} districts")
    except Exception as e:
        print(f"[ERROR] Failed to load districts: {e}")

# Load districts on startup
load_districts()

# Register offline bundle routes
register_offline_bundle_routes(app)

# ============================================
# Original SafeHer API endpoints
# ============================================

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'ok',
        'service': 'SafeHer API',
        'version': '1.0.0',
        'districts_loaded': len(districts_cache),
    })

@app.route('/crime-map', methods=['GET'])
def get_crime_map():
    """Get crime risk map as GeoJSON"""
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
    """Find safest route between two points"""
    start_lat = request.args.get('start_lat')
    start_lon = request.args.get('start_lon')
    end_lat = request.args.get('end_lat')
    end_lon = request.args.get('end_lon')
    time_of_day = request.args.get('time_of_day', 'day')  # 'day' or 'night'

    if not all([start_lat, start_lon, end_lat, end_lon]):
        return jsonify({"error": "Missing coordinates"}), 400

    try:
        start_lat, start_lon = float(start_lat), float(start_lon)
        end_lat, end_lon = float(end_lat), float(end_lon)
    except ValueError:
        return jsonify({"error": "Invalid coordinates"}), 400

    safe_points = []
    if time_of_day == 'night':
        try:
            pad = 0.06
            south = min(start_lat, end_lat) - pad
            north = max(start_lat, end_lat) + pad
            west = min(start_lon, end_lon) - pad
            east = max(start_lon, end_lon) + pad

            try:
                overpass_q = f'[out:json][timeout:15];(nwr["amenity"="police"]({south},{west},{north},{east});nwr["man_made"="surveillance"]({south},{west},{north},{east});nwr["highway"="street_lamp"]({south},{west},{north},{east}););out center;'
                poi_resp = requests.get(
                    "https://overpass-api.de/api/interpreter",
                    params={'data': overpass_q},
                    timeout=15
                )
                if poi_resp.status_code == 200:
                    data = poi_resp.json()
                    for e in data.get('elements', []):
                        if 'center' in e:
                            safe_points.append((e['center']['lon'], e['center']['lat']))
                        elif 'lat' in e and 'lon' in e:
                            safe_points.append((e['lon'], e['lat']))
            except Exception as e:
                print(f"[WARN] Overpass API fallback: {e}")
                # Fallback to police and CCTV only
                overpass_q = f'[out:json][timeout:10];(nwr["amenity"="police"]({south},{west},{north},{east});nwr["man_made"="surveillance"]({south},{west},{north},{east}););out center;'
                try:
                    poi_resp = requests.get(
                        "https://overpass-api.de/api/interpreter",
                        params={'data': overpass_q},
                        timeout=10
                    )
                    if poi_resp.status_code == 200:
                        data = poi_resp.json()
                        for e in data.get('elements', []):
                            if 'center' in e:
                                safe_points.append((e['center']['lon'], e['center']['lat']))
                            elif 'lat' in e and 'lon' in e:
                                safe_points.append((e['lon'], e['lat']))
                except Exception as e:
                    print(f"[ERROR] Overpass API failed: {e}")
        except Exception as e:
            print(f"[ERROR] Error fetching safe points: {e}")

    # Fetch routes from OSRM
    osrm_base = "http://router.project-osrm.org/route/v1/driving"
    urls_to_fetch = [
        f"{osrm_base}/{start_lon},{start_lat};{end_lon},{end_lat}?alternatives=true&geometries=geojson&overview=full"
    ]

    # Add waypoint-based routes for night mode
    if time_of_day == 'night' and safe_points:
        import math
        def euclidean(lon1, lat1, lon2, lat2):
            return math.sqrt((lon1-lon2)**2 + (lat1-lat2)**2)

        sp_sorted = []
        for sp in safe_points:
            detour = euclidean(start_lon, start_lat, sp[0], sp[1]) + euclidean(sp[0], sp[1], end_lon, end_lat)
            sp_sorted.append((detour, sp))

        sp_sorted.sort(key=lambda x: x[0])
        step = max(1, len(sp_sorted) // 10)
        best_waypoints = sp_sorted[::step][:10]

        for detour, sp in best_waypoints:
            urls_to_fetch.append(
                f"{osrm_base}/{start_lon},{start_lat};{sp[0]},{sp[1]};{end_lon},{end_lat}?alternatives=false&geometries=geojson&overview=full"
            )

    routes = []
    for url in urls_to_fetch:
        try:
            resp = requests.get(url, timeout=10)
            data = resp.json()
            if data.get('code') == 'Ok':
                routes.extend(data.get('routes', []))
        except Exception as e:
            print(f"[WARN] OSRM request failed: {e}")

    if not routes:
        return jsonify({"error": "No routes found"}), 404

    # Evaluate routes
    evaluated_routes = []

    for route in routes:
        coords = route['geometry']['coordinates']
        distance = route.get('distance', 0)
        duration = route.get('duration', 0)

        total_risk = 0
        safety_bonus = 0
        districts_crossed = set()

        # Sub-sample coordinates
        sample_step = max(1, len(coords) // 50)
        sampled_coords = coords[::sample_step]

        for lon, lat in sampled_coords:
            pt = Point(lon, lat)
            for d in districts_cache:
                if d['geom'].contains(pt):
                    total_risk += d['risk_score']
                    districts_crossed.add(d['name'])
                    break

        # Check proximity to safe points
        for lon, lat in coords:
            for sp_lon, sp_lat in safe_points:
                if abs(lon - sp_lon) < 0.004 and abs(lat - sp_lat) < 0.004:
                    safety_bonus += 300
                    break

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

    # Normalize risk and score routes
    max_dist = max(r['distance'] for r in evaluated_routes) or 1
    min_raw_risk = min(r['raw_risk'] for r in evaluated_routes)
    max_raw_risk = max(r['raw_risk'] for r in evaluated_routes)
    risk_range = (max_raw_risk - min_raw_risk) if (max_raw_risk - min_raw_risk) > 0 else 1

    best_route = None
    min_route_risk = float('inf')

    for r in evaluated_routes:
        normalized_risk = (r['raw_risk'] - min_raw_risk) / risk_range

        if time_of_day == 'night':
            score = (r['distance'] / max_dist) * 0.1 + normalized_risk * 0.9
        else:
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

# ============================================
# SOS (Emergency) endpoints
# ============================================

# In-memory storage for active SOS alerts (in production, use database)
active_sos_alerts = {}

@app.route('/api/sos/trigger', methods=['POST'])
def trigger_sos():
    """
    Trigger an SOS alert

    Request body:
    {
        "location": {"lat": float, "lng": float},
        "incidentType": "harassment|accident|suspicious_activity|other",
        "message": "optional custom message",
        "emergencyContacts": [
            {"name": "Contact Name", "phone": "+91XXXXXXXXXX"},
            ...
        ]
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({"success": False, "message": "No data provided"}), 400

        location = data.get('location', {})
        incident_type = data.get('incidentType', 'other')
        message = data.get('message', 'Emergency SOS activated')
        contacts = data.get('emergencyContacts', [])

        if not location.get('lat') or not location.get('lng'):
            return jsonify({"success": False, "message": "Invalid location"}), 400

        if not contacts:
            return jsonify({"success": False, "message": "No emergency contacts provided"}), 400

        # Generate SOS alert ID
        import uuid
        from datetime import datetime

        alert_id = str(uuid.uuid4())

        alert_data = {
            'id': alert_id,
            'timestamp': datetime.utcnow().isoformat(),
            'location': location,
            'incidentType': incident_type,
            'message': message,
            'emergencyContacts': contacts,
            'status': 'active',
            'notificationsSent': len(contacts)
        }

        # Store active alert
        active_sos_alerts[alert_id] = alert_data

        # Send SMS notifications to emergency contacts via Twilio
        sms_results = sms_service.send_sos_bulk(
            contacts=contacts,
            location=location,
            incident_type=incident_type,
            message=message,
            alert_id=alert_id
        )

        alert_data['smsResults'] = sms_results
        alert_data['smsSent'] = sms_results['sent']
        alert_data['smsFailed'] = sms_results['failed']

        print(f"[SOS] SMS notifications sent: {sms_results['sent']} successful, {sms_results['failed']} failed")
        for result in sms_results['results']:
            if result['success']:
                print(f"[SOS]   ✓ SMS sent to {result['contact_name']} ({result['phone_number']}) - SID: {result['message_sid']}")
            else:
                print(f"[SOS]   ✗ SMS failed for {result.get('phone_number')}: {result.get('error')}")

        return jsonify({
            "success": True,
            "alertId": alert_id,
            "message": f"SOS alert sent to {len(contacts)} contact(s)",
            "notificationsSent": len(contacts),
            "smsSent": sms_results['sent'],
            "smsFailed": sms_results['failed'],
            "smsResults": sms_results
        }), 200

    except Exception as e:
        print(f"[ERROR] SOS trigger failed: {e}")
        return jsonify({"success": False, "message": str(e)}), 500

@app.route('/api/sos/resolve', methods=['POST'])
def resolve_sos():
    """
    Resolve/cancel an active SOS alert

    Request body:
    {
        "alertId": "uuid"
    }
    """
    try:
        data = request.get_json()
        alert_id = data.get('alertId')

        if not alert_id:
            return jsonify({"success": False, "message": "Alert ID required"}), 400

        if alert_id not in active_sos_alerts:
            return jsonify({
                "success": False,
                "message": f"Alert {alert_id} not found"
            }), 404

        # Mark as resolved
        active_sos_alerts[alert_id]['status'] = 'resolved'

        print(f"[SOS] Alert resolved: {alert_id}")

        return jsonify({
            "success": True,
            "message": "SOS alert resolved",
            "alertId": alert_id
        }), 200

    except Exception as e:
        print(f"[ERROR] SOS resolve failed: {e}")
        return jsonify({"success": False, "message": str(e)}), 500

@app.route('/api/sos/status/<alert_id>', methods=['GET'])
def get_sos_status(alert_id):
    """Get status of a specific SOS alert"""
    try:
        if alert_id not in active_sos_alerts:
            return jsonify({
                "success": False,
                "message": f"Alert {alert_id} not found"
            }), 404

        alert = active_sos_alerts[alert_id]
        return jsonify({
            "success": True,
            "alert": alert
        }), 200

    except Exception as e:
        print(f"[ERROR] SOS status check failed: {e}")
        return jsonify({"success": False, "message": str(e)}), 500

@app.route('/api/sos/active', methods=['GET'])
def get_active_sos_alerts():
    """Get all active SOS alerts (admin endpoint)"""
    try:
        active = {
            alert_id: alert
            for alert_id, alert in active_sos_alerts.items()
            if alert['status'] == 'active'
        }

        return jsonify({
            "success": True,
            "activeAlerts": active,
            "count": len(active)
        }), 200

    except Exception as e:
        print(f"[ERROR] Failed to get active alerts: {e}")
        return jsonify({"success": False, "message": str(e)}), 500

if __name__ == '__main__':
    print("[INFO] SafeHer API Server starting...")
    print("[INFO] Available endpoints:")
    print("  Auth endpoints:")
    print("    POST /auth/register")
    print("    POST /auth/login")
    print("    GET  /auth/profile (Protected)")
    print("    GET  /auth/validate (Protected)")
    print("  Routing endpoints:")
    print("    GET  /health")
    print("    GET  /crime-map")
    print("    GET  /safest-route")
    print("  Offline bundle endpoints:")
    print("    GET  /api/offline-bundle-metadata")
    print("    GET  /api/offline-bundles/latest")
    print("    GET  /api/offline-bundles/<version>")
    print("    GET  /api/bundle-status")
    print("    POST /api/sync-changes")
    print("  SOS/Emergency endpoints:")
    print("    POST /api/sos/trigger")
    print("    POST /api/sos/resolve")
    print("    GET  /api/sos/status/<alert_id>")
    print("    GET  /api/sos/active (Admin)")
    print("")
    app.run(debug=True, port=5000)
