import React, { createContext, useState, useCallback, useContext, useEffect } from 'react';
import { GeoPoint } from '@safeher/shared';

export interface LocationContextType {
  currentLocation: GeoPoint | null;
  hasPermission: boolean;
  isTracking: boolean;
  locationError: string | null;
  requestPermission: () => Promise<boolean>;
  startTracking: () => Promise<void>;
  stopTracking: () => void;
  getCurrentLocation: () => Promise<GeoPoint | null>;
}

const LocationContext = createContext<LocationContextType | undefined>(
  undefined
);

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [currentLocation, setCurrentLocation] = useState<GeoPoint | null>(null);
  const [hasPermission, setHasPermission] = useState(false);
  const [isTracking, setIsTracking] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [watchId, setWatchId] = useState<number | null>(null);

  // Request location permission
  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      // TODO: Implement actual permission request
      // Use expo-location or react-native-geolocation
      setHasPermission(true);
      return true;
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : 'Permission request failed';
      setLocationError(errorMsg);
      return false;
    }
  }, []);

  // Get current location once
  const getCurrentLocation = useCallback(async (): Promise<GeoPoint | null> => {
    try {
      if (!hasPermission) {
        const granted = await requestPermission();
        if (!granted) return null;
      }

      // TODO: Implement actual location fetch
      // This is a placeholder
      return {
        lat: 20.5937,
        lng: 78.9629,
      };
    } catch (error) {
      const errorMsg =
        error instanceof Error
          ? error.message
          : 'Failed to get location';
      setLocationError(errorMsg);
      return null;
    }
  }, [hasPermission, requestPermission]);

  // Start continuous location tracking
  const startTracking = useCallback(async () => {
    try {
      if (!hasPermission) {
        const granted = await requestPermission();
        if (!granted) return;
      }

      // TODO: Implement actual geolocation watch
      // Use react-native-geolocation or expo-location
      setIsTracking(true);
    } catch (error) {
      const errorMsg =
        error instanceof Error
          ? error.message
          : 'Failed to start tracking';
      setLocationError(errorMsg);
    }
  }, [hasPermission, requestPermission]);

  // Stop location tracking
  const stopTracking = useCallback(() => {
    if (watchId !== null) {
      // TODO: Clear watch based on implementation
      setWatchId(null);
    }
    setIsTracking(false);
  }, [watchId]);

  // Request permission on mount
  useEffect(() => {
    requestPermission();
  }, [requestPermission]);

  const value: LocationContextType = {
    currentLocation,
    hasPermission,
    isTracking,
    locationError,
    requestPermission,
    startTracking,
    stopTracking,
    getCurrentLocation,
  };

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = (): LocationContextType => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within LocationProvider');
  }
  return context;
};
