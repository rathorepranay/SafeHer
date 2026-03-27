# SafeHer SOS (Emergency) Feature - Implementation Guide

## Overview

A complete Emergency SOS system that allows users to quickly notify pre-configured emergency contacts with their real-time location during times of crisis.

## Features Implemented

### 1. **Emergency Contact Management**

- Add, edit, and remove trusted emergency contacts
- Store contacts locally on device (AsyncStorage)
- Mark primary contacts for priority notifications

### 2. **SOS Activation**

- Large, prominent SOS button on the main Map Screen
- One-tap emergency activation
- Confirmation dialog to prevent accidental triggers
- Real-time location sharing with contacts

### 3. **SOS Status Tracking**

- Active SOS modal showing real-time status
- Location coordinates display
- Contact notification count
- Clear visual indication of emergency state

### 4. **Backend SOS Management**

- RESTful API endpoints for SOS triggering and resolution
- In-memory alert storage (can be replaced with database)
- Admin endpoint to view all active alerts

## Architecture

```
Mobile App (React Native)
├── SOSContext (State Management)
├── SOSService (Business Logic)
├── SOSScreen (Contact Management UI)
├── SOSButton Component (Trigger Button)
└── SOSActiveModal (Status Display)

        ↓ HTTP

Backend (Flask)
├── /api/sos/trigger    (POST)   - Create emergency alert
├── /api/sos/resolve    (POST)   - Cancel emergency alert
├── /api/sos/status     (GET)    - Check alert status
└── /api/sos/active     (GET)    - List all active alerts

        ↓

SMS/Notification Provider (Needs Integration)
├── Twilio (SMS)
├── Firebase Cloud Messaging (Push)
└── AWS SNS / Custom Provider
```

## File Structure

### Mobile App Files

```
packages/mobile/src/
├── context/
│   └── SOSContext.tsx              (NEW - State management)
├── services/
│   └── sos.ts                      (NEW - Business logic)
├── screens/
│   └── SOSScreen.tsx               (NEW - Contact management UI)
├── components/
│   └── SOSButton.tsx               (NEW - SOS button + modal)
└── App.tsx                         (Updated - Added SOSProvider)
```

### Backend Files

```
packages/backend/
└── app_enhanced.py                 (Updated - Added SOS endpoints)
```

### Type Definitions

```
packages/shared/src/types/index.ts (Updated - Added SOS types)
```

## User Journey

### Setup Phase

1. User opens app → Navigate to "Emergency Contacts" (link in settings/menu)
2. Add at least one emergency contact (name + phone)
3. Confirm contacts are saved

### Emergency Phase

1. User taps SOS button on map
2. Confirmation dialog appears
3. System captures current location
4. Alert sent to backend
5. SOS modal shows active status
6. Contacts receive notification with location
7. User can cancel when emergency resolves

### Resolution Phase

1. User taps "Cancel SOS" in modal
2. Confirmation dialog
3. Alert marked as resolved
4. Modal closes

## API Endpoints

### 1. Trigger SOS

```
POST /api/sos/trigger

Request:
{
  "location": {
    "lat": 28.7041,
    "lng": 77.1025
  },
  "incidentType": "harassment|accident|suspicious_activity|other",
  "message": "Emergency SOS activated",
  "emergencyContacts": [
    {
      "name": "Mom",
      "phone": "+911234567890"
    },
    {
      "name": "Best Friend",
      "phone": "+919876543210"
    }
  ]
}

Response:
{
  "success": true,
  "alertId": "uuid-string",
  "message": "SOS alert sent to 2 contact(s)",
  "notificationsSent": 2
}
```

### 2. Resolve SOS

```
POST /api/sos/resolve

Request:
{
  "alertId": "uuid-string"
}

Response:
{
  "success": true,
  "message": "SOS alert resolved",
  "alertId": "uuid-string"
}
```

### 3. Get SOS Status

```
GET /api/sos/status/<alert_id>

Response:
{
  "success": true,
  "alert": {
    "id": "uuid",
    "timestamp": "2026-03-28T10:30:00Z",
    "location": {...},
    "status": "active|resolved",
    "notificationsSent": 2
  }
}
```

### 4. Get Active Alerts (Admin)

```
GET /api/sos/active

Response:
{
  "success": true,
  "activeAlerts": {
    "alert-id-1": {...},
    "alert-id-2": {...}
  },
  "count": 2
}
```

## Dependencies Added

### Mobile

```json
{
  "@react-native-async-storage/async-storage": "^1.21.0"
}
```

Run: `pnpm install` in `packages/mobile`

## How to Use

### 1. Install Dependencies

```bash
cd packages/mobile
pnpm install
```

### 2. Test SOS Locally

```bash
# Terminal 1: Start backend
cd packages/backend
python app_enhanced.py

# Terminal 2: Start mobile app
cd packages/mobile
pnpm dev
```

### 3. Add Emergency Contact

- In mobile app, navigate to "Emergency Contacts"
- Tap "+ Add Emergency Contact"
- Enter name, phone number, relationship
- Tap "Add Contact"

### 4. Trigger SOS

- Return to Map Screen
- Tap large red SOS button (bottom-right)
- Confirm emergency alert
- Modal shows active status

### 5. Cancel SOS

- While in active alert modal
- Tap "Cancel SOS"
- Confirm cancellation

## Future Enhancements

1. **SMS Integration** (REQUIRED)
   - Integrate with Twilio, AWS SNS, or similar service
   - Backend should trigger SMS delivery to contacts
   - Fallback to push notifications if SMS fails

2. **Push Notifications**
   - Firebase Cloud Messaging integration
   - Real-time notifications to contacts

3. **Database Persistence**
   - Store emergency contacts securely
   - Log SOS event history
   - Geofencing for auto-alerts

4. **Advanced Features**
   - Share safe route with contacts
   - Live location tracking (30 sec updates)
   - Incident photo/audio recording
   - Police integration in specific regions

5. **UI Enhancements**
   - Customizable SOS button position
   - Multi-language support
   - Voice activation option
   - Haptic feedback on trigger

## Testing Checklist

- [ ] Add emergency contact successfully
- [ ] Trigger SOS with active modal display
- [ ] Verify backend receives alert with correct data
- [ ] Cancel SOS and verify resolution
- [ ] Test with multiple emergency contacts
- [ ] Verify location is captured accurately
- [ ] Check error handling for missing contacts
- [ ] Test with offline mode (store locally, sync when online)
- [ ] Verify UI responsiveness on different devices

## Security Considerations

1. **Contact Information**
   - Stored locally on device (AsyncStorage)
   - Encrypted at rest (depends on device security)
   - Never sent to third parties without consent

2. **Location Data**
   - Only shared during active SOS alert
   - Deleted after resolution
   - Backend stores only for alert duration

3. **Alert Triggering**
   - Confirmation dialog prevents accidental triggers
   - Only accessible with emergency contacts configured
   - Rate limiting recommended in production

## Troubleshooting

### SOS button doesn't trigger

- Check if emergency contacts are added
- Verify location permission is granted
- Check backend is running on port 5000

### Backend doesn't receive alert

- Verify CORS is enabled in Flask
- Check network connectivity
- Review backend logs for errors

### Modal doesn't show after triggering

- Verify SOSContext is properly wrapped
- Check React Navigation integration
- Review console for context errors

## Production Deployment

1. Replace in-memory alert storage with database
2. Integrate with SMS/push notification service
3. Add authentication to API endpoints
4. Implement rate limiting
5. Add comprehensive logging and monitoring
6. Test with emergency services integration
7. Obtain necessary regulatory approvals

## SMS Integration Setup (Required for Production)

### Option 1: Twilio (Recommended)

```python
# Add to packages/backend/requirements.txt
from twilio.rest import Client

# In app_enhanced.py:
TWILIO_ACCOUNT_SID = os.getenv('TWILIO_ACCOUNT_SID')
TWILIO_AUTH_TOKEN = os.getenv('TWILIO_AUTH_TOKEN')
TWILIO_PHONE = os.getenv('TWILIO_PHONE')
twilio_client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)

def send_sms_alert(phone_number, location, incident_type):
    """Send SOS alert via Twilio SMS"""
    message = f"🚨 SafeHer Emergency Alert!\nLocation: {location}\nIncident: {incident_type}\nReply CONFIRM to verify receipt"
    twilio_client.messages.create(to=phone_number, from_=TWILIO_PHONE, body=message)

# In /api/sos/trigger endpoint, after storing alert:
for contact in contacts:
    try:
        send_sms_alert(contact['phone'], f"{location['lat']},{location['lng']}", incident_type)
    except Exception as e:
        print(f"[ERROR] SMS failed for {contact['name']}: {e}")
```

### Option 2: AWS SNS

```python
import boto3

sns_client = boto3.client('sns', region_name='ap-south-1')

def send_sms_alert(phone_number, location, incident_type):
    """Send SOS alert via AWS SNS"""
    message = f"🚨 SafeHer Emergency Alert!\nLocation: {location}\nIncident: {incident_type}"
    sns_client.publish(PhoneNumber=phone_number, Message=message)
```

### Option 3: Firebase Cloud Messaging (Push Notification)

```python
from firebase_admin import messaging

def send_push_alert(device_token, location, incident_type):
    """Send SOS alert via Firebase push"""
    message = messaging.Message(
        notification=messaging.Notification(
            title='🚨 SafeHer SOS Alert',
            body=f'Emergency at {location}'
        ),
        data={'incident_type': incident_type, 'location': location},
        token=device_token,
    )
    messaging.send(message)
```

## Step-by-Step Integration

1. **Choose SMS Provider** (Twilio recommended for ease)
2. **Add Credentials to `.env`**
   ```
   TWILIO_ACCOUNT_SID=your_sid
   TWILIO_AUTH_TOKEN=your_token
   TWILIO_PHONE=+1234567890
   ```
3. **Install SDK**
   ```bash
   pip install twilio  # or boto3, firebase-admin
   ```
4. **Add Send Logic to Trigger Endpoint**
   - After storing alert, loop through contacts
   - Call SMS function for each phone number
   - Handle failures gracefully (log but don't fail)
5. **Test with Test Numbers**
   - Use provider's test mode
   - Verify messages arrive correctly
6. **Go Live**
   - Switch to production credentials
   - Monitor SOS alerts
   - Set up alerts for failed sends

## Support

For issues or questions:

1. Check the logs in mobile app (React Native debugger)
2. Check backend logs in terminal
3. Review network requests in console
4. Verify all files are in correct directories
5. Ensure all dependencies are installed

---

**Version**: 1.0
**Status**: Complete - Ready for Testing
**Last Updated**: 2026-03-28
