"""
Offline bundle API endpoints for SafeHer
Provides endpoints for downloading and checking offline data bundles
"""

from flask import jsonify, request, send_file
import os
import json
from datetime import datetime
from io import BytesIO

# If you're adding this to an existing Flask app, import it:
# from app import app

def register_offline_bundle_routes(app):
    """Register offline bundle routes with Flask app"""

    BUNDLE_DIR = 'offline_bundles'
    CURRENT_VERSION = '20260325_latest'  # Format: YYYYMMDD_version

    @app.route('/api/offline-bundle-metadata', methods=['GET'])
    def get_bundle_metadata():
        """
        GET /api/offline-bundle-metadata?version=<version>
        Returns metadata about available offline bundles
        """
        try:
            current_version = request.args.get('version', '0')

            # In production, would check database for versions
            metadata = {
                'version': CURRENT_VERSION,
                'timestamp': int(datetime.now().timestamp()),
                'size': get_bundle_size(),
                'regions': ['all-india', 'maharashtra', 'karnataka', 'tamil-nadu'],
                'hasUpdate': CURRENT_VERSION != current_version,
            }

            return jsonify(metadata)
        except Exception as e:
            return jsonify({'error': str(e)}), 500

    @app.route('/api/offline-bundles/latest', methods=['GET'])
    def download_latest_bundle():
        """
        GET /api/offline-bundles/latest
        Downloads the latest offline bundle
        """
        try:
            bundle_path = os.path.join(BUNDLE_DIR, 'safeher-offline-bundle.zip')

            if not os.path.exists(bundle_path):
                # If bundle doesn't exist, create a minimal one
                # In production, this should always exist
                return jsonify({'error': 'Bundle not found. Please run offline_data_bundler.py first.'}), 404

            return send_file(
                bundle_path,
                mimetype='application/zip',
                as_attachment=True,
                download_name='safeher-offline-bundle.zip',
            )
        except Exception as e:
            return jsonify({'error': str(e)}), 500

    @app.route('/api/offline-bundles/<version>', methods=['GET'])
    def download_bundle_by_version(version):
        """
        GET /api/offline-bundles/<version>
        Downloads specific bundle version
        """
        try:
            # Validate version format to prevent path traversal
            if not version.isalnum() or len(version) > 50:
                return jsonify({'error': 'Invalid version format'}), 400

            bundle_path = os.path.join(BUNDLE_DIR, f'safeher-offline-{version}.zip')

            if not os.path.exists(bundle_path):
                # Fallback to latest
                bundle_path = os.path.join(BUNDLE_DIR, 'safeher-offline-bundle.zip')

            if not os.path.exists(bundle_path):
                return jsonify({'error': 'Bundle version not found'}), 404

            return send_file(
                bundle_path,
                mimetype='application/zip',
                as_attachment=True,
                download_name=f'safeher-offline-{version}.zip',
            )
        except Exception as e:
            return jsonify({'error': str(e)}), 500

    @app.route('/api/bundle-status', methods=['GET'])
    def get_bundle_status():
        """
        GET /api/bundle-status
        Returns status of offline bundles
        """
        try:
            bundle_path = os.path.join(BUNDLE_DIR, 'safeher-offline-bundle.zip')
            exists = os.path.exists(bundle_path)
            size = get_bundle_size() if exists else 0

            return jsonify({
                'bundleExists': exists,
                'version': CURRENT_VERSION,
                'sizeBytes': size,
                'sizeMB': round(size / (1024 * 1024), 2),
                'lastUpdated': datetime.fromtimestamp(
                    os.path.getmtime(bundle_path) if exists else 0
                ).isoformat(),
            })
        except Exception as e:
            return jsonify({'error': str(e)}), 500

    @app.route('/api/sync-changes', methods=['POST'])
    def sync_changes():
        """
        POST /api/sync-changes
        Receives user changes/feedback from mobile app
        """
        try:
            data = request.get_json()

            if not data:
                return jsonify({'error': 'No data provided'}), 400

            # In production, would store these changes
            # For now, just acknowledge receipt
            print(f'[API] Received sync changes: {data}')

            return jsonify({
                'status': 'success',
                'message': 'Changes synced successfully',
                'timestamp': int(datetime.now().timestamp()),
            })
        except Exception as e:
            return jsonify({'error': str(e)}), 500

    def get_bundle_size():
        """Get size of offline bundle in bytes"""
        try:
            bundle_path = os.path.join(BUNDLE_DIR, 'safeher-offline-bundle.zip')
            if os.path.exists(bundle_path):
                return os.path.getsize(bundle_path)
            return 0
        except Exception as e:
            print(f'Error getting bundle size: {e}')
            return 0


if __name__ == '__main__':
    # Example usage in a Flask app
    from flask import Flask
    from flask_cors import CORS

    app = Flask(__name__)
    CORS(app)

    register_offline_bundle_routes(app)

    print('[API] Offline bundle routes registered')
    print(f'[API] Available endpoints:')
    print(f'  GET  /api/offline-bundle-metadata')
    print(f'  GET  /api/offline-bundles/latest')
    print(f'  GET  /api/offline-bundles/<version>')
    print(f'  GET  /api/bundle-status')
    print(f'  POST /api/sync-changes')
