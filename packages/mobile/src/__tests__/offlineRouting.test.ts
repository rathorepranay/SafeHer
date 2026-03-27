import { OfflineRoutingEngine, RouteResult } from '../services/routingEngine';
import { GeoPoint } from '@safeher/shared';

/**
 * Integration tests for OfflineRoutingEngine
 * Tests the complete offline-first routing flow
 */
describe('OfflineRoutingEngine Integration', () => {
  let engine: OfflineRoutingEngine;
  const mockGeoJSON = {
    type: 'FeatureCollection' as const,
    features: [
      {
        type: 'Feature' as const,
        properties: {
          District: 'TestDistrict',
          Risk_Score: 0.5,
        },
        geometry: {
          type: 'Polygon' as const,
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
    ],
  };

  beforeEach(async () => {
    engine = new OfflineRoutingEngine();
    await engine.initialize(mockGeoJSON);
  });

  describe('offline-first routing', () => {
    test('should find route offline without network', async () => {
      const start: GeoPoint = { lat: 20.1, lng: 78.1 };
      const end: GeoPoint = { lat: 20.3, lng: 78.3 };

      const result = await engine.findSafestRoute(start, end, 'day', false);

      expect(result).toBeDefined();
      expect(result.route).toBeDefined();
      expect(result.route.geometry.coordinates).toHaveLength(2);
      expect(result.adjusted_risk).toBeGreaterThanOrEqual(0);
    });

    test('should cache routes for quick retrieval', async () => {
      const start: GeoPoint = { lat: 20.1, lng: 78.1 };
      const end: GeoPoint = { lat: 20.3, lng: 78.3 };

      // First call
      const result1 = await engine.findSafestRoute(start, end, 'day', false);

      // Second call should be instant
      const result2 = await engine.findSafestRoute(start, end, 'day', false);

      // Should return same result from cache
      expect(result2).toBeDefined();
    });

    test('should work with day and night modes', async () => {
      const start: GeoPoint = { lat: 20.1, lng: 78.1 };
      const end: GeoPoint = { lat: 20.3, lng: 78.3 };

      const dayResult = await engine.findSafestRoute(start, end, 'day', false);
      const nightResult = await engine.findSafestRoute(
        start,
        end,
        'night',
        false
      );

      expect(dayResult).toBeDefined();
      expect(nightResult).toBeDefined();
      // Both should have valid routes
      expect(dayResult.route.coordinates.length).toBeGreaterThan(0);
      expect(nightResult.route.coordinates.length).toBeGreaterThan(0);
    });
  });

  describe('cache management', () => {
    test('should track cache size', async () => {
      const start: GeoPoint = { lat: 20.1, lng: 78.1 };
      const end: GeoPoint = { lat: 20.3, lng: 78.3 };

      await engine.findSafestRoute(start, end, 'day', false);
      const stats = engine.getCacheStats();

      expect(stats.size).toBeGreaterThan(0);
      expect(stats.entries.length).toBeGreaterThan(0);
    });

    test('should clear cache', async () => {
      const start: GeoPoint = { lat: 20.1, lng: 78.1 };
      const end: GeoPoint = { lat: 20.3, lng: 78.3 };

      await engine.findSafestRoute(start, end, 'day', false);
      const statsBefore = engine.getCacheStats();
      expect(statsBefore.size).toBeGreaterThan(0);

      engine.clearCache();
      const statsAfter = engine.getCacheStats();
      expect(statsAfter.size).toBe(0);
    });
  });

  describe('route evaluation', () => {
    test('should evaluate multiple routes and rank them', () => {
      const routes = [
        {
          coordinates: [
            [78.1, 20.1],
            [78.2, 20.2],
          ],
          distance: 15000,
          duration: 900,
        },
        {
          coordinates: [
            [78.1, 20.1],
            [78.15, 20.15],
            [78.2, 20.2],
          ],
          distance: 20000,
          duration: 1200,
        },
      ];

      const result = engine.evaluateRoutes(routes, [], 'day');

      expect(result.best).toBeDefined();
      expect(result.all).toHaveLength(2);
      // Best route should have lowest hybrid score
      expect(result.best.hybrid_score).toBeLessThanOrEqual(
        result.all[1].hybrid_score
      );
    });
  });

  describe('distance calculations', () => {
    test('should calculate reasonable distances', async () => {
      const start: GeoPoint = { lat: 20.0, lng: 78.0 };
      const end: GeoPoint = { lat: 20.1, lng: 78.1 };

      const result = await engine.findSafestRoute(start, end, 'day', false);

      // Should have non-zero distance
      expect(result.route.distance).toBeGreaterThan(0);
      // Should have reasonable duration
      expect(result.route.duration).toBeGreaterThan(0);
    });

    test('should calculate different distances for different endpoints', async () => {
      const start: GeoPoint = { lat: 20.0, lng: 78.0 };
      const end1: GeoPoint = { lat: 20.1, lng: 78.1 };
      const end2: GeoPoint = { lat: 21.0, lng: 79.0 };

      const result1 = await engine.findSafestRoute(start, end1, 'day', false);
      const result2 = await engine.findSafestRoute(start, end2, 'day', false);

      expect(result2.route.distance).toBeGreaterThan(result1.route.distance);
    });
  });

  describe('cache key generation', () => {
    test('should generate unique cache keys for different routes', async () => {
      const start1: GeoPoint = { lat: 20.0, lng: 78.0 };
      const end1: GeoPoint = { lat: 20.1, lng: 78.1 };

      const start2: GeoPoint = { lat: 20.2, lng: 78.2 };
      const end2: GeoPoint = { lat: 20.3, lng: 78.3 };

      await engine.findSafestRoute(start1, end1, 'day', false);
      await engine.findSafestRoute(start2, end2, 'day', false);

      const stats = engine.getCacheStats();
      expect(stats.size).toBe(2);
      expect(stats.entries).toHaveLength(2);
    });

    test('should generate same cache key for identical routes', async () => {
      const start: GeoPoint = { lat: 20.0, lng: 78.0 };
      const end: GeoPoint = { lat: 20.1, lng: 78.1 };

      await engine.findSafestRoute(start, end, 'day', false);
      await engine.findSafestRoute(start, end, 'day', false);

      const stats = engine.getCacheStats();
      expect(stats.size).toBe(1);
    });
  });

  describe('error handling', () => {
    test('should handle invalid coordinates gracefully', async () => {
      const start: GeoPoint = { lat: -90, lng: -180 };
      const end: GeoPoint = { lat: 90, lng: 180 };

      const result = await engine.findSafestRoute(start, end, 'day', false);
      expect(result).toBeDefined();
      expect(result.route).toBeDefined();
    });

    test('should handle same start and end point', async () => {
      const point: GeoPoint = { lat: 20.1, lng: 78.1 };

      const result = await engine.findSafestRoute(point, point, 'day', false);
      expect(result).toBeDefined();
      expect(result.route.distance).toBe(0);
    });
  });

  describe('risk assessment consistency', () => {
    test('should have consistent risk scores for same route', async () => {
      const start: GeoPoint = { lat: 20.1, lng: 78.1 };
      const end: GeoPoint = { lat: 20.3, lng: 78.3 };

      const result1 = await engine.findSafestRoute(start, end, 'day', false);
      const result2 = await engine.findSafestRoute(start, end, 'day', false);

      expect(result1.adjusted_risk).toBe(result2.adjusted_risk);
      expect(result1.hybrid_score).toBe(result2.hybrid_score);
    });

    test('should indicate districts crossed', async () => {
      const start: GeoPoint = { lat: 20.1, lng: 78.1 };
      const end: GeoPoint = { lat: 20.3, lng: 78.3 };

      const result = await engine.findSafestRoute(start, end, 'day', false);

      expect(result.districts_crossed).toBeDefined();
      expect(Array.isArray(result.districts_crossed)).toBe(true);
    });
  });
});
