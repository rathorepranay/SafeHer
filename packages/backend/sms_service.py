"""
SMS Service using Twilio for emergency notifications
Handles sending SOS alert messages to emergency contacts via SMS
"""

from twilio.rest import Client
from dotenv import load_dotenv
import os
from typing import List, Dict, Optional
import logging

# Load environment variables
load_dotenv()

logger = logging.getLogger(__name__)

class SMSService:
    """Service for sending SMS notifications via Twilio"""

    def __init__(self):
        """Initialize Twilio client with credentials from environment"""
        self.account_sid = os.getenv('TWILIO_ACCOUNT_SID')
        self.auth_token = os.getenv('TWILIO_AUTH_TOKEN')
        self.from_number = os.getenv('TWILIO_FROM_NUMBER')

        if not all([self.account_sid, self.auth_token, self.from_number]):
            logger.warning(
                "Twilio credentials not fully configured. "
                "SMS will not be sent. Set TWILIO_ACCOUNT_SID, "
                "TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER in .env"
            )
            self.client = None
        else:
            try:
                self.client = Client(self.account_sid, self.auth_token)
                logger.info("Twilio SMS service initialized successfully")
            except Exception as e:
                logger.error(f"Failed to initialize Twilio client: {e}")
                self.client = None

    def send_sos_notification(
        self,
        phone_number: str,
        contact_name: str,
        location: Dict[str, float],
        incident_type: str,
        message: str,
        alert_id: str
    ) -> Dict[str, any]:
        """
        Send SOS notification SMS to a contact

        Args:
            phone_number: Recipient phone number (e.g., "+91XXXXXXXXXX")
            contact_name: Name of the emergency contact
            location: Dict with 'lat' and 'lng' keys
            incident_type: Type of incident (harassment, accident, suspicious_activity, other)
            message: Custom message from user
            alert_id: Unique SOS alert ID

        Returns:
            Dict with 'success': bool and 'message_sid' or 'error'
        """

        if not self.client:
            logger.error("Twilio client not initialized. Cannot send SMS.")
            return {
                'success': False,
                'error': 'SMS service not configured'
            }

        try:
            # Format location as Google Maps link
            maps_url = f"https://maps.google.com/?q={location['lat']},{location['lng']}"

            # Craft SMS message (keep under 160 chars per segment)
            sms_body = (
                f"🆘 SAFEHER EMERGENCY ALERT 🆘\n\n"
                f"Contact: SafeHer User\n"
                f"Incident: {incident_type.replace('_', ' ').title()}\n"
                f"Message: {message}\n"
                f"Location: {maps_url}\n"
                f"Alert ID: {alert_id[:8]}...\n"
                f"\nReply STOP to opt out."
            )

            # Send SMS via Twilio
            message_obj = self.client.messages.create(
                body=sms_body,
                from_=self.from_number,
                to=phone_number
            )

            logger.info(
                f"SMS sent to {contact_name} ({phone_number}). "
                f"SID: {message_obj.sid}"
            )

            return {
                'success': True,
                'message_sid': message_obj.sid,
                'phone_number': phone_number,
                'contact_name': contact_name
            }

        except Exception as e:
            logger.error(f"Failed to send SMS to {phone_number}: {e}")
            return {
                'success': False,
                'error': str(e),
                'phone_number': phone_number
            }

    def send_sos_bulk(
        self,
        contacts: List[Dict[str, str]],
        location: Dict[str, float],
        incident_type: str,
        message: str,
        alert_id: str
    ) -> Dict[str, any]:
        """
        Send SOS notifications to multiple emergency contacts

        Args:
            contacts: List of dicts with 'name' and 'phone' keys
            location: Dict with 'lat' and 'lng' keys
            incident_type: Type of incident
            message: Custom message from user
            alert_id: Unique SOS alert ID

        Returns:
            Dict with 'success': bool, 'sent': count, 'failed': count, 'results': list
        """

        results = []
        sent_count = 0
        failed_count = 0

        for contact in contacts:
            result = self.send_sos_notification(
                phone_number=contact.get('phone'),
                contact_name=contact.get('name'),
                location=location,
                incident_type=incident_type,
                message=message,
                alert_id=alert_id
            )

            results.append(result)
            if result['success']:
                sent_count += 1
            else:
                failed_count += 1

        return {
            'success': failed_count == 0,
            'sent': sent_count,
            'failed': failed_count,
            'results': results
        }

    def validate_phone_number(self, phone_number: str) -> bool:
        """
        Validate if phone number is in correct format

        Args:
            phone_number: Phone number string (should start with +)

        Returns:
            bool: True if valid format, False otherwise
        """

        if not phone_number:
            return False

        # Basic validation: should start with + and contain 10-15 digits
        clean = phone_number.replace('+', '').replace(' ', '').replace('-', '')
        return phone_number.startswith('+') and 10 <= len(clean) <= 15


# Initialize SMS service
sms_service = SMSService()
