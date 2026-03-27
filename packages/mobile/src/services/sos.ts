import { SOSAlert, SOSResponse, EmergencyContact, GeoPoint } from '@safeher/shared';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_ENDPOINT } from '@safeher/shared/utils/constants';

class SOSService {
  private readonly CONTACTS_STORAGE_KEY = '@safeher_emergency_contacts';
  private readonly BACKEND_URL = API_ENDPOINT || 'http://localhost:5000';

  /**
   * Get all saved emergency contacts from local storage
   */
  async getEmergencyContacts(): Promise<EmergencyContact[]> {
    try {
      const stored = await AsyncStorage.getItem(this.CONTACTS_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error loading emergency contacts:', error);
      return [];
    }
  }

  /**
   * Save a new emergency contact
   */
  async saveEmergencyContact(contact: EmergencyContact): Promise<EmergencyContact> {
    try {
      const existing = await this.getEmergencyContacts();
      const updated = [...existing.filter(c => c.id !== contact.id), contact];
      await AsyncStorage.setItem(this.CONTACTS_STORAGE_KEY, JSON.stringify(updated));
      return contact;
    } catch (error) {
      throw new Error('Failed to save emergency contact');
    }
  }

  /**
   * Delete an emergency contact
   */
  async deleteEmergencyContact(contactId: string): Promise<void> {
    try {
      const existing = await this.getEmergencyContacts();
      const updated = existing.filter(c => c.id !== contactId);
      await AsyncStorage.setItem(this.CONTACTS_STORAGE_KEY, JSON.stringify(updated));
    } catch (error) {
      throw new Error('Failed to delete emergency contact');
    }
  }

  /**
   * Trigger SOS alert - sends alert to backend and notifies emergency contacts
   */
  async triggerSOS(
    location: GeoPoint,
    emergencyContacts: EmergencyContact[],
    incidentType?: string,
    message?: string
  ): Promise<SOSAlert> {
    try {
      if (emergencyContacts.length === 0) {
        throw new Error('No emergency contacts configured. Please add at least one contact.');
      }

      const alert: SOSAlert = {
        id: `sos_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: 0, // Will be set by backend
        timestamp: Date.now(),
        location,
        status: 'active',
        emergencyContacts,
        message,
        incidentType: incidentType as any,
      };

      // Send to backend
      const response = await fetch(`${this.BACKEND_URL}/api/sos/trigger`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          location: { lat: location.lat, lng: location.lng },
          incidentType: incidentType || 'other',
          message: message || 'Emergency SOS activated',
          emergencyContacts: emergencyContacts.map(c => ({
            name: c.name,
            phone: c.phone,
          })),
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to trigger SOS');
      }

      const data: SOSResponse = await response.json();

      if (data.success && data.alertId) {
        alert.id = data.alertId;
      }

      // Store active alert locally
      await AsyncStorage.setItem(`@safeher_sos_${alert.id}`, JSON.stringify(alert));

      return alert;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Resolve SOS alert - mark alert as resolved
   */
  async resolveSOS(alertId: string): Promise<void> {
    try {
      const response = await fetch(`${this.BACKEND_URL}/api/sos/resolve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ alertId }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to resolve SOS');
      }

      // Remove from local storage
      await AsyncStorage.removeItem(`@safeher_sos_${alertId}`);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get active SOS alert
   */
  async getActiveSOSAlert(): Promise<SOSAlert | null> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const sosKeys = keys.filter(key => key.startsWith('@safeher_sos_'));

      if (sosKeys.length === 0) return null;

      const alert = await AsyncStorage.getItem(sosKeys[0]);
      return alert ? JSON.parse(alert) : null;
    } catch (error) {
      console.error('Error getting active SOS alert:', error);
      return null;
    }
  }

  /**
   * Check SMS delivery status for an SOS alert
   * Backend sends SMS via Twilio - this method retrieves delivery status
   */
  async checkSMSStatus(alertId: string): Promise<any> {
    try {
      const response = await fetch(`${this.BACKEND_URL}/api/sos/status/${alertId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to check SMS status');
      }

      const data = await response.json();
      return data.alert;
    } catch (error) {
      console.error('Error checking SMS status:', error);
      throw error;
    }
  }
}

export default new SOSService();
