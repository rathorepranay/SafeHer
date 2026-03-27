/**
 * Shared constants for SafeHer
 */

// API Configuration
export const API_CONFIG = {
  FLASK_BACKEND: process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000',
  OSRM_ENDPOINT: 'http://router.project-osrm.org/route/v1/driving',
  OVERPASS_ENDPOINT: 'https://overpass-api.de/api/interpreter',
};

// Geospatial Constants
export const GEO_CONFIG = {
  INDIA_CENTER_LAT: 20.5937,
  INDIA_CENTER_LON: 78.9629,
  DEFAULT_ZOOM: 5,
  PROXIMITY_THRESHOLD: 0.004, // ~400 meters in degrees
  SAMPLE_STEP_DISTANCE: 50, // Sample every nth coordinate
};

// Risk Configuration
export const RISK_CONFIG = {
  CRIME_RISK_WEIGHT: 0.7, // 70% crime, 30% accident
  ACCIDENT_RISK_WEIGHT: 0.3,
  SAFETY_BONUS_PER_POI: 300,
  MAX_DISTANCE_NORMALIZATION: 100000, // 100km max
  MAX_RISK_NORMALIZATION: 1000,
};

// Time-of-Day Routing Modifiers
export const TIME_OF_DAY_CONFIG = {
  DAY: {
    SAFETY_WEIGHT: 0.6,
    DISTANCE_WEIGHT: 0.4,
  },
  NIGHT: {
    SAFETY_WEIGHT: 0.9,
    DISTANCE_WEIGHT: 0.1,
  },
};

// Distance Constants (approximately for latitude/longitude)
export const DEGREE_TO_METERS = 111000; // 1 degree latitude ~111km
export const PROXIMITY_DISTANCE_METERS = 400; // Safe points within 400m

// POI Types
export const POI_TYPES = {
  POLICE: 'police',
  CCTV: 'cctv',
  LIGHT: 'light',
} as const;

// Risk Level Thresholds (as percentiles)
export const RISK_THRESHOLDS = {
  HIGH: 0.8, // Top 20% = High risk
  MEDIUM: 0.4, // 40-80% = Medium risk
  LOW: 0, // Bottom 40% = Low risk
};

// Map Tiles
export const MAP_TILES = {
  LIGHT: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
  DARK: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
  ATTRIBUTION: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
};
