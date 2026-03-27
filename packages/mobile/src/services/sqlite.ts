import * as SQLite from 'expo-sqlite';
import * as FileSystem from 'expo-file-system';
import { unzip } from 'react-native-zip-archive';
import { Platform } from 'react-native';

/**
 * SQLiteManager for SafeHer Mobile
 * Handles offline database initialization, queries, and management
 */
export class SQLiteManager {
  private db: SQLite.SQLiteDatabase | null = null;
  private dbName = 'safeher_offline.db';
  private initialized = false;

  /**
   * Initialize the database
   * Checks if offline bundle exists, downloads if needed, extracts and opens DB
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      console.log('[SQLite] Already initialized');
      return;
    }

    // Skip SQLite on web - not supported
    if (Platform.OS === 'web') {
      console.log('[SQLite] Skipping SQLite initialization on web');
      this.initialized = true;
      return;
    }

    try {
      // Check if database already exists
      const dbPath = `${FileSystem.documentDirectory}${this.dbName}`;
      const dbExists = await FileSystem.getInfoAsync(dbPath);

      if (!dbExists.exists) {
        console.log('[SQLite] Database not found, checking for bundle...');
        await this.downloadAndExtractBundle();
      }

      // Open database
      this.db = await SQLite.openDatabaseAsync(this.dbName);
      await this.createSchema();

      this.initialized = true;
      console.log('[SQLite] Database initialized successfully');
    } catch (error) {
      console.error('[SQLite] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Download and extract offline bundle
   */
  private async downloadAndExtractBundle(): Promise<void> {
    try {
      const bundleUrl = `${process.env.REACT_APP_BACKEND_URL || 'http://10.3.50.140:5000'}/api/offline-bundles/latest`;
      const zipPath = `${FileSystem.documentDirectory}safeher-bundle.zip`;
      const extractDir = FileSystem.documentDirectory;

      console.log('[SQLite] Downloading bundle from:', bundleUrl);

      // Download zip file
      const downloadResult = await FileSystem.downloadAsync(bundleUrl, zipPath);

      if (downloadResult.status === 200) {
        console.log('[SQLite] Bundle downloaded, extracting...');

        // Extract zip
        await unzip(zipPath, extractDir);

        // Clean up zip
        await FileSystem.deleteAsync(zipPath, { idempotent: true });

        console.log('[SQLite] Bundle extracted successfully');
      }
    } catch (error) {
      console.warn('[SQLite] Failed to download bundle (will use empty DB):', error);
      // Gracefully continue with empty database
    }
  }

  /**
   * Create database schema if it doesn't exist
   */
  private async createSchema(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS districts (
          id INTEGER PRIMARY KEY,
          name TEXT NOT NULL UNIQUE,
          risk_score REAL,
          crime_risk REAL,
          accident_risk REAL,
          risk_level TEXT,
          risk_color TEXT,
          geometry_json TEXT
        );

        CREATE TABLE IF NOT EXISTS poi (
          id TEXT PRIMARY KEY,
          type TEXT,
          lat REAL,
          lon REAL,
          name TEXT,
          region TEXT,
          last_updated TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS cached_routes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          start_lat REAL,
          start_lon REAL,
          end_lat REAL,
          end_lon REAL,
          route_data TEXT,
          timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS sync_metadata (
          key TEXT PRIMARY KEY,
          value TEXT
        );

        CREATE INDEX IF NOT EXISTS idx_poi_location ON poi(lat, lon);
        CREATE INDEX IF NOT EXISTS idx_poi_type ON poi(type);
        CREATE INDEX IF NOT EXISTS idx_districts_name ON districts(name);
      `);

      console.log('[SQLite] Schema created/verified');
    } catch (error) {
      console.error('[SQLite] Schema creation failed:', error);
      throw error;
    }
  }

  /**
   * Get all districts from database
   */
  async getDistricts(): Promise<District[]> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      const result = await this.db.getAllAsync<District>(
        'SELECT * FROM districts'
      );
      return result || [];
    } catch (error) {
      console.error('[SQLite] Failed to get districts:', error);
      return [];
    }
  }

  /**
   * Get district by name
   */
  async getDistrictByName(name: string): Promise<District | null> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      const result = await this.db.getFirstAsync<District>(
        'SELECT * FROM districts WHERE name = ?',
        [name]
      );
      return result || null;
    } catch (error) {
      console.error('[SQLite] Failed to get district:', error);
      return null;
    }
  }

  /**
   * Insert or update district
   */
  async upsertDistrict(district: Partial<District>): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      await this.db.runAsync(
        `INSERT OR REPLACE INTO districts
         (name, risk_score, crime_risk, accident_risk, risk_level, risk_color, geometry_json)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          district.name,
          district.risk_score,
          district.crime_risk,
          district.accident_risk,
          district.risk_level,
          district.risk_color,
          district.geometry_json,
        ]
      );
    } catch (error) {
      console.error('[SQLite] Failed to upsert district:', error);
      throw error;
    }
  }

  /**
   * Get POI by type and location bounds
   */
  async getPOIByType(
    type: string,
    minLat: number,
    maxLat: number,
    minLon: number,
    maxLon: number
  ): Promise<POI[]> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      const result = await this.db.getAllAsync<POI>(
        `SELECT * FROM poi
         WHERE type = ? AND lat BETWEEN ? AND ? AND lon BETWEEN ? AND ?`,
        [type, minLat, maxLat, minLon, maxLon]
      );
      return result || [];
    } catch (error) {
      console.error('[SQLite] Failed to get POI:', error);
      return [];
    }
  }

  /**
   * Get all POI near a location
   */
  async getPOINearLocation(
    lat: number,
    lon: number,
    radiusKm: number = 5
  ): Promise<POI[]> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      // Rough approximation: 1 degree ≈ 111 km
      const radiusDegrees = radiusKm / 111;

      const result = await this.db.getAllAsync<POI>(
        `SELECT * FROM poi
         WHERE lat BETWEEN ? AND ? AND lon BETWEEN ? AND ?`,
        [
          lat - radiusDegrees,
          lat + radiusDegrees,
          lon - radiusDegrees,
          lon + radiusDegrees,
        ]
      );
      return result || [];
    } catch (error) {
      console.error('[SQLite] Failed to get nearby POI:', error);
      return [];
    }
  }

  /**
   * Insert POI
   */
  async insertPOI(poi: POI): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      await this.db.runAsync(
        `INSERT OR REPLACE INTO poi (id, type, lat, lon, name, region, last_updated)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          poi.id,
          poi.type,
          poi.lat,
          poi.lon,
          poi.name,
          poi.region,
          new Date().toISOString(),
        ]
      );
    } catch (error) {
      console.error('[SQLite] Failed to insert POI:', error);
      throw error;
    }
  }

  /**
   * Get cached route
   */
  async getCachedRoute(
    startLat: number,
    startLon: number,
    endLat: number,
    endLon: number
  ): Promise<string | null> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      const result = await this.db.getFirstAsync<{ route_data: string }>(
        `SELECT route_data FROM cached_routes
         WHERE start_lat = ? AND start_lon = ? AND end_lat = ? AND end_lon = ?`,
        [startLat, startLon, endLat, endLon]
      );
      return result?.route_data || null;
    } catch (error) {
      console.error('[SQLite] Failed to get cached route:', error);
      return null;
    }
  }

  /**
   * Cache a route
   */
  async cacheRoute(
    startLat: number,
    startLon: number,
    endLat: number,
    endLon: number,
    routeData: string
  ): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      await this.db.runAsync(
        `INSERT INTO cached_routes
         (start_lat, start_lon, end_lat, end_lon, route_data)
         VALUES (?, ?, ?, ?, ?)`,
        [startLat, startLon, endLat, endLon, routeData]
      );
    } catch (error) {
      console.error('[SQLite] Failed to cache route:', error);
      throw error;
    }
  }

  /**
   * Get sync metadata
   */
  async getMetadata(key: string): Promise<string | null> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      const result = await this.db.getFirstAsync<{ value: string }>(
        'SELECT value FROM sync_metadata WHERE key = ?',
        [key]
      );
      return result?.value || null;
    } catch (error) {
      console.error('[SQLite] Failed to get metadata:', error);
      return null;
    }
  }

  /**
   * Set sync metadata
   */
  async setMetadata(key: string, value: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      await this.db.runAsync(
        'INSERT OR REPLACE INTO sync_metadata (key, value) VALUES (?, ?)',
        [key, value]
      );
    } catch (error) {
      console.error('[SQLite] Failed to set metadata:', error);
      throw error;
    }
  }

  /**
   * Clear all cached routes
   */
  async clearCachedRoutes(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      await this.db.runAsync('DELETE FROM cached_routes');
      console.log('[SQLite] Cached routes cleared');
    } catch (error) {
      console.error('[SQLite] Failed to clear cache:', error);
      throw error;
    }
  }

  /**
   * Get database statistics
   */
  async getStats(): Promise<DatabaseStats> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      const districtsCount = await this.db.getFirstAsync<{ count: number }>(
        'SELECT COUNT(*) as count FROM districts'
      );
      const poiCount = await this.db.getFirstAsync<{ count: number }>(
        'SELECT COUNT(*) as count FROM poi'
      );
      const cachedRoutesCount = await this.db.getFirstAsync<{ count: number }>(
        'SELECT COUNT(*) as count FROM cached_routes'
      );

      return {
        districtsCount: districtsCount?.count || 0,
        poiCount: poiCount?.count || 0,
        cachedRoutesCount: cachedRoutesCount?.count || 0,
      };
    } catch (error) {
      console.error('[SQLite] Failed to get stats:', error);
      return { districtsCount: 0, poiCount: 0, cachedRoutesCount: 0 };
    }
  }

  /**
   * Close database connection
   */
  async close(): Promise<void> {
    if (this.db) {
      await this.db.closeAsync();
      this.db = null;
      this.initialized = false;
      console.log('[SQLite] Database closed');
    }
  }
}

export interface District {
  id: number;
  name: string;
  risk_score: number;
  crime_risk: number;
  accident_risk: number;
  risk_level: string;
  risk_color: string;
  geometry_json: string;
}

export interface POI {
  id: string;
  type: string;
  lat: number;
  lon: number;
  name?: string;
  region?: string;
}

export interface DatabaseStats {
  districtsCount: number;
  poiCount: number;
  cachedRoutesCount: number;
}

export default SQLiteManager;
