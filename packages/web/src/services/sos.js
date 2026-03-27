/**
 * SOS Service for web app
 * Handles emergency alert triggering and emergency contact management
 */

const API_ENDPOINT = process.env.REACT_APP_API_URL || "http://localhost:5000";
const CONTACTS_STORAGE_KEY = "@safeher_emergency_contacts_web";
const ACTIVE_SOS_KEY = "@safeher_active_sos_web";

class SOSService {
  /**
   * Get all saved emergency contacts from local storage
   */
  async getEmergencyContacts() {
    try {
      const stored = localStorage.getItem(CONTACTS_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error("Error loading emergency contacts:", error);
      return [];
    }
  }

  /**
   * Save a new emergency contact
   */
  async saveEmergencyContact(contact) {
    try {
      const existing = await this.getEmergencyContacts();
      const updated = [...existing.filter((c) => c.id !== contact.id), contact];
      localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(updated));
      return contact;
    } catch (error) {
      throw new Error("Failed to save emergency contact");
    }
  }

  /**
   * Delete an emergency contact
   */
  async deleteEmergencyContact(contactId) {
    try {
      const existing = await this.getEmergencyContacts();
      const updated = existing.filter((c) => c.id !== contactId);
      localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(updated));
    } catch (error) {
      throw new Error("Failed to delete emergency contact");
    }
  }

  /**
   * Trigger SOS alert with Twilio SMS notifications
   */
  async triggerSOS(
    location,
    emergencyContacts,
    incidentType = "other",
    message = "",
  ) {
    try {
      if (emergencyContacts.length === 0) {
        throw new Error(
          "No emergency contacts configured. Please add at least one contact.",
        );
      }

      const alertId = `sos_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Send to backend
      const response = await fetch(`${API_ENDPOINT}/api/sos/trigger`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          location: { lat: location.lat, lng: location.lng },
          incidentType: incidentType || "other",
          message: message || "Emergency SOS activated",
          emergencyContacts: emergencyContacts.map((c) => ({
            name: c.name,
            phone: c.phone,
          })),
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to trigger SOS");
      }

      const data = await response.json();

      const alert = {
        id: data.alertId || alertId,
        timestamp: Date.now(),
        location,
        incidentType,
        message,
        emergencyContacts,
        status: "active",
        smsSent: data.smsSent || 0,
        smsFailed: data.smsFailed || 0,
        smsResults: data.smsResults || {},
      };

      // Store active alert locally
      localStorage.setItem(ACTIVE_SOS_KEY, JSON.stringify(alert));

      return alert;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Resolve SOS alert
   */
  async resolveSOS(alertId) {
    try {
      const response = await fetch(`${API_ENDPOINT}/api/sos/resolve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ alertId }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to resolve SOS");
      }

      // Remove from local storage
      localStorage.removeItem(ACTIVE_SOS_KEY);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get active SOS alert
   */
  async getActiveSOSAlert() {
    try {
      const alert = localStorage.getItem(ACTIVE_SOS_KEY);
      return alert ? JSON.parse(alert) : null;
    } catch (error) {
      console.error("Error getting active SOS alert:", error);
      return null;
    }
  }

  /**
   * Check SMS delivery status for an SOS alert
   */
  async checkSMSStatus(alertId) {
    try {
      const response = await fetch(
        `${API_ENDPOINT}/api/sos/status/${alertId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to check SMS status");
      }

      const data = await response.json();
      return data.alert;
    } catch (error) {
      console.error("Error checking SMS status:", error);
      throw error;
    }
  }
}

export default new SOSService();
