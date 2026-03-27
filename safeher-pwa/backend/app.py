from flask import Flask, jsonify, request
from flask_cors import CORS
import json
import os
import requests
from dotenv import load_dotenv
from shapely.geometry import shape, Point

# Load local .env credentials
env_path = os.path.join(os.path.dirname(__file__), '.env')
load_dotenv(dotenv_path=env_path, override=True)

try:
    from twilio.rest import Client
except ImportError:
    Client = None

# Import notification services
from email_service import email_service
from telegram_service import telegram_service

app = Flask(__name__)
CORS(app)

GEOJSON_PATH = 'crime_risk_map.geojson'
AREA_GEOJSON_PATH = 'area_crime_risk.geojson'

# Global cache for the polygons to speed up Point-in-Polygon checks
districts_cache = []
# Global cache for area-level point data
areas_cache = []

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

def load_areas():
    global areas_cache
    if not os.path.exists(AREA_GEOJSON_PATH):
        print("Area risk map not found. Run risk_engine.py to generate it.")
        return
    with open(AREA_GEOJSON_PATH, 'r') as f:
        data = json.load(f)
    for feature in data.get('features', []):
        props = feature['properties']
        coords = feature['geometry']['coordinates']  # [lon, lat]
        areas_cache.append({
            'name': props.get('Area', 'Unknown'),
            'risk_score': props.get('Risk_Score', 0),
            'lon': coords[0],
            'lat': coords[1]
        })
    print(f"Loaded {len(areas_cache)} area-level risk points.")

load_districts()
load_areas()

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

@app.route('/area-crime-map', methods=['GET'])
def get_area_crime_map():
    if not os.path.exists(AREA_GEOJSON_PATH):
        return jsonify({"error": "Area risk map not generated yet. Run risk_engine.py first."}), 404
    try:
        with open(AREA_GEOJSON_PATH, 'r') as f:
            data = json.load(f)
        return jsonify(data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/safest-route', methods=['GET'])
def get_safest_route():

    def _extract_nav_steps(route):
        """Extract turn-by-turn navigation steps from OSRM route legs."""
        steps = []
        for leg in route.get('legs', []):
            for s in leg.get('steps', []):
                maneuver = s.get('maneuver', {})
                step_data = {
                    'instruction': _build_instruction(maneuver, s.get('name', '')),
                    'maneuver_type': maneuver.get('type', ''),
                    'modifier': maneuver.get('modifier', ''),
                    'street': s.get('name', ''),
                    'distance': round(s.get('distance', 0)),
                    'duration': round(s.get('duration', 0)),
                    'location': maneuver.get('location', [])
                }
                steps.append(step_data)
        return steps

    def _build_instruction(maneuver, street_name):
        """Build human-readable navigation instruction from OSRM maneuver."""
        m_type = maneuver.get('type', '')
        modifier = maneuver.get('modifier', '')
        street = street_name if street_name else 'unnamed road'

        instructions = {
            'depart': f'Head {modifier} on {street}' if modifier else f'Start on {street}',
            'arrive': 'You have arrived at your destination',
            'turn': f'Turn {modifier} onto {street}',
            'new name': f'Continue onto {street}',
            'merge': f'Merge {modifier} onto {street}',
            'on ramp': f'Take the ramp {modifier} onto {street}',
            'off ramp': f'Take the exit onto {street}',
            'fork': f'Keep {modifier} at the fork onto {street}',
            'end of road': f'Turn {modifier} onto {street}',
            'continue': f'Continue {modifier} on {street}',
            'roundabout': f'Enter the roundabout and take the exit onto {street}',
            'rotary': f'Enter the rotary and exit onto {street}',
            'roundabout turn': f'At the roundabout, turn {modifier} onto {street}',
            'notification': f'Continue on {street}',
            'exit roundabout': f'Exit the roundabout onto {street}',
            'exit rotary': f'Exit the rotary onto {street}',
        }
        return instructions.get(m_type, f'Continue on {street}')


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
        f"{osrm_base}/{start_lon},{start_lat};{end_lon},{end_lat}?alternatives=true&geometries=geojson&overview=full&steps=true"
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
            urls_to_fetch.append(f"{osrm_base}/{start_lon},{start_lat};{sp[0]},{sp[1]};{end_lon},{end_lat}?alternatives=false&geometries=geojson&overview=full&steps=true")
            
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
        areas_crossed = set()
        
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
            # Check proximity to area-level risk points (~2km radius)
            for area in areas_cache:
                if abs(lon - area['lon']) < 0.02 and abs(lat - area['lat']) < 0.02:
                    total_risk += area['risk_score'] * 2  # Area-level data is more granular, weight it higher
                    areas_crossed.add(area['name'])
            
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
            "districts_crossed": list(districts_crossed),
            "areas_crossed": list(areas_crossed),
            "navigation_steps": _extract_nav_steps(route)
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

# In-memory storage for active SOS alerts
active_sos_alerts = {}

@app.route('/api/sos/trigger', methods=['POST'])
def trigger_sos():
    """
    Trigger SOS alert:
    - Send email to emergency contacts
    - Send telegram to user

    Request body:
    {
        "location": {"lat": float, "lng": float},
        "incidentType": "harassment|accident|suspicious_activity|other",
        "message": "optional custom message",
        "emergencyContacts": [
            {"name": "Contact Name", "email": "contact@example.com"},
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
        message_text = data.get('message', 'Emergency SOS activated')
        contacts = data.get('emergencyContacts', [])

        if not location.get('lat') or not location.get('lng'):
            return jsonify({"success": False, "message": "Invalid location"}), 400

        if not contacts:
            return jsonify({"success": False, "message": "No emergency contacts provided"}), 400

        # Generate SOS alert ID
        import uuid
        from datetime import datetime

        alert_id = str(uuid.uuid4())

        print(f"\n{'='*70}")
        print(f"[SOS] EMERGENCY ALERT TRIGGERED")
        print(f"  Alert ID: {alert_id}")
        print(f"  Location: {location['lat']}, {location['lng']}")
        print(f"  Incident: {incident_type}")
        print(f"  Message: {message_text}")
        print(f"  Contacts: {len(contacts)}")
        print(f"{'='*70}\n")

        # Send emails to emergency contacts
        email_results = email_service.send_sos_bulk(
            contacts=contacts,
            location=location,
            incident_type=incident_type,
            message=message_text,
            alert_id=alert_id
        )

        # Send telegram to user
        telegram_result = telegram_service.send_sos_alert(
            location=location,
            incident_type=incident_type,
            message=message_text,
            alert_id=alert_id
        )

        # Store active alert
        alert_data = {
            'id': alert_id,
            'timestamp': datetime.utcnow().isoformat(),
            'location': location,
            'incidentType': incident_type,
            'message': message_text,
            'emergencyContacts': contacts,
            'status': 'active',
            'emailSent': email_results['sent'],
            'emailFailed': email_results['failed'],
            'emailResults': email_results,
            'telegramSent': 1 if telegram_result['success'] else 0,
            'telegramFailed': 0 if telegram_result['success'] else 1,
            'telegramResult': telegram_result
        }

        active_sos_alerts[alert_id] = alert_data

        # Print summary
        print(f"[SOS] NOTIFICATION SUMMARY")
        print(f"  📧 Emails sent: {email_results['sent']}/{len(contacts)}")
        print(f"  📱 Telegram: {'✓ Sent' if telegram_result['success'] else '✗ Failed'}")
        print(f"{'='*70}\n")

        return jsonify({
            "success": True,
            "alertId": alert_id,
            "message": f"SOS alert sent to {len(contacts)} contact(s)",
            "notificationsSent": len(contacts),
            "emailSent": email_results['sent'],
            "emailFailed": email_results['failed'],
            "emailResults": email_results,
            "telegramSent": 1 if telegram_result['success'] else 0,
            "telegramFailed": 0 if telegram_result['success'] else 1,
            "telegramResult": telegram_result
        }), 200

    except Exception as e:
        print(f"[ERROR] SOS trigger failed: {str(e)}")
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


# Keep old /sos endpoint for backward compatibility
@app.route('/sos', methods=['POST'])
def trigger_sos_legacy():
    """Legacy SOS endpoint - use /api/sos/trigger instead"""
    data = request.get_json()
    if not data or 'lat' not in data or 'lon' not in data:
        return jsonify({"error": "Missing location coordinates"}), 400

    lat = data['lat']
    lon = data['lon']
    dynamic_contact = data.get('emergency_contact')

    # Redirect to new endpoint format
    EMERGENCY_CONTACT = dynamic_contact if dynamic_contact else os.getenv('EMERGENCY_CONTACT', '+0987654321')

    return trigger_sos_request({
        'location': {'lat': lat, 'lng': lon},
        'incidentType': 'other',
        'message': 'Emergency SOS activated',
        'emergencyContacts': [{'name': 'Emergency Contact', 'phone': EMERGENCY_CONTACT}]
    })


def trigger_sos_request(req_data):
    """Helper to send SOS"""
    TWILIO_ACCOUNT_SID = os.getenv('TWILIO_ACCOUNT_SID', 'your_account_sid_here')
    TWILIO_AUTH_TOKEN = os.getenv('TWILIO_AUTH_TOKEN', 'your_auth_token_here')
    TWILIO_PHONE_NUMBER = os.getenv('TWILIO_PHONE_NUMBER', '+1234567890')

    location = req_data['location']
    lat, lng = location['lat'], location['lng']
    google_maps_link = f"https://www.google.com/maps?q={lat},{lng}"
    message_body = f"🚨 SOS ALERT! {req_data.get('message', 'I need help immediately')}. My location: {google_maps_link}"

    contact = req_data['emergencyContacts'][0] if req_data['emergencyContacts'] else {}
    EMERGENCY_CONTACT = contact.get('phone', '+0987654321')

    try:
        if TWILIO_ACCOUNT_SID == 'your_account_sid_here' or Client is None:
            print(f"\n{'='*50}")
            print(f"[MOCK SMS TO {EMERGENCY_CONTACT}]")
            print(f"Message: {message_body}")
            print(f"{'='*50}\n")
            return jsonify({"status": "success", "message": "Mock SOS sent (Twilio credentials not set)", "link": google_maps_link})

        client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
        message = client.messages.create(
            body=message_body,
            from_=TWILIO_PHONE_NUMBER,
            to=EMERGENCY_CONTACT
        )
        return jsonify({"status": "success", "message": "SOS sent via Twilio", "sid": message.sid})
    except Exception as e:
        print(f"Failed to send SOS: {e}")
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
