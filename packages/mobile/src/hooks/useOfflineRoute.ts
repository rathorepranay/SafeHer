import { useState, useCallback, useEffect, useRef } from 'react';
import { GeoPoint, SafetyPOI } from '@safeher/shared';
import { OfflineRoutingEngine, RouteResult } from '@services/routingEngine';
import { SQLiteManager } from '@services/sqlite';
import { useOffline } from '@context/OfflineContext';

export function useOfflineRoute() {
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [safePoints, setSafePoints] = useState<SafetyPOI[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const routingEngineRef = useRef<OfflineRoutingEngine | null>(null);
  const sqliteRef = useRef<SQLiteManager | null>(null);
  const { isOnline } = useOffline();

  // Initialize routing engine and SQLite on mount
  useEffect(() => {
    const initialize = async () => {
      try {
        // Initialize SQLite
        const sqlite = new SQLiteManager();
        await sqlite.initialize();
        sqliteRef.current = sqlite;

        // Load offline data from backend if available
        const geoJsonUrl =
          process.env.REACT_APP_BACKEND_URL || 'http://10.3.50.140:5000';
        try {
          const response = await fetch(`${geoJsonUrl}/crime-map`);
          const geoData = await response.json();

          // Initialize routing engine with GeoJSON data
          const engine = new OfflineRoutingEngine();
          await engine.initialize(geoData);
          routingEngineRef.current = engine;

          console.log('[useOfflineRoute] Services initialized');
        } catch (e) {
          console.warn('[useOfflineRoute] Failed to load online crime data, will use cache:', e);
          // Continue with engine but without initial GeoJSON
          const engine = new OfflineRoutingEngine();
          routingEngineRef.current = engine;
        }
      } catch (err) {
        console.error('[useOfflineRoute] Initialization failed:', err);
        setError(
          err instanceof Error ? err.message : 'Failed to initialize routing'
        );
      }
    };

    initialize();

    return () => {
      // Cleanup
      if (sqliteRef.current) {
        sqliteRef.current.close();
      }
    };
  }, []);

  const findRoute = useCallback(
    async (
      start: GeoPoint,
      end: GeoPoint,
      timeOfDay: 'day' | 'night'
    ) => {
      if (!routingEngineRef.current) {
        setError('Routing engine not initialized');
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        console.log('[useOfflineRoute] Finding route:', {
          start,
          end,
          timeOfDay,
          isOnline,
        });

        // Check cache first
        const cached = routingEngineRef.current.getCachedRoute(
          start,
          end
        );
        if (cached) {
          console.log('[useOfflineRoute] Using cached route');
          setRoute(cached);
          return;
        }

        // Try to fetch from backend if online
        let result: RouteResult | null = null;

        if (isOnline) {
          try {
            // Fetch from backend
            const backendUrl =
              process.env.REACT_APP_BACKEND_URL || 'http://10.3.50.140:5000';
            const url = `${backendUrl}/safest-route?start_lat=${start.lat}&start_lon=${start.lng}&end_lat=${end.lat}&end_lon=${end.lng}&time_of_day=${timeOfDay}`;

            console.log('[useOfflineRoute] Fetching from backend:', url);
            const response = await fetch(url);

            if (!response.ok) {
              throw new Error(`Backend error: ${response.statusText}`);
            }

            const data = await response.json();
            if (data.error) throw new Error(data.error);

            result = data.best_route;

            // Cache the result
            if (sqliteRef.current) {
              await sqliteRef.current.cacheRoute(
                start.lat,
                start.lng,
                end.lat,
                end.lng,
                JSON.stringify(result)
              );
            }

            console.log('[useOfflineRoute] Route fetched from backend');
          } catch (backendError) {
            console.warn('[useOfflineRoute] Backend fetch failed, using heuristic:', backendError);
            // Fall through to heuristic
          }
        }

        // If still no result, use heuristic routing
        if (!result) {
          console.log('[useOfflineRoute] Using heuristic offline routing');
          result = await routingEngineRef.current.findSafestRoute(
            start,
            end,
            timeOfDay,
            false, // offline
            safePoints
          );
        }

        setRoute(result);

        // Fetch safety POIs if we have route coordinates
        if (result.route.geometry.coordinates.length > 0) {
          const lats = result.route.geometry.coordinates.map(c => c[1]);
          const lons = result.route.geometry.coordinates.map(c => c[0]);

          const pad = 0.05;
          const south = Math.min(...lats) - pad;
          const north = Math.max(...lats) + pad;
          const west = Math.min(...lons) - pad;
          const east = Math.max(...lons) + pad;

          try {
            const query = `[out:json][timeout:15];(nwr["amenity"="police"](${south},${west},${north},${east});nwr["man_made"="surveillance"](${south},${west},${north},${east}););out center;`;
            const poiResponse = await fetch(
              `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`
            );

            if (poiResponse.ok) {
              const poiData = await poiResponse.json();
              const pois: SafetyPOI[] = (poiData.elements || []).map(
                (e: any) => ({
                  id: String(e.id),
                  type: e.tags?.amenity === 'police' ? 'police' : 'cctv',
                  lat: e.lat || e.center?.lat,
                  lon: e.lon || e.center?.lon,
                  name: e.tags?.name,
                })
              );

              setSafePoints(pois);
            }
          } catch (poiError) {
            console.warn('[useOfflineRoute] Failed to fetch POIs:', poiError);
          }
        }
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Unknown error';
        setError(errorMsg);
        console.error('[useOfflineRoute] Error:', err);
      } finally {
        setIsLoading(false);
      }
    },
    [isOnline, safePoints]
  );

  const clearRoute = useCallback(() => {
    setRoute(null);
    setSafePoints([]);
    setError(null);
  }, []);

  return { route, safePoints, isLoading, error, findRoute, clearRoute };
}
