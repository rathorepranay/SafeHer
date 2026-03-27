/**
 * Network Detection Service
 * Checks if device is online and has internet connectivity
 */
export class NetworkService {
  private isOnline: boolean = true;
  private listeners: ((isOnline: boolean) => void)[] = [];

  /**
   * Initialize network listener
   */
  async initialize(): Promise<void> {
    try {
      // TODO: Integrate @react-native-community/netinfo
      // For now, assume online
      this.isOnline = true;
      console.log('[Network] Service initialized');
    } catch (error) {
      console.error('[Network] Failed to initialize:', error);
    }
  }

  /**
   * Get current online status
   */
  getIsOnline(): boolean {
    return this.isOnline;
  }

  /**
   * Subscribe to network status changes
   */
  subscribe(listener: (isOnline: boolean) => void): () => void {
    this.listeners.push(listener);

    // Return unsubscribe function
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  /**
   * Emit status change to listeners
   */
  private notifyListeners(): void {
    this.listeners.forEach((listener) => listener(this.isOnline));
  }

  /**
   * Check internet connectivity by making a test request
   */
  async checkConnectivity(): Promise<boolean> {
    try {
      const response = await fetch('https://cloudflare.com', {
        method: 'HEAD',
        mode: 'no-cors',
      });
      return true;
    } catch (error) {
      return false;
    }
  }
}

export default NetworkService;
