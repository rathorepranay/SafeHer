"""
Offline Data Bundler for SafeHer Mobile App

Generates SQLite database and compressed GeoJSON bundles for offline functionality.
Converts the 32MB crime_risk_map.geojson into optimized offline packages.
"""

import sqlite3
import json
import gzip
import os
from pathlib import Path
from shapely.geometry import shape
from datetime import datetime


class OfflineDataBundler:
    def __init__(self, geojson_path='crime_risk_map.geojson', output_dir='offline_bundles'):
        self.geojson_path = geojson_path
        self.output_dir = output_dir
        self.bundle_version = datetime.now().strftime('%Y%m%d_%H%M%S')

        # Create output directory if it doesn't exist
        Path(output_dir).mkdir(parents=True, exist_ok=True)

    def generate_bundle(self, region=None):
        """Generate offline bundle with optional region filtering"""

        print(f"[*] Loading GeoJSON from {self.geojson_path}...")

        if not os.path.exists(self.geojson_path):
            print(f"[!] Error: {self.geojson_path} not found!")
            return False

        try:
            with open(self.geojson_path, 'r') as f:
                geojson = json.load(f)
        except Exception as e:
            print(f"[!] Error loading GeoJSON: {e}")
            return False

        print(f"[*] Loaded {len(geojson.get('features', []))} features")

        # Create SQLite database
        db_path = os.path.join(self.output_dir, 'offline_data.db')
        print(f"[*] Creating SQLite database at {db_path}...")

        try:
            conn = sqlite3.connect(db_path)
            self._create_schema(conn)
            self._populate_districts(conn, geojson, region)
            conn.close()
            print(f"[+] SQLite database created successfully")
        except Exception as e:
            print(f"[!] Error creating database: {e}")
            return False

        # Compress GeoJSON
        print(f"[*] Compressing GeoJSON...")
        try:
            self._compress_geojson(geojson, region)
            print(f"[+] GeoJSON compressed successfully")
        except Exception as e:
            print(f"[!] Error compressing GeoJSON: {e}")
            return False

        # Create metadata file
        print(f"[*] Creating metadata...")
        try:
            self._create_metadata()
            print(f"[+] Metadata created successfully")
        except Exception as e:
            print(f"[!] Error creating metadata: {e}")
            return False

        print(f"\n[+] Bundle generation complete!")
        print(f"[+] Output directory: {os.path.abspath(self.output_dir)}")

        return True

    def _create_schema(self, conn):
        """Create database schema for offline data"""
        cursor = conn.cursor()

        # Districts table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS districts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL UNIQUE,
                risk_score REAL,
                crime_risk REAL,
                accident_risk REAL,
                risk_level TEXT,
                risk_color TEXT,
                geometry_json TEXT
            )
        ''')

        # POI table (for caching police stations, CCTV, etc.)
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS poi (
                id TEXT PRIMARY KEY,
                type TEXT,
                lat REAL,
                lon REAL,
                name TEXT,
                region TEXT,
                last_updated TIMESTAMP
            )
        ''')

        # Cached routes table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS cached_routes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                start_lat REAL,
                start_lon REAL,
                end_lat REAL,
                end_lon REAL,
                route_data TEXT,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')

        # Sync metadata table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS sync_metadata (
                key TEXT PRIMARY KEY,
                value TEXT
            )
        ''')

        # Create indexes for faster queries
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_poi_location ON poi(lat, lon)')
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_poi_type ON poi(type)')
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_cached_routes ON cached_routes(start_lat, start_lon, end_lat, end_lon)')

        conn.commit()

    def _populate_districts(self, conn, geojson, region=None):
        """Populate districts table from GeoJSON features"""
        cursor = conn.cursor()

        for feature in geojson.get('features', []):
            try:
                props = feature['properties']

                # Optional region filtering
                if region and props.get('District', '').lower() != region.lower():
                    continue

                # Store geometry as JSON string for later use
                geometry_json = json.dumps(feature['geometry'])

                cursor.execute('''
                    INSERT OR REPLACE INTO districts
                    (name, risk_score, crime_risk, accident_risk, risk_level, risk_color, geometry_json)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                ''', (
                    props.get('District', 'Unknown'),
                    float(props.get('Risk_Score', 0)),
                    float(props.get('Crime_Risk', 0)),
                    float(props.get('Accident_Risk', 0)),
                    props.get('Risk_Level', 'Unknown'),
                    props.get('Risk_Color', '#cccccc'),
                    geometry_json
                ))
            except Exception as e:
                print(f"[!] Error processing feature: {e}")
                continue

        conn.commit()
        print(f"[+] Populated {cursor.rowcount} districts")

    def _compress_geojson(self, geojson, region=None):
        """Compress GeoJSON to gzip format"""
        geojson_path = os.path.join(self.output_dir, 'crime_risk_map.geojson.gz')

        # Optional region filtering
        if region:
            geojson['features'] = [
                f for f in geojson['features']
                if f['properties'].get('District', '').lower() == region.lower()
            ]

        # Compress with gzip
        geojson_str = json.dumps(geojson, separators=(',', ':'))
        with gzip.open(geojson_path, 'wt', encoding='utf-8') as f:
            f.write(geojson_str)

        original_size = len(geojson_str.encode('utf-8')) / (1024 * 1024)
        compressed_size = os.path.getsize(geojson_path) / (1024 * 1024)
        compression_ratio = (1 - compressed_size / original_size) * 100

        print(f"[+] Original: {original_size:.2f} MB")
        print(f"[+] Compressed: {compressed_size:.2f} MB")
        print(f"[+] Compression ratio: {compression_ratio:.1f}%")

    def _create_metadata(self):
        """Create bundle metadata file"""
        metadata = {
            'version': self.bundle_version,
            'timestamp': datetime.now().isoformat(),
            'bundles': {
                'sqlite': 'offline_data.db',
                'geojson': 'crime_risk_map.geojson.gz'
            },
            'tables': ['districts', 'poi', 'cached_routes', 'sync_metadata']
        }

        metadata_path = os.path.join(self.output_dir, 'metadata.json')
        with open(metadata_path, 'w') as f:
            json.dump(metadata, f, indent=2)

    def estimate_bundle_size(self):
        """Estimate total bundle size"""
        total_size = 0
        for file in os.listdir(self.output_dir):
            file_path = os.path.join(self.output_dir, file)
            if os.path.isfile(file_path):
                total_size += os.path.getsize(file_path)

        return total_size / (1024 * 1024)  # Return in MB


def main():
    """Main entry point"""
    print("[*] SafeHer Offline Data Bundler")
    print("[*] " + "="*50)

    bundler = OfflineDataBundler()

    # Generate bundles for all India or specific region
    success = bundler.generate_bundle(region=None)  # None = all regions

    if success:
        total_size = bundler.estimate_bundle_size()
        print(f"\n[*] Total bundle size: {total_size:.2f} MB")
        if total_size < 20:
            print("[+] Bundle size is acceptable for mobile apps!")
        else:
            print("[!] Warning: Bundle size may be large for mobile")


if __name__ == '__main__':
    main()
