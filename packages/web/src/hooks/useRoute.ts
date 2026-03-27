import React, { useState, useCallback } from 'react';
import { RouteResult, SafetyPOI } from '@safeher/shared';

interface RoutingState {
  loading: boolean;
  data: any;
  error: string | null;
}

export function useRoute(
  startPoint: { lat: number; lng: number } | null,
  endPoint: { lat: number; lng: number } | null,
  timeOfDay: 'day' | 'night'
) {
  const [routingState, setRoutingState] = useState<RoutingState>({
    loading: false,
    data: null,
    error: null,
  });
  const [safetyPOIs, setSafetyPOIs] = useState<{
    police: any[];
    cctv: any[];
    lights: any[];
  }>({
    police: [],
    cctv: [],
    lights: [],
  });
  const [loadingPOIs, setLoadingPOIs] = useState(false);

  const fetchSafetyPOIs = useCallback(
    (routeCoords: [number, number][]) => {
      if (!routeCoords || routeCoords.length === 0) return;
      setLoadingPOIs(true);

      const lats = routeCoords.map((c) => c[1]);
      const lngs = routeCoords.map((c) => c[0]);

      const pad = 0.05;
      const south = Math.min(...lats) - pad;
      const north = Math.max(...lats) + pad;
      const west = Math.min(...lngs) - pad;
      const east = Math.max(...lngs) + pad;

      const executeOverpass = (includeLights: boolean) => {
        let query = `[out:json][timeout:15];(`;
        query += `nwr["amenity"="police"](${south},${west},${north},${east});`;
        query += `nwr["man_made"="surveillance"](${south},${west},${north},${east});`;
        if (includeLights && timeOfDay === 'night') {
          query += `nwr["highway"="street_lamp"](${south},${west},${north},${east});`;
        }
        query += `);out center;`;

        return fetch(
          `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(
            query
          )}`
        ).then((res) => {
          if (!res.ok) throw new Error('Overpass Density Timeout');
          return res.json();
        });
      };

      executeOverpass(true)
        .then((data) => {
          const elements = data.elements || [];

          const police = elements
            .filter((e: any) => e.tags?.amenity === 'police')
            .map((e: any) => ({
              id: e.id,
              lat: e.lat || e.center?.lat,
              lon: e.lon || e.center?.lon,
              tags: e.tags,
            }));

          const cctv = elements
            .filter(
              (e: any) =>
                e.tags?.man_made === 'surveillance' ||
                e.tags?.['surveillance:type']
            )
            .map((e: any) => ({
              id: e.id,
              lat: e.lat || e.center?.lat,
              lon: e.lon || e.center?.lon,
              tags: e.tags,
            }));

          const lights = elements
            .filter((e: any) => e.tags?.highway === 'street_lamp')
            .map((e: any) => ({
              id: e.id,
              lat: e.lat || e.center?.lat,
              lon: e.lon || e.center?.lon,
              tags: e.tags,
            }));

          setSafetyPOIs({ police, cctv, lights });
          setLoadingPOIs(false);
        })
        .catch((err: any) => {
          console.warn('Overpass fallback...', err);
          executeOverpass(false)
            .then((data) => {
              const elements = data.elements || [];
              const police = elements
                .filter((e: any) => e.tags?.amenity === 'police')
                .map((e: any) => ({
                  id: e.id,
                  lat: e.lat || e.center?.lat,
                  lon: e.lon || e.center?.lon,
                  tags: e.tags,
                }));
              const cctv = elements
                .filter(
                  (e: any) =>
                    e.tags?.man_made === 'surveillance' ||
                    e.tags?.['surveillance:type']
                )
                .map((e: any) => ({
                  id: e.id,
                  lat: e.lat || e.center?.lat,
                  lon: e.lon || e.center?.lon,
                  tags: e.tags,
                }));

              setSafetyPOIs({ police, cctv, lights: [] });
              setLoadingPOIs(false);
            })
            .catch(() => setLoadingPOIs(false));
        });
    },
    [timeOfDay]
  );

  const startJourney = useCallback(async () => {
    if (!startPoint || !endPoint) {
      alert('Both Origin and Destination must be set!');
      return;
    }

    setRoutingState({ loading: true, data: null, error: null });
    setSafetyPOIs({ police: [], cctv: [], lights: [] });

    const url = `http://127.0.0.1:5000/safest-route?start_lat=${startPoint.lat}&start_lon=${startPoint.lng}&end_lat=${endPoint.lat}&end_lon=${endPoint.lng}&time_of_day=${timeOfDay}`;

    try {
      const res = await fetch(url);
      const data = await res.json();

      if (data.error) throw new Error(data.error);

      setRoutingState({ loading: false, data, error: null });
      if (data.best_route && data.best_route.route.geometry.coordinates) {
        fetchSafetyPOIs(data.best_route.route.geometry.coordinates);
      }
    } catch (err: any) {
      setRoutingState({
        loading: false,
        data: null,
        error: err.message,
      });
    }
  }, [startPoint, endPoint, timeOfDay, fetchSafetyPOIs]);

  const cancelJourney = useCallback(() => {
    setRoutingState({ loading: false, data: null, error: null });
    setSafetyPOIs({ police: [], cctv: [], lights: [] });
  }, []);

  return {
    routingState,
    safetyPOIs,
    loadingPOIs,
    startJourney,
    cancelJourney,
  };
}
