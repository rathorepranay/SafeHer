import React, {
  createContext,
  useState,
  useCallback,
  useContext,
  useEffect,
} from "react";
import { Platform } from "react-native";
import { BackgroundSyncManager } from "@services/backgroundSync";
import { NetworkService } from "@services/network";

export interface OfflineContextType {
  isOnline: boolean;
  isSyncing: boolean;
  lastSyncTime: number | null;
  syncError: string | null;
  bundleVersion: string | null;
  startSync: () => Promise<void>;
  clearError: () => void;
  timeSinceSync: number | null;
  isSyncDue: boolean;
}

const OfflineContext = createContext<OfflineContextType | undefined>(undefined);

export const OfflineProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<number | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [bundleVersion, setBundleVersion] = useState<string | null>(null);

  const syncManagerRef = React.useRef<BackgroundSyncManager | null>(null);
  const networkServiceRef = React.useRef<NetworkService | null>(null);

  // Initialize services and monitor network
  useEffect(() => {
    const initializeServices = async () => {
      try {
        // Skip heavy initialization on web
        if (Platform.OS === "web") {
          console.log(
            "[OfflineContext] Skipping service init on web, using stub",
          );
          setIsOnline(true);
          return;
        }

        // Initialize network monitoring
        const networkService = new NetworkService();
        await networkService.initialize();
        networkServiceRef.current = networkService;

        // Subscribe to network changes
        const unsubscribe = networkService.subscribe((isOnlineStatus) => {
          setIsOnline(isOnlineStatus);
          console.log(
            "[OfflineContext] Network status changed:",
            isOnlineStatus,
          );

          // Auto-sync when coming online if due
          if (isOnlineStatus && isSyncDue()) {
            console.log("[OfflineContext] Auto-syncing after coming online");
            startSync();
          }
        });

        // Initialize sync manager
        const syncManager = new BackgroundSyncManager();
        syncManagerRef.current = syncManager;

        // Check sync status on mount
        const status = syncManager.getSyncStatus();
        setLastSyncTime(status.lastSyncTime);
        setBundleVersion(status.bundleVersion);

        console.log("[OfflineContext] Services initialized");

        return unsubscribe;
      } catch (error) {
        console.error("[OfflineContext] Failed to initialize services:", error);
      }
    };

    const cleanup = initializeServices();

    return () => {
      cleanup?.then((fn) => fn?.());
    };
  }, []);

  const startSync = useCallback(async () => {
    if (isSyncing) {
      console.log("[OfflineContext] Sync already in progress");
      return;
    }

    if (!isOnline) {
      setSyncError("Cannot sync while offline");
      return;
    }

    setIsSyncing(true);
    setSyncError(null);

    try {
      if (!syncManagerRef.current) {
        throw new Error("Sync manager not initialized");
      }

      console.log("[OfflineContext] Starting sync...");
      const result = await syncManagerRef.current.performSync();

      if (result.success) {
        setLastSyncTime(Date.now());
        if (result.bundleVersion) {
          setBundleVersion(result.bundleVersion);
        }
        console.log("[OfflineContext] Sync successful:", result.message);
      } else {
        setSyncError(result.message);
        console.error("[OfflineContext] Sync failed:", result.message);
      }
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : "Unknown sync error";
      setSyncError(errorMsg);
      console.error("[OfflineContext] Sync error:", error);
    } finally {
      setIsSyncing(false);
    }
  }, [isOnline, isSyncing]);

  const clearError = useCallback(() => {
    setSyncError(null);
  }, []);

  const getTimeSinceSync = (): number | null => {
    if (!lastSyncTime) return null;
    return Date.now() - lastSyncTime;
  };

  const isSyncDue = (): boolean => {
    if (!lastSyncTime) return true;
    // Sync if more than 24 hours have passed
    return Date.now() - lastSyncTime > 24 * 60 * 60 * 1000;
  };

  const value: OfflineContextType = {
    isOnline,
    isSyncing,
    lastSyncTime,
    syncError,
    bundleVersion,
    startSync,
    clearError,
    timeSinceSync: getTimeSinceSync(),
    isSyncDue: isSyncDue(),
  };

  return (
    <OfflineContext.Provider value={value}>{children}</OfflineContext.Provider>
  );
};

export const useOffline = (): OfflineContextType => {
  const context = useContext(OfflineContext);
  if (!context) {
    throw new Error("useOffline must be used within OfflineProvider");
  }
  return context;
};
