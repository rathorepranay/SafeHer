import React, { createContext, useState, useCallback, useEffect } from 'react';
import SOSService from '../services/sos';

export const SOSContext = createContext();

export function SOSProvider({ children }) {
  const [emergencyContacts, setEmergencyContacts] = useState([]);
  const [activeSOSAlert, setActiveSOSAlert] = useState(null);
  const [sosLoading, setSosLoading] = useState(false);
  const [sosError, setSosError] = useState(null);

  // Load contacts and active alert on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const contacts = await SOSService.getEmergencyContacts();
        setEmergencyContacts(contacts);

        const alert = await SOSService.getActiveSOSAlert();
        setActiveSOSAlert(alert);
      } catch (error) {
        console.error('Error loading SOS data:', error);
      }
    };

    loadData();
  }, []);

  const addEmergencyContact = useCallback(
    async (contact) => {
      try {
        setSosError(null);
        const saved = await SOSService.saveEmergencyContact(contact);
        setEmergencyContacts((prev) => [
          ...prev.filter((c) => c.id !== contact.id),
          saved,
        ]);
        return saved;
      } catch (error) {
        setSosError(error.message);
        throw error;
      }
    },
    []
  );

  const removeEmergencyContact = useCallback(async (contactId) => {
    try {
      setSosError(null);
      await SOSService.deleteEmergencyContact(contactId);
      setEmergencyContacts((prev) => prev.filter((c) => c.id !== contactId));
    } catch (error) {
      setSosError(error.message);
      throw error;
    }
  }, []);

  const triggerSOS = useCallback(
    async (location, incidentType = 'other', message = '') => {
      try {
        setSosError(null);
        setSosLoading(true);

        const alert = await SOSService.triggerSOS(
          location,
          emergencyContacts,
          incidentType,
          message
        );

        setActiveSOSAlert(alert);
        return alert;
      } catch (error) {
        setSosError(error.message);
        throw error;
      } finally {
        setSosLoading(false);
      }
    },
    [emergencyContacts]
  );

  const resolveSOS = useCallback(async (alertId) => {
    try {
      setSosError(null);
      setSosLoading(true);

      await SOSService.resolveSOS(alertId);
      setActiveSOSAlert(null);
    } catch (error) {
      setSosError(error.message);
      throw error;
    } finally {
      setSosLoading(false);
    }
  }, []);

  const checkSMSStatus = useCallback(async (alertId) => {
    try {
      setSosError(null);
      const alert = await SOSService.checkSMSStatus(alertId);
      setActiveSOSAlert(alert);
      return alert;
    } catch (error) {
      setSosError(error.message);
      throw error;
    }
  }, []);

  return (
    <SOSContext.Provider
      value={{
        emergencyContacts,
        activeSOSAlert,
        sosLoading,
        sosError,
        addEmergencyContact,
        removeEmergencyContact,
        triggerSOS,
        resolveSOS,
        checkSMSStatus,
      }}
    >
      {children}
    </SOSContext.Provider>
  );
}
