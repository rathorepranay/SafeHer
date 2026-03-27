import { RouteSegment, RiskAssessment, SafetyPOI, TimeOfDay, GeoPoint } from '@safeher/shared';
import { RiskEngine } from '@safeher/shared';

/**
 * Offline Routing Engine for Mobile
 * Provides offline-first route finding with fallback to backend when online
 */
export class OfflineRoutingEngine {
  private riskEngine: RiskEngine;
  private cachedRoutes: Map<string, any> = new Map();

  constructor() {
    this.riskEngine = new RiskEngine();
  }

  /**
   * Initialize the engine with district data
   */
  async initialize(geoJsonData: any): Promise<void> {
    try {
      this.riskEngine.loadDistrictCache(geoJsonData);
      console.log('[OfflineRouting] Engine initialized with district data');
    } catch (error) {
      console.error('[OfflineRouting] Failed to initialize:', error);
      throw error;
    }
  }

  /**
   * Find the safest route between two points
   * Offline-first approach:
   * 1. Check cache for existing route
   * 2. If online, fetch from backend and cache
   * 3. If offline, use heuristic routing
   */
  async findSafestRoute(
    startPoint: GeoPoint,
    endPoint: GeoPoint,
    timeOfDay: TimeOfDay,
    isOnline: boolean = true,
    safePoints: SafetyPOI[] = []
  ): Promise<RouteResult> {
    // Create cache key
    const cacheKey = this.getCacheKey(startPoint, endPoint);

    // Check cache first
    const cached = this.cachedRoutes.get(cacheKey);
    if (cached) {
      console.log('[OfflineRouting] Route found in cache');
      return cached;
    }

    // Try to fetch from backend if online
    if (isOnline) {
      try {
        const route = await this.fetchFromBackend(startPoint, endPoint, timeOfDay);
        // Cache the route
        this.cachedRoutes.set(cacheKey, route);
        return route;
      } catch (error) {
        console.warn('[OfflineRouting] Backend fetch failed, falling back to heuristic', error);
      }
    }

    // Fallback to heuristic routing (offline)
    console.log('[OfflineRouting] Using heuristic offline routing');
    return this.heuristicRoute(startPoint, endPoint, timeOfDay, safePoints);
  }

  /**
   * Evaluate multiple routes and return the best
   */
  evaluateRoutes(
    routes: RouteSegment[],
    safePoints: SafetyPOI[],
    timeOfDay: TimeOfDay
  ): { best: RouteSegment & RiskAssessment; all: (RouteSegment & RiskAssessment)[] } {
    const evaluated = routes.map((route) => ({
      ...route,
      ...this.riskEngine.evaluateRoute(route, safePoints, timeOfDay),
    }));

    // Sort by hybrid score (lower is better)
    evaluated.sort((a, b) => a.hybrid_score - b.hybrid_score);

    return {
      best: evaluated[0],
      all: evaluated,
    };
  }

  /**
   * Get cached route if available
   */
  getCachedRoute(startPoint: GeoPoint, endPoint: GeoPoint): any {
    const key = this.getCacheKey(startPoint, endPoint);
    return this.cachedRoutes.get(key) || null;
  }

  /**
   * Clear the route cache
   */
  clearCache(): void {
    this.cachedRoutes.clear();
    console.log('[OfflineRouting] Cache cleared');
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; entries: string[] } {
    return {
      size: this.cachedRoutes.size,
      entries: Array.from(this.cachedRoutes.keys()),
    };
  }

  /**
   * Private: Fetch route from backend
   */
  private async fetchFromBackend(
    startPoint: GeoPoint,
    endPoint: GeoPoint,
    timeOfDay: TimeOfDay
  ): Promise<RouteResult> {
    const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://10.3.50.140:5000';
    const url = `${backendUrl}/safest-route?start_lat=${startPoint.lat}&start_lon=${startPoint.lng}&end_lat=${endPoint.lat}&end_lon=${endPoint.lng}&time_of_day=${timeOfDay}`;

    const response = await fetch(url);
    if (!response.ok) throw new Error(`Backend error: ${response.statusText}`);

    const data = await response.json();
    if (data.error) throw new Error(data.error);

    return data.best_route;
  }

  /**
   * Private: Heuristic routing when offline
   * Creates a simple route that avoids high-risk districts
   */
  private heuristicRoute(
    startPoint: GeoPoint,
    endPoint: GeoPoint,
    timeOfDay: TimeOfDay,
    safePoints: SafetyPOI[] = []
  ): RouteResult {
    // For offline mode, create a simple straight-line route
    // In production, this would use more sophisticated algorithms
    // or pre-cached alternative routes

    const coordinates: [number, number][] = [
      [startPoint.lng, startPoint.lat],
      [endPoint.lng, endPoint.lat],
    ];

    // Create a simple route segment
    const route: RouteSegment = {
      coordinates,
      distance: this.calculateDistance(startPoint, endPoint),
      duration: this.estimateDuration(startPoint, endPoint),
    };

    // Evaluate using RiskEngine
    const assessment = this.riskEngine.evaluateRoute(route, safePoints, timeOfDay);

    return {
      route: {
        geometry: {
          type: 'LineString',
          coordinates,
        },
        distance: route.distance,
        duration: route.duration,
      },
      ...assessment,
    } as RouteResult;
  }

  /**
   * Private: Calculate approximate distance between two points (Haversine)
   */
  private calculateDistance(point1: GeoPoint, point2: GeoPoint): number {
    const R = 6371000; // Earth radius in meters
    const dLat = this.toRad(point2.lat - point1.lat);
    const dLon = this.toRad(point2.lng - point1.lng);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(point1.lat)) *
        Math.cos(this.toRad(point2.lat)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Private: Estimate duration (assumes 60 km/h average)
   */
  private estimateDuration(point1: GeoPoint, point2: GeoPoint): number {
    const distance = this.calculateDistance(point1, point2);
    const averageSpeedMs = 60000 / 3600; // 60 km/h in m/s
    return distance / averageSpeedMs;
  }

  /**
   * Private: Convert degrees to radians
   */
  private toRad(degrees: number): number {
    return (degrees * Math.PI) / 180;
  }

  /**
   * Private: Create cache key from coordinates
   */
  private getCacheKey(startPoint: GeoPoint, endPoint: GeoPoint): string {
    return `${startPoint.lat.toFixed(4)},${startPoint.lng.toFixed(4)}-${endPoint.lat.toFixed(4)},${endPoint.lng.toFixed(4)}`;
  }
}

export interface RouteResult {
  route: {
    geometry: {
      type: 'LineString';
      coordinates: [number, number][];
    };
    distance: number;
    duration: number;
  };
  total_risk: number;
  safety_bonus: number;
  adjusted_risk: number;
  districts_crossed: string[];
  hybrid_score: number;
}

export default OfflineRoutingEngine;
