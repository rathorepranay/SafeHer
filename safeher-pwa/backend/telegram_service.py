"""
Telegram Bot Service for sending SOS alerts
Uses Telegram Bot API for instant notifications
"""

import requests
import os
from dotenv import load_dotenv

load_dotenv()


class TelegramService:
    def __init__(self):
        self.bot_token = os.getenv('TELEGRAM_BOT_TOKEN', '')
        self.user_id = os.getenv('TELEGRAM_USER_ID', '')
        self.api_url = f"https://api.telegram.org/bot{self.bot_token}" if self.bot_token else None

    def send_sos_alert(self, location, incident_type, message, alert_id):
        """
        Send SOS alert via Telegram to the user
        """
        try:
            if not self.bot_token or not self.user_id:
                print(f"[TELEGRAM] ⚠️ Telegram not configured (mock mode)")
                return {
                    'success': True,
                    'message_id': f'mock_tg_{alert_id}',
                    'status': 'mock'
                }

            # Create Google Maps link
            google_maps_link = f"https://www.google.com/maps?q={location['lat']},{location['lng']}"

            # Format alert message (Markdown format for Telegram)
            alert_msg = f"""🚨 *EMERGENCY SOS ALERT* 🚨

*Incident Type:* {incident_type.upper()}

*Message:* {message}

📍 *Location:* [{location['lat']}, {location['lng']}]

🔗 [View on Google Maps]({google_maps_link})

*Alert ID:* `{alert_id}`

⚠️ This is an automated alert from SafeHer"""

            print(f"\n[TELEGRAM] Sending SOS alert to your Telegram...")
            print(f"  Chat ID: {self.user_id}")
            print(f"  Incident: {incident_type}")
            print(f"  Alert ID: {alert_id}")

            # Send via Telegram Bot API
            payload = {
                'chat_id': self.user_id,
                'text': alert_msg,
                'parse_mode': 'Markdown'
            }

            response = requests.post(
                f"{self.api_url}/sendMessage",
                json=payload,
                timeout=10
            )

            response_data = response.json()

            if response_data.get('ok'):
                msg_id = response_data['result']['message_id']
                print(f"[TELEGRAM] ✓ Telegram sent successfully!")
                print(f"  Message ID: {msg_id}\n")

                return {
                    'success': True,
                    'message_id': msg_id,
                    'status': 'sent'
                }
            else:
                error_msg = response_data.get('description', 'Unknown error')
                print(f"[TELEGRAM] ✗ Telegram FAILED!")
                print(f"  Error: {error_msg}\n")

                return {
                    'success': False,
                    'error': error_msg,
                    'status': 'failed'
                }

        except Exception as e:
            print(f"[TELEGRAM] ✗ Telegram FAILED!")
            print(f"  Error: {str(e)}\n")

            return {
                'success': False,
                'error': str(e),
                'status': 'failed'
            }


# Create singleton instance
telegram_service = TelegramService()
