import { RiskEngine, FeatureCollection, RouteSegment, TimeOfDay } from '../index';

/**
 * Unit tests for RiskEngine
 * Verifies that risk calculations are consistent and correct
 */
describe('RiskEngine', () => {
  let engine: RiskEngine;
  let mockGeoJSON: FeatureCollection;

  beforeEach(() => {
    engine = new RiskEngine();

    // Create mock GeoJSON with districts
    mockGeoJSON = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {
            District: 'HighRiskDistrict',
            Risk_Score: 0.8,
            Crime_Risk: 500,
            Accident_Risk: 100,
            Risk_Level: 'High',
            Risk_Color: 'red',
          },
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [78.0, 20.0],
                [78.5, 20.0],
                [78.5, 20.5],
                [78.0, 20.5],
                [78.0, 20.0],
              ],
            ],
          },
        },
        {
          type: 'Feature',
          properties: {
            District: 'SafeDistrict',
            Risk_Score: 0.2,
            Crime_Risk: 50,
            Accident_Risk: 10,
            Risk_Level: 'Low',
            Risk_Color: 'green',
          },
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [79.0, 20.0],
                [79.5, 20.0],
                [79.5, 20.5],
                [79.0, 20.5],
                [79.0, 20.0],
              ],
            ],
          },
        },
      ],
    };

    engine.loadDistrictCache(mockGeoJSON);
  });

  describe('initialization', () => {
    test('should load district cache successfully', () => {
      const districts = engine.getDistricts();
      expect(districts).toHaveLength(2);
      expect(districts[0].name).toBe('HighRiskDistrict');
      expect(districts[1].name).toBe('SafeDistrict');
    });

    test('should throw error if not initialized', () => {
      const newEngine = new RiskEngine();
      const route: RouteSegment = {
        coordinates: [[78.2, 20.2]],
        distance: 1000,
        duration: 60,
      };

      expect(() => {
        newEngine.evaluateRoute(route, [], 'day');
      }).toThrow('District cache not loaded');
    });
  });

  describe('route evaluation', () => {
    test('should evaluate route through high-risk district', () => {
      const route: RouteSegment = {
        coordinates: [[78.2, 20.2]],
        distance: 10000,
        duration: 600,
      };

      const result = engine.evaluateRoute(route, [], 'day');

      expect(result.total_risk).toBeGreaterThan(0);
      expect(result.adjusted_risk).toBeGreaterThanOrEqual(0);
      expect(result.districts_crossed).toContain('HighRiskDistrict');
    });

    test('should evaluate route through safe district', () => {
      const route: RouteSegment = {
        coordinates: [[79.2, 20.2]],
        distance: 10000,
        duration: 600,
      };

      const result = engine.evaluateRoute(route, [], 'day');

      expect(result.total_risk).toBeGreaterThan(0);
      expect(result.districts_crossed).toContain('SafeDistrict');
    });

    test('should give safety bonus near POIs', () => {
      const route: RouteSegment = {
        coordinates: [[78.2, 20.2]],
        distance: 10000,
        duration: 600,
      };

      const safePoints = [
        {
          id: '1',
          type: 'police',
          lat: 20.2,
          lon: 78.2,
          name: 'Police Station',
        },
      ];

      const result = engine.evaluateRoute(route, safePoints, 'day');

      expect(result.safety_bonus).toBeGreaterThan(0);
    });

    test('should calculate different scores for day vs night', () => {
      const route: RouteSegment = {
        coordinates: [[78.2, 20.2]],
        distance: 50000,
        duration: 1800,
      };

      const dayResult = engine.evaluateRoute(route, [], 'day');
      const nightResult = engine.evaluateRoute(route, [], 'night');

      // Night mode should prioritize safety more
      expect(nightResult.hybrid_score).toBeLessThanOrEqual(dayResult.hybrid_score);
    });

    test('hybrid score should be between 0 and 1', () => {
      const route: RouteSegment = {
        coordinates: [[78.2, 20.2]],
        distance: 100000,
        duration: 3600,
      };

      const result = engine.evaluateRoute(route, [], 'day');

      expect(result.hybrid_score).toBeGreaterThanOrEqual(0);
      expect(result.hybrid_score).toBeLessThanOrEqual(1);
    });
  });

  describe('point-in-polygon checks', () => {
    test('should identify district for point', () => {
      const district = engine.getDistrictAtPoint(20.2, 78.2);

      expect(district).not.toBeNull();
      expect(district?.name).toBe('HighRiskDistrict');
    });

    test('should return null for point outside all districts', () => {
      const district = engine.getDistrictAtPoint(25.0, 75.0);
      expect(district).toBeNull();
    });
  });

  describe('route ranking', () => {
    test('should rank multiple routes correctly', () => {
      const routes: RouteSegment[] = [
        {
          coordinates: [[78.2, 20.2]],
          distance: 50000,
          duration: 1800,
        },
        {
          coordinates: [[79.2, 20.2]],
          distance: 60000,
          duration: 2000,
        },
      ];

      const result = engine.findBestRoute(routes, [], 'day');

      expect(result.allRoutes).toHaveLength(2);
      expect(result.bestRoute).toBeDefined();
      // Best route should be first in sorted array
      expect(result.bestRoute.hybrid_score).toBeLessThanOrEqual(
        result.allRoutes[1].hybrid_score
      );
    });
  });

  describe('edge cases', () => {
    test('should handle empty route coordinates', () => {
      const route: RouteSegment = {
        coordinates: [],
        distance: 0,
        duration: 0,
      };

      expect(() => {
        engine.evaluateRoute(route, [], 'day');
      }).not.toThrow();
    });

    test('should handle multiple district crossings', () => {
      const route: RouteSegment = {
        coordinates: [
          [78.2, 20.2],
          [78.7, 20.2],
          [79.2, 20.2],
        ],
        distance: 30000,
        duration: 1800,
      };

      const result = engine.evaluateRoute(route, [], 'day');

      expect(result.districts_crossed.length).toBeGreaterThanOrEqual(1);
    });

    test('should handle negative coordinates', () => {
      const route: RouteSegment = {
        coordinates: [[-78.2, -20.2]],
        distance: 10000,
        duration: 600,
      };

      expect(() => {
        engine.evaluateRoute(route, [], 'day');
      }).not.toThrow();
    });
  });

  describe('consistency across time modes', () => {
    test('should consistently rank same route for same time of day', () => {
      const route: RouteSegment = {
        coordinates: [[78.2, 20.2]],
        distance: 30000,
        duration: 1800,
      };

      const result1 = engine.evaluateRoute(route, [], 'day');
      const result2 = engine.evaluateRoute(route, [], 'day');

      expect(result1.hybrid_score).toBe(result2.hybrid_score);
      expect(result1.total_risk).toBe(result2.total_risk);
      expect(result1.adjusted_risk).toBe(result2.adjusted_risk);
    });

    test('night mode should always be safer or equal to day mode', () => {
      const route: RouteSegment = {
        coordinates: [[78.2, 20.2]],
        distance: 50000,
        duration: 1800,
      };

      const dayResult = engine.evaluateRoute(route, [], 'day');
      const nightResult = engine.evaluateRoute(route, [], 'night');

      // Both should have same risk values (day/night doesn't change risk, only weighting)
      expect(dayResult.total_risk).toBe(nightResult.total_risk);
      expect(dayResult.safety_bonus).toBe(nightResult.safety_bonus);

      // But night scoring should prioritize safety (lower is better)
      expect(nightResult.hybrid_score).toBeLessThanOrEqual(dayResult.hybrid_score);
    });
  });

  describe('safety POI calculations', () => {
    test('should not give bonus for distant POIs', () => {
      const route: RouteSegment = {
        coordinates: [[78.2, 20.2]],
        distance: 10000,
        duration: 600,
      };

      const distantPOI = [
        {
          id: '1',
          type: 'police' as const,
          lat: 21.0, // Far away
          lon: 79.0,
          name: 'Distant Police',
        },
      ];

      const result = engine.evaluateRoute(route, distantPOI, 'day');
      expect(result.safety_bonus).toBe(0);
    });

    test('should accumulate bonuses for multiple POIs', () => {
      const route: RouteSegment = {
        coordinates: [
          [78.2, 20.2],
          [78.21, 20.21],
        ],
        distance: 2000,
        duration: 120,
      };

      const multiPOI = [
        {
          id: '1',
          type: 'police' as const,
          lat: 20.2,
          lon: 78.2,
          name: 'Police 1',
        },
        {
          id: '2',
          type: 'cctv' as const,
          lat: 20.21,
          lon: 78.21,
          name: 'CCTV 1',
        },
      ];

      const result = engine.evaluateRoute(route, multiPOI, 'day');
      expect(result.safety_bonus).toBeGreaterThan(0);
    });
  });
});
