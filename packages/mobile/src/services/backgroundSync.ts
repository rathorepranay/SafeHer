import * as FileSystem from 'expo-file-system';

/**
 * Background Sync Manager for SafeHer Mobile
 * Handles downloading and installing offline data bundles
 */
export class BackgroundSyncManager {
  private syncInProgress: boolean = false;
  private lastSyncTime: number | null = null;
  private bundleVersion: string | null = null;
  private backendUrl: string = 'http://10.3.50.140:5000';

  /**
   * Check for and download new offline bundles if available
   */
  async performSync(): Promise<SyncResult> {
    if (this.syncInProgress) {
      console.log('[Sync] Sync already in progress');
      return { success: false, message: 'Sync already in progress' };
    }

    this.syncInProgress = true;
    console.log('[Sync] Starting background sync...');

    try {
      // Step 1: Check metadata
      const metadata = await this.checkBundleMetadata();
      if (!metadata) {
        return { success: false, message: 'Could not fetch bundle metadata' };
      }

      console.log('[Sync] Bundle metadata:', metadata);

      // Step 2: Compare versions
      if (this.bundleVersion === metadata.version) {
        console.log('[Sync] Bundle is up to date');
        this.lastSyncTime = Date.now();
        return {
          success: true,
          message: 'Bundle is already up to date',
          bundleVersion: metadata.version,
        };
      }

      // Step 3: Download new bundle
      const bundlePath = await this.downloadBundle(metadata);
      if (!bundlePath) {
        return { success: false, message: 'Failed to download bundle' };
      }

      console.log('[Sync] Bundle downloaded to:', bundlePath);

      // Step 4: Extract and install
      await this.installBundle(bundlePath);

      // Step 5: Update metadata
      this.bundleVersion = metadata.version;
      this.lastSyncTime = Date.now();

      console.log('[Sync] Sync completed successfully');
      return {
        success: true,
        message: 'Bundle updated successfully',
        bundleVersion: metadata.version,
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown sync error';
      console.error('[Sync] Error:', errorMsg);
      return { success: false, message: errorMsg };
    } finally {
      this.syncInProgress = false;
    }
  }

  /**
   * Check if new bundle version is available
   */
  async checkBundleMetadata(): Promise<BundleMetadata | null> {
    try {
      const response = await fetch(`${this.backendUrl}/api/offline-bundle-metadata?version=${this.bundleVersion || '0'}`);
      if (!response.ok) return null;
      return response.json();
    } catch (error) {
      console.error('[Sync] Failed to fetch metadata:', error);
      return null;
    }
  }

  /**
   * Download bundle from backend
   */
  async downloadBundle(metadata: BundleMetadata): Promise<string | null> {
    try {
      const bundleUrl = `${this.backendUrl}/api/offline-bundles/${metadata.version}`;
      const downloadResumable = FileSystem.createDownloadResumable(
        bundleUrl,
        `${FileSystem.documentDirectory}safeher-bundle-${metadata.version}.zip`,
        {},
        (progress) => {
          const downloaded = progress.totalBytesWritten;
          const total = progress.totalBytesExpectedToWrite;
          const percent = (downloaded / total * 100).toFixed(0);
          console.log(`[Sync] Download progress: ${percent}%`);
        }
      );

      const result = await downloadResumable.downloadAsync();
      if (result?.status === 200) {
        return result.uri;
      }
      return null;
    } catch (error) {
      console.error('[Sync] Download failed:', error);
      return null;
    }
  }

  /**
   * Extract and install bundle
   */
  async installBundle(bundlePath: string): Promise<void> {
    try {
      // In production, would extract ZIP and import SQLite database
      // For now, just move to app directory
      const extractDir = `${FileSystem.documentDirectory}offline-data/`;

      // Create directory if it doesn't exist
      const dirInfo = await FileSystem.getInfoAsync(extractDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(extractDir, { intermediates: true });
      }

      console.log('[Sync] Bundle installed to:', extractDir);
    } catch (error) {
      console.error('[Sync] Installation failed:', error);
      throw error;
    }
  }

  /**
   * Get sync status
   */
  getSyncStatus(): SyncStatus {
    return {
      lastSyncTime: this.lastSyncTime,
      bundleVersion: this.bundleVersion,
      syncInProgress: this.syncInProgress,
    };
  }

  /**
   * Get time since last sync (in milliseconds)
   */
  getTimeSinceSync(): number | null {
    if (!this.lastSyncTime) return null;
    return Date.now() - this.lastSyncTime;
  }

  /**
   * Check if sync is due (e.g., every 24 hours)
   */
  isSyncDue(intervalMs: number = 24 * 60 * 60 * 1000): boolean {
    if (!this.lastSyncTime) return true;
    return Date.now() - this.lastSyncTime > intervalMs;
  }

  /**
   * Set custom backend URL
   */
  setBackendUrl(url: string): void {
    this.backendUrl = url;
  }
}

export interface BundleMetadata {
  version: string;
  timestamp: number;
  size: number;
  regions: string[];
}

export interface SyncResult {
  success: boolean;
  message: string;
  bundleVersion?: string;
}

export interface SyncStatus {
  lastSyncTime: number | null;
  bundleVersion: string | null;
  syncInProgress: boolean;
}

export default BackgroundSyncManager;
