import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from "react";
import {
  SOSAlert,
  SOSState,
  EmergencyContact,
  GeoPoint,
} from "@safeher/shared";
import { useLocation } from "./LocationContext";
import SOSService from "@services/sos";

interface SOSContextType extends SOSState {
  addEmergencyContact: (contact: EmergencyContact) => void;
  removeEmergencyContact: (contactId: string) => void;
  triggerSOS: (incidentType?: string, message?: string) => Promise<void>;
  resolveSOS: (alertId: string) => Promise<void>;
  loadEmergencyContacts: () => Promise<void>;
}

const SOSContext = createContext<SOSContextType | undefined>(undefined);

export function SOSProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SOSState>({
    isSOSActive: false,
    currentAlert: null,
    emergencyContacts: [],
    lastSOSTime: undefined,
    isLoading: false,
    error: null,
  });

  const { currentLocation } = useLocation();

  // Load emergency contacts on mount
  useEffect(() => {
    loadEmergencyContacts();
  }, []);

  const loadEmergencyContacts = useCallback(async () => {
    try {
      const contacts = await SOSService.getEmergencyContacts();
      setState((prev) => ({
        ...prev,
        emergencyContacts: contacts,
      }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: "Failed to load emergency contacts",
      }));
    }
  }, []);

  const addEmergencyContact = useCallback((contact: EmergencyContact) => {
    setState((prev) => ({
      ...prev,
      emergencyContacts: [...prev.emergencyContacts, contact],
    }));
    SOSService.saveEmergencyContact(contact).catch((error) => {
      setState((prev) => ({
        ...prev,
        error: "Failed to save emergency contact",
      }));
    });
  }, []);

  const removeEmergencyContact = useCallback((contactId: string) => {
    setState((prev) => ({
      ...prev,
      emergencyContacts: prev.emergencyContacts.filter(
        (c) => c.id !== contactId,
      ),
    }));
    SOSService.deleteEmergencyContact(contactId).catch((error) => {
      setState((prev) => ({
        ...prev,
        error: "Failed to delete emergency contact",
      }));
    });
  }, []);

  const triggerSOS = useCallback(
    async (incidentType?: string, message?: string) => {
      if (!currentLocation) {
        setState((prev) => ({
          ...prev,
          error: "Current location not available",
        }));
        return;
      }

      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      try {
        const alert = await SOSService.triggerSOS(
          currentLocation,
          state.emergencyContacts,
          incidentType as any,
          message,
        );

        setState((prev) => ({
          ...prev,
          isSOSActive: true,
          currentAlert: alert,
          lastSOSTime: Date.now(),
          isLoading: false,
        }));
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error:
            error instanceof Error ? error.message : "Failed to trigger SOS",
        }));
      }
    },
    [currentLocation, state.emergencyContacts],
  );

  const resolveSOS = useCallback(async (alertId: string) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      await SOSService.resolveSOS(alertId);

      setState((prev) => ({
        ...prev,
        isSOSActive: false,
        currentAlert: null,
        isLoading: false,
      }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : "Failed to resolve SOS",
      }));
    }
  }, []);

  return (
    <SOSContext.Provider
      value={{
        ...state,
        addEmergencyContact,
        removeEmergencyContact,
        triggerSOS,
        resolveSOS,
        loadEmergencyContacts,
      }}
    >
      {children}
    </SOSContext.Provider>
  );
}

export function useSOS(): SOSContextType {
  const context = useContext(SOSContext);
  if (context === undefined) {
    throw new Error("useSOS must be used within SOSProvider");
  }
  return context;
}
