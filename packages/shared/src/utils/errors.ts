/**
 * SafeHer Error Handling System
 * Centralized error parsing and user-friendly messages
 */

export type ErrorSeverity = 'info' | 'warning' | 'error' | 'critical';

export interface SafeHerError {
  code: string;
  severity: ErrorSeverity;
  message: string;
  userMessage: string;
  action?: string;
  retryable: boolean;
  details?: string;
}

export const ErrorCodes = {
  // Network errors
  NETWORK_OFFLINE: 'NETWORK_OFFLINE',
  NETWORK_TIMEOUT: 'NETWORK_TIMEOUT',
  NETWORK_FAILED: 'NETWORK_FAILED',
  API_ERROR: 'API_ERROR',

  // Location errors
  LOCATION_PERMISSION_DENIED: 'LOCATION_PERMISSION_DENIED',
  LOCATION_UNAVAILABLE: 'LOCATION_UNAVAILABLE',
  LOCATION_TIMEOUT: 'LOCATION_TIMEOUT',

  // Routing errors
  ROUTE_NOT_FOUND: 'ROUTE_NOT_FOUND',
  INVALID_COORDINATES: 'INVALID_COORDINATES',
  SAME_START_END: 'SAME_START_END',
  UNREACHABLE: 'UNREACHABLE',

  // Database errors
  DATABASE_ERROR: 'DATABASE_ERROR',
  DATABASE_INIT_FAILED: 'DATABASE_INIT_FAILED',
  SYNC_FAILED: 'SYNC_FAILED',

  // Validation errors
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',

  // Unknown
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
} as const;

// Error message mapping
export const errorMessages: Record<string, SafeHerError> = {
  [ErrorCodes.NETWORK_OFFLINE]: {
    code: ErrorCodes.NETWORK_OFFLINE,
    severity: 'warning',
    message: 'No internet connection',
    userMessage: '📡 You are offline. Using cached safety data.',
    action: 'Try connecting to the internet',
    retryable: false,
  },
  [ErrorCodes.NETWORK_TIMEOUT]: {
    code: ErrorCodes.NETWORK_TIMEOUT,
    severity: 'warning',
    message: 'Network request timed out',
    userMessage: '⏱️ Request took too long. Please try again.',
    action: 'Retry',
    retryable: true,
  },
  [ErrorCodes.NETWORK_FAILED]: {
    code: ErrorCodes.NETWORK_FAILED,
    severity: 'error',
    message: 'Network request failed',
    userMessage: '❌ Could not connect to server. Check your connection.',
    action: 'Retry',
    retryable: true,
  },
  [ErrorCodes.LOCATION_PERMISSION_DENIED]: {
    code: ErrorCodes.LOCATION_PERMISSION_DENIED,
    severity: 'warning',
    message: 'Location permission denied',
    userMessage: '📍 Please enable location permissions in settings to find your position.',
    action: 'Open Settings',
    retryable: false,
  },
  [ErrorCodes.LOCATION_UNAVAILABLE]: {
    code: ErrorCodes.LOCATION_UNAVAILABLE,
    severity: 'warning',
    message: 'Location unavailable',
    userMessage: '📍 Could not determine your location. Try again or enter it manually.',
    action: 'Retry',
    retryable: true,
  },
  [ErrorCodes.ROUTE_NOT_FOUND]: {
    code: ErrorCodes.ROUTE_NOT_FOUND,
    severity: 'warning',
    message: 'No route found',
    userMessage: '🗺️ Could not find a route between these locations. Try different points.',
    action: 'Change destination',
    retryable: false,
  },
  [ErrorCodes.INVALID_COORDINATES]: {
    code: ErrorCodes.INVALID_COORDINATES,
    severity: 'error',
    message: 'Invalid coordinates',
    userMessage: '❌ Invalid location coordinates. Please try again.',
    action: 'Retry',
    retryable: true,
  },
  [ErrorCodes.SAME_START_END]: {
    code: ErrorCodes.SAME_START_END,
    severity: 'info',
    message: 'Start and end points are the same',
    userMessage: '📍 Start and destination are the same. Please choose different locations.',
    action: 'Change destination',
    retryable: false,
  },
  [ErrorCodes.DATABASE_INIT_FAILED]: {
    code: ErrorCodes.DATABASE_INIT_FAILED,
    severity: 'error',
    message: 'Failed to initialize offline database',
    userMessage: '💾 Could not load offline data. Please reconnect and sync.',
    action: 'Retry Sync',
    retryable: true,
  },
  [ErrorCodes.SYNC_FAILED]: {
    code: ErrorCodes.SYNC_FAILED,
    severity: 'warning',
    message: 'Data sync failed',
    userMessage: '🔄 Could not sync latest safety data. Using cached version.',
    action: 'Retry Sync',
    retryable: true,
  },
  [ErrorCodes.UNKNOWN_ERROR]: {
    code: ErrorCodes.UNKNOWN_ERROR,
    severity: 'error',
    message: 'Something went wrong',
    userMessage: '❌ An unexpected error occurred. Please try again.',
    action: 'Retry',
    retryable: true,
  },
};

/**
 * Parse error into SafeHerError with user-friendly message
 */
export function parseError(error: unknown, code?: string): SafeHerError {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const e = error as any;
    return errorMessages[e.code] || errorMessages[ErrorCodes.UNKNOWN_ERROR];
  }

  if (code && errorMessages[code]) {
    return errorMessages[code];
  }

  if (error instanceof Error) {
    const message = error.message.toLowerCase();

    if (message.includes('offline') || message.includes('network')) {
      return errorMessages[ErrorCodes.NETWORK_FAILED];
    }
    if (message.includes('location')) {
      return errorMessages[ErrorCodes.LOCATION_UNAVAILABLE];
    }
    if (message.includes('route')) {
      return errorMessages[ErrorCodes.ROUTE_NOT_FOUND];
    }
  }

  return errorMessages[ErrorCodes.UNKNOWN_ERROR];
}
