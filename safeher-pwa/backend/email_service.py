"""
Email service for sending SOS alerts to emergency contacts
Uses Gmail SMTP (requires app password, not regular password)
"""

import smtplib
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from dotenv import load_dotenv

load_dotenv()


class EmailService:
    def __init__(self):
        self.smtp_server = os.getenv('SMTP_SERVER', 'smtp.gmail.com')
        self.smtp_port = int(os.getenv('SMTP_PORT', 587))
        self.sender_email = os.getenv('SENDER_EMAIL')
        self.sender_password = os.getenv('SENDER_PASSWORD')

    def send_sos_alert(self, recipient_email, recipient_name, location, incident_type, message, alert_id):
        """
        Send SOS alert email to emergency contact
        """
        try:
            if not self.sender_email or not self.sender_password:
                print(f"[EMAIL] ⚠️ Email not configured (mock mode)")
                return {
                    'success': True,
                    'recipient_email': recipient_email,
                    'recipient_name': recipient_name,
                    'message_id': f'mock_email_{alert_id}',
                    'status': 'mock'
                }

            # Create Google Maps link
            google_maps_link = f"https://www.google.com/maps?q={location['lat']},{location['lng']}"

            # Create HTML email content
            subject = f"🚨 SOS ALERT - {incident_type.upper()}"

            html_body = f"""
            <html>
                <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="background-color: #dc2626; color: white; padding: 20px; border-radius: 8px; text-align: center;">
                        <h1 style="margin: 0;">🚨 EMERGENCY SOS ALERT</h1>
                    </div>

                    <div style="background-color: #f9fafb; padding: 20px; margin-top: 20px; border-radius: 8px;">
                        <h2 style="color: #374151; margin-top: 0;">Hello {recipient_name},</h2>
                        <p style="color: #6b7280; font-size: 16px;">
                            <strong>An emergency SOS alert has been triggered by SafeHer</strong>
                        </p>

                        <div style="background-color: white; padding: 15px; border-left: 4px solid #dc2626; margin: 20px 0;">
                            <p style="margin: 8px 0;"><strong>Incident Type:</strong> {incident_type.upper()}</p>
                            <p style="margin: 8px 0;"><strong>Message:</strong> {message}</p>
                            <p style="margin: 8px 0;"><strong>Alert ID:</strong> {alert_id}</p>
                            <p style="margin: 8px 0;"><strong>Time:</strong> {_get_current_time()}</p>
                        </div>

                        <div style="margin: 20px 0;">
                            <a href="{google_maps_link}" style="display: inline-block; background-color: #10b981; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold;">
                                📍 View Location on Google Maps
                            </a>
                        </div>

                        <div style="background-color: #fef2f2; border: 1px solid #fecaca; padding: 15px; border-radius: 6px; margin-top: 20px;">
                            <p style="color: #991b1b; margin: 0;">
                                <strong>⚠️ Important:</strong> This is an automated alert.
                                Please contact the person immediately to ensure they are safe.
                            </p>
                        </div>

                        <div style="border-top: 1px solid #e5e7eb; margin-top: 20px; padding-top: 20px; color: #9ca3af; font-size: 12px;">
                            <p>This email was sent by SafeHer - Women's Safety Navigation App</p>
                            <p>If you believe this is a mistake, please contact the sender directly.</p>
                        </div>
                    </div>
                </body>
            </html>
            """

            # Create plain text version
            text_body = f"""
EMERGENCY SOS ALERT

Hello {recipient_name},

An emergency SOS alert has been triggered by SafeHer.

Incident Type: {incident_type.upper()}
Message: {message}
Alert ID: {alert_id}
Location: {google_maps_link}

Please contact the person immediately to ensure they are safe.

---
SafeHer - Women's Safety Navigation App
            """

            # Create message
            msg = MIMEMultipart('alternative')
            msg['Subject'] = subject
            msg['From'] = self.sender_email
            msg['To'] = recipient_email

            msg.attach(MIMEText(text_body, 'plain'))
            msg.attach(MIMEText(html_body, 'html'))

            # Send email
            print(f"\n[EMAIL] Sending SOS alert email...")
            print(f"  From: {self.sender_email}")
            print(f"  To: {recipient_email}")
            print(f"  Recipient: {recipient_name}")
            print(f"  Subject: {subject}")

            with smtplib.SMTP(self.smtp_server, self.smtp_port) as server:
                server.starttls()
                server.login(self.sender_email, self.sender_password)
                server.send_message(msg)

            print(f"[EMAIL] ✓ Email sent successfully to {recipient_email}")

            return {
                'success': True,
                'recipient_email': recipient_email,
                'recipient_name': recipient_name,
                'message_id': msg['Subject'],
                'status': 'sent'
            }

        except Exception as e:
            print(f"[EMAIL] ✗ Email FAILED for {recipient_email}")
            print(f"  Error: {str(e)}")

            return {
                'success': False,
                'recipient_email': recipient_email,
                'recipient_name': recipient_name,
                'error': str(e),
                'status': 'failed'
            }

    def send_sos_bulk(self, contacts, location, incident_type, message, alert_id):
        """
        Send SOS alert emails to multiple contacts
        """
        results = {
            'sent': 0,
            'failed': 0,
            'results': []
        }

        for contact in contacts:
            result = self.send_sos_alert(
                recipient_email=contact.get('email'),
                recipient_name=contact.get('name'),
                location=location,
                incident_type=incident_type,
                message=message,
                alert_id=alert_id
            )

            if result['success'] and result['status'] != 'mock':
                results['sent'] += 1
            else:
                results['failed'] += 1

            results['results'].append(result)

        return results


def _get_current_time():
    """Get current time in readable format"""
    from datetime import datetime
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


# Create singleton instance
email_service = EmailService()
