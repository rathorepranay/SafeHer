# SOS/Emergency Alert System - Twilio Integration

## Overview

The SOS functionality has been upgraded to use **Twilio** for real SMS notifications to emergency contacts. The mock implementation has been replaced with production-ready code.

## How It Works

### Mobile App (React Native)

1. User triggers SOS from the app with current location
2. App sends request to backend with:
   - Current location (lat/lng)
   - Incident type (harassment, accident, suspicious_activity, other)
   - Custom message
   - Emergency contacts list

### Backend (Flask)

1. Backend receives SOS trigger request
2. Generates unique alert ID
3. **Sends SMS to each emergency contact via Twilio** ← NEW
4. Returns response with SMS delivery status
5. Stores active alert for tracking

### Emergency Contact

1. Receives SMS with:
   - SafeHer emergency alert indicator
   - Incident type
   - Custom message
   - Google Maps link to user's location
   - Alert ID for reference

## Setup Instructions

### 1. Create Twilio Account

- Go to [twilio.com](https://www.twilio.com)
- Sign up for free account
- Get your **Account SID** and **Auth Token** from Dashboard
- Purchase or verify a phone number for sending SMS

### 2. Install Twilio Package

```bash
cd packages/backend
pip install -r requirements.txt  # Already includes twilio==9.0.0
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your Twilio credentials:

```bash
cd packages/backend
cp .env.example .env
```

Edit `.env`:

```
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_FROM_NUMBER=+1234567890
```

### 4. Start Backend Server

```bash
cd packages/backend
python app_enhanced.py
```

The server will log:

```
[INFO] Twilio SMS service initialized successfully
```

If Twilio isn't configured, it logs:

```
[WARNING] Twilio credentials not fully configured. SMS will not be sent.
```

## API Endpoint

### POST `/api/sos/trigger`

Triggers SOS alert and sends SMS to emergency contacts

**Request:**

```json
{
  "location": {
    "lat": 28.6139,
    "lng": 77.209
  },
  "incidentType": "harassment",
  "message": "Help needed immediately",
  "emergencyContacts": [
    {
      "name": "Mom",
      "phone": "+91XXXXXXXXXX"
    },
    {
      "name": "Friend",
      "phone": "+91YYYYYYYYYY"
    }
  ]
}
```

**Response:**

```json
{
  "success": true,
  "alertId": "550e8400-e29b-41d4-a716-446655440000",
  "message": "SOS alert sent to 2 contact(s)",
  "notificationsSent": 2,
  "smsSent": 2,
  "smsFailed": 0,
  "smsResults": {
    "success": true,
    "sent": 2,
    "failed": 0,
    "results": [
      {
        "success": true,
        "message_sid": "SMxxxxxxxxxxxxxxxxxxxxxx",
        "phone_number": "+91XXXXXXXXXX",
        "contact_name": "Mom"
      },
      {
        "success": true,
        "message_sid": "SMyyyyyyyyyyyyyyyyyyy",
        "phone_number": "+91YYYYYYYYYY",
        "contact_name": "Friend"
      }
    ]
  }
}
```

## SMS Message Format

Recipients receive messages like:

```
🆘 SAFEHER EMERGENCY ALERT 🆘

Contact: SafeHer User
Incident: Harassment
Message: Help needed immediately
Location: https://maps.google.com/?q=28.6139,77.2090
Alert ID: 550e8400...

Reply STOP to opt out.
```

## Phone Number Validation

- Must start with `+` (country code)
- Total digits: 10-15
- Example formats:
  - `+91XXXXXXXXXX` (India)
  - `+1XXXXXXXXXX` (US)
  - `+44XXXXXXXXXX` (UK)

## Testing/Development

### Option 1: Use Twilio Sandbox (Free)

Twilio provides a free sandbox SMS number for testing. Get started without purchasing a number.

### Option 2: Mock Testing (No Twilio)

If Twilio isn't configured, the system logs warnings but continues functioning. Perfect for local development.

### Option 3: Verify Phone Numbers

In Twilio free tier, you must verify recipient phone numbers first before sending SMS.

## Files Modified/Created

1. **`packages/backend/sms_service.py`** (NEW)
   - SMSService class for Twilio integration
   - `send_sos_notification()` - Send to single contact
   - `send_sos_bulk()` - Send to multiple contacts
   - Phone number validation

2. **`packages/backend/requirements.txt`** (UPDATED)
   - Added `twilio==9.0.0`

3. **`packages/backend/app_enhanced.py`** (UPDATED)
   - Imports SMSService
   - `/api/sos/trigger` now calls `sms_service.send_sos_bulk()`
   - Response includes SMS delivery status

4. **`packages/backend/.env.example`** (NEW)
   - Template for required environment variables

5. **`packages/mobile/src/services/sos.ts`** (CLEANUP OPPORTUNITY)
   - `sendEmergencyNotification()` method is now deprecated
   - Backend handles all SMS sending

## Troubleshooting

### "SMS service not configured"

- Check `.env` file exists and has valid Twilio credentials
- Restart Flask server after updating `.env`

### "Invalid phone number"

- Ensure phone number includes `+` country code
- Example: `+91` for India, `+1` for US
- Check total digit count (10-15)

### SMS Not Received

- Verify recipient phone number is added to Twilio Verified Caller List (if in trial)
- Check Twilio account has credits/active plan
- Review Twilio Message Logs in dashboard for delivery status
- Check for carrier filters blocking short codes

### Testing Without Real SMS

Set Twilio credentials to dummy values - the system will gracefully fail with clear logging instead of crashing.

## Security Considerations

1. **Environment Variables**: Store credentials in `.env` (never commit to git)
2. **Phone Number Privacy**: Phone numbers stored only in app's AsyncStorage
3. **SMS Content**: Location links are public Google Maps URLs (user's choice to share)
4. **Rate Limiting**: Consider implementing rate limiting on `/api/sos/trigger` endpoint
5. **Validation**: Always validate phone numbers before storing

## Next Steps

1. Configure Twilio in `.env`
2. Install dependencies: `pip install -r requirements.txt`
3. Test SOS trigger from mobile app
4. Monitor Twilio Message Logs
5. Consider adding SMS delivery webhooks for real-time status
