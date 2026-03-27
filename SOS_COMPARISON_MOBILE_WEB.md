# SOS Implementation Summary - Mobile & Web

## Overview

Both mobile (React Native) and web (React) apps now support real Twilio SMS notifications for emergency SOS alerts.

## Comparison

| Feature            | Mobile                    | Web                       |
| ------------------ | ------------------------- | ------------------------- |
| **Language**       | TypeScript                | JavaScript                |
| **Storage**        | AsyncStorage              | localStorage              |
| **State Mgmt**     | Custom (hooks)            | React Context             |
| **UI Framework**   | React Native              | React DOM + react-leaflet |
| **Sensor Access**  | GPS, accelerometer        | Browser geolocation       |
| **Background SMS** | Yes (push notifications)  | No (browser limitation)   |
| **Time of Day**    | Auto-detected             | Toggle in UI              |
| **Safety POIs**    | Cached locally + Overpass | Overpass API only         |

## Shared Backend (Flask)

### Endpoints

```
POST   /api/sos/trigger           - Trigger SOS with Twilio SMS
POST   /api/sos/resolve           - Resolve active alert
GET    /api/sos/status/<alert_id> - Check SMS delivery status
GET    /api/sos/active            - Get all active alerts (admin)
```

### Twilio Integration (sms_service.py)

```python
# Configuration (.env)
TWILIO_ACCOUNT_SID=ACxxxxx
TWILIO_AUTH_TOKEN=xxxxx
TWILIO_FROM_NUMBER=+1234567890

# Core methods
SMSService.send_sos_notification()  # Send to single contact
SMSService.send_sos_bulk()          # Send to multiple contacts
SMSService.validate_phone_number()  # Validate format
```

## Mobile Implementation

### Files

```
packages/mobile/src/
├── services/sos.ts              - SOS service
├── context/OfflineContext.tsx   - Offline state + SOS integration
└── screens/MapScreen.tsx        - Shows SOS button
```

### Key Features

- ✅ Offline-first routing with local SQLite cache
- ✅ Auto-detect GPS location
- ✅ Background sync for offline data
- ✅ Time of day auto-detection
- ✅ Local emergency contacts (AsyncStorage)
- ✅ Push notifications capability
- ✅ Incident types: harassment, accident, suspicious_activity, other

### Usage

```typescript
import SOSService from "@safeher/sos";

// Add contact
await SOSService.saveEmergencyContact({
  id: "contact_1",
  name: "Mom",
  phone: "+91XXXXXXXXXX",
});

// Trigger SOS
const alert = await SOSService.triggerSOS(
  location, // { lat, lng }
  emergencyContacts, // Array of contacts
  "harassment", // Incident type
  "Help needed", // Message
);

// Check SMS status
const status = await SOSService.checkSMSStatus(alert.id);
```

### SMS Delivery Status

```javascript
{
  "smsSent": 2,
  "smsFailed": 0,
  "smsResults": {
    "results": [
      {
        "success": true,
        "message_sid": "SMxxxxx",
        "contact_name": "Mom",
        "phone_number": "+91XXXXXXXXXX"
      },
      ...
    ]
  }
}
```

## Web Implementation

### Files

```
packages/web/src/
├── services/sos.js              - SOS service
├── context/SOSContext.jsx       - SOS state management
├── hooks/useSOS.js              - Context hook
└── components/SOSModal.jsx      - SOS UI modal
```

### Key Features

- ✅ Emergency contact management UI
- ✅ SOS modal with 2 tabs (Contacts + Trigger)
- ✅ Real-time SMS delivery status
- ✅ Map-based location selection
- ✅ Incident type selector
- ✅ Custom message input (160 char limit)
- ✅ Browser localStorage for contacts
- ✅ Responsive modal design

### Usage

```javascript
import { useSOSContext } from '../hooks/useSOS';

function MyComponent() {
  const {
    emergencyContacts,
    activeSOSAlert,
    sosLoading,
    sosError,
    addEmergencyContact,
    triggerSOS,
    resolveSOS
  } = useSOSContext();

  // Add contact
  await addEmergencyContact({
    id: 'contact_1',
    name: 'Mom',
    phone: '+91XXXXXXXXXX'
  });

  // Trigger SOS
  const alert = await triggerSOS(
    { lat: 28.6139, lng: 77.2090 },
    'harassment',
    'Help needed'
  );
}
```

### SOS Modal

**Tab 1: Contacts Management**

- Add new contact (name + phone)
- List saved contacts
- Delete contact button

**Tab 2: Trigger SOS**

- Location display
- Incident type dropdown
- Custom message textarea (160 char)
- Contact summary
- Trigger/Resolve buttons
- SMS status display

## Differences in Implementation

### 1. **State Management**

- **Mobile**: Custom hooks with state lifting
- **Web**: React Context for global state

### 2. **Storage**

- **Mobile**: AsyncStorage (React Native)
- **Web**: localStorage (browser)

### 3. **Location**

- **Mobile**: GPS sensor (Expo.Location)
- **Web**: Browser Geolocation API

### 4. **UI/UX**

- **Mobile**: Navigation screens + inline buttons
- **Web**: Modal popup + map button overlay

### 5. **Background Operations**

- **Mobile**: Can run in background, send push notifications
- **Web**: Foreground only (tab active), no push notifications

### 6. **Phone Number Storage**

- **Mobile**: In app (AsyncStorage)
- **Web**: In browser (localStorage)

## Shared Code (Future Optimization)

These could be moved to `@safeher/shared` for true code reuse:

```typescript
// Shared interfaces
export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
}

export interface SOSAlert {
  id: string;
  timestamp: number;
  location: { lat: number; lng: number };
  incidentType: string;
  message: string;
  emergencyContacts: EmergencyContact[];
  status: "active" | "resolved";
  smsSent?: number;
  smsFailed?: number;
}

// Shared validation
export function validatePhoneNumber(phone: string): boolean {
  if (!phone) return false;
  const clean = phone.replace(/[+ \-]/g, "");
  return phone.startsWith("+") && clean.length >= 10 && clean.length <= 15;
}
```

## API Response Format (Same for Both)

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
    "results": [...]
  }
}
```

## Deployment Checklist

### Backend

- [ ] Set Twilio credentials in production `.env`
- [ ] Enable HTTPS only (for production)
- [ ] Add rate limiting to `/api/sos/trigger`
- [ ] Enable CORS for web/mobile origins
- [ ] Set up SMS delivery webhooks for tracking
- [ ] Configure database for alert persistence

### Mobile

- [ ] Add Twilio phone number to app signup flow
- [ ] Configure automatic emergency contact sync
- [ ] Test GPS location in airplane mode (offline)
- [ ] Add push notification handler for SMS delivery
- [ ] Test background SOS triggering

### Web

- [ ] Set `REACT_APP_API_URL` in production build
- [ ] Test on mobile browsers (iOS Safari, Android Chrome)
- [ ] Add service worker for offline capability
- [ ] Test geolocation permission flow
- [ ] Monitor browser compatibility (localStorage)

## Testing Priorities

1. **Unit Tests**
   - Phone number validation
   - Contact CRUD operations
   - SMS status parsing

2. **Integration Tests**
   - SOS trigger → SMS sent
   - Backend SMS delivery tracking
   - Error handling

3. **E2E Tests**
   - Mobile: Add contact → Trigger SOS → Receive SMS
   - Web: Add contact → Modal trigger → Receive SMS

## Security Considerations

✅ **Implemented**

- Phone number validation
- Location only via public Google Maps
- Credentials in server .env only
- API endpoint protection

⚠️ **TODO**

- Add rate limiting (prevent abuse)
- Add authentication to SOS endpoints
- Encrypt emergency contact backup
- Add SOS history logging
- Implement SMS delivery DLP

## Monitoring & Logging

Recommended metrics:

- SOS triggers per day
- SMS delivery success rate
- Average SMS delivery time
- Failed SMS reasons
- Error frequencies

## Future Enhancements

1. **Voice Calls** - Twilio Voice integration
2. **Location Sharing** - Share live location with contacts
3. **Confirmation** - Require contact confirmation to close SOS
4. **Analytics** - Track SOS usage patterns
5. **Multi-language** - SMS in user's language
6. **Emergency Services** - Auto-call police/emergency services
7. **SOS History** - View past SOS alerts
8. **Trusted Zones** - Disable SOS in safe areas
