import {
  RouteSegment,
  RiskAssessment,
  SafetyPOI,
  DistrictData,
  FeatureCollection,
  TimeOfDay,
  GeoJSONFeature,
} from '../types/index.js';
import * as turf from '@turf/turf';

/**
 * RiskEngine: Core risk calculation logic for SafeHer
 * Evaluates routes based on crime risk, accident risk, and proximity to safety infrastructure
 */
export class RiskEngine {
  private districtsCache: DistrictData[] = [];
  private districtFeatures: GeoJSONFeature[] = [];

  /**
   * Load district cache from GeoJSON features
   * Must be called once before evaluating routes
   */
  loadDistrictCache(geojson: FeatureCollection): void {
    this.districtFeatures = geojson.features;
    this.districtsCache = geojson.features.map((feature) => {
      const props = feature.properties;
      return {
        name: props.District || 'Unknown',
        riskScore: props.Risk_Score || 0,
        crimeRisk: props.Crime_Risk || 0,
        accidentRisk: props.Accident_Risk || 0,
        geometry: feature.geometry,
      };
    });
  }

  /**
   * Evaluate a route's safety based on crime risk and nearby infrastructure
   */
  evaluateRoute(
    route: RouteSegment,
    safePoints: SafetyPOI[],
    timeOfDay: TimeOfDay
  ): RiskAssessment {
    if (this.districtsCache.length === 0) {
      throw new Error('District cache not loaded. Call loadDistrictCache() first.');
    }

    let totalRisk = 0;
    let safetyBonus = 0;
    const districtsCrossed = new Set<string>();

    // Sub-sample coordinates for performance (check every 50th coordinate)
    const sampleStep = Math.max(1, Math.floor(route.coordinates.length / 50));
    const sampledCoords = route.coordinates.filter((_, i) => i % sampleStep === 0);

    // Point-in-polygon checks for sampled coordinates
    for (const coord of sampledCoords) {
      const [lon, lat] = coord;
      const point = turf.point([lon, lat]);

      for (const district of this.districtsCache) {
        try {
          const polygon = turf.feature(district.geometry as any);
          if (turf.booleanPointInPolygon(point, polygon)) {
            totalRisk += district.riskScore;
            districtsCrossed.add(district.name);
            break; // Move to next coordinate once found
          }
        } catch (error) {
          // Skip districts with invalid geometry
          continue;
        }
      }
    }

    // Check proximity to safety POIs for ALL coordinates
    // If within ~400m (0.004 degrees), grant safety bonus
    const proximityThreshold = 0.004; // ~400 meters

    for (const coord of route.coordinates) {
      const [lon, lat] = coord;

      for (const poi of safePoints) {
        const lonDiff = Math.abs(lon - poi.lon);
        const latDiff = Math.abs(lat - poi.lat);

        if (lonDiff < proximityThreshold && latDiff < proximityThreshold) {
          safetyBonus += 300; // Significant risk reduction near safety infrastructure
          break; // Stop checking other POIs for this coordinate
        }
      }
    }

    // Calculate adjusted risk
    const adjustedRisk = Math.max(0, totalRisk - safetyBonus);

    // Calculate hybrid score for time-of-day aware navigation
    const hybridScore = this.calculateHybridScore(
      route.distance,
      adjustedRisk,
      timeOfDay
    );

    return {
      total_risk: totalRisk,
      safety_bonus: safetyBonus,
      adjusted_risk: adjustedRisk,
      districts_crossed: Array.from(districtsCrossed),
      hybrid_score: hybridScore,
    };
  }

  /**
   * Calculate hybrid score combining distance and risk
   * Night mode prioritizes safety (90%) over distance (10%)
   * Day mode balances safety (60%) and distance (40%)
   */
  private calculateHybridScore(
    distance: number,
    risk: number,
    timeOfDay: TimeOfDay
  ): number {
    // Normalize distance (assuming ~100km max route)
    const normalizedDist = Math.min(distance / 100000, 1);

    // Normalize risk to 0-1 range
    const normalizedRisk = Math.min(risk / 1000, 1);

    if (timeOfDay === 'night') {
      // Night: Aggressive safety priority (90% safety, 10% distance)
      return normalizedDist * 0.1 + normalizedRisk * 0.9;
    } else {
      // Day: Balanced routing (60% safety, 40% distance)
      return normalizedDist * 0.4 + normalizedRisk * 0.6;
    }
  }

  /**
   * Evaluate and rank multiple routes, returning the safest
   */
  findBestRoute(
    routes: RouteSegment[],
    safePoints: SafetyPOI[],
    timeOfDay: TimeOfDay
  ): {
    bestRoute: RouteSegment & RiskAssessment;
    allRoutes: (RouteSegment & RiskAssessment)[];
  } {
    const evaluatedRoutes = routes.map((route) => ({
      ...route,
      ...this.evaluateRoute(route, safePoints, timeOfDay),
    }));

    // Sort by hybrid score (lower is better)
    evaluatedRoutes.sort((a, b) => a.hybrid_score - b.hybrid_score);

    return {
      bestRoute: evaluatedRoutes[0],
      allRoutes: evaluatedRoutes,
    };
  }

  /**
   * Get district info for a given coordinate (lat/lon)
   */
  getDistrictAtPoint(lat: number, lon: number): DistrictData | null {
    const point = turf.point([lon, lat]);

    for (const district of this.districtsCache) {
      try {
        const polygon = turf.feature(district.geometry as any);
        if (turf.booleanPointInPolygon(point, polygon)) {
          return district;
        }
      } catch (error) {
        continue;
      }
    }

    return null;
  }

  /**
   * Get all districts (for debugging/debugging)
   */
  getDistricts(): DistrictData[] {
    return this.districtsCache;
  }
}

export default RiskEngine;
