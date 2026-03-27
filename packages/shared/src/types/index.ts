/**
 * Shared TypeScript types for SafeHer
 */

export interface GeoPoint {
  lat: number;
  lng: number;
  accuracy?: number;
}

export type RouteCoordinate = [number, number]; // [longitude, latitude]

export interface RouteSegment {
  coordinates: RouteCoordinate[];
  distance: number;
  duration: number;
}

export interface RiskAssessment {
  total_risk: number;
  safety_bonus: number;
  adjusted_risk: number;
  districts_crossed: string[];
  hybrid_score: number;
}

export interface RouteResult extends RiskAssessment {
  route: {
    geometry: {
      type: 'LineString';
      coordinates: RouteCoordinate[];
    };
    distance: number;
    duration: number;
  };
  start_lat?: number;
  start_lon?: number;
  end_lat?: number;
  end_lon?: number;
}

export interface SafetyPOI {
  id: string;
  type: 'police' | 'cctv' | 'light';
  lat: number;
  lon: number;
  name?: string;
}

export interface DistrictData {
  name: string;
  riskScore: number;
  crimeRisk?: number;
  accidentRisk?: number;
  geometry: any; // Shapely geometry object or GeoJSON-like object
}

export interface OfflineData {
  districts: DistrictData[];
  poi_cache: SafetyPOI[];
  last_sync: number;
  version: string;
}

export interface GeoJSONFeature {
  type: 'Feature';
  properties: Record<string, any>;
  geometry: {
    type: string;
    coordinates?: any[];
  };
}

export interface FeatureCollection {
  type: 'FeatureCollection';
  features: GeoJSONFeature[];
}

export interface BundleMetadata {
  version: string;
  timestamp: number;
  size: number;
  regions: string[];
}

export type TimeOfDay = 'day' | 'night';

// ============================================
// Authentication Types
// ============================================

export interface UserProfile {
  id: number;
  phone: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface LoginRequest {
  phone: string;
  password: string;
}

export interface RegisterRequest {
  phone: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}

export interface TokenPayload {
  user_id: number;
  iat: number;
  exp: number;
}

export interface AuthState {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

// ============================================
// SOS (Emergency) Types
// ============================================

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relationship?: string;
  isPrimary?: boolean;
}

export interface SOSAlert {
  id: string;
  userId: number;
  timestamp: number;
  location: GeoPoint;
  status: 'active' | 'resolved' | 'cancelled';
  emergencyContacts: EmergencyContact[];
  message?: string;
  incidentType?: 'harassment' | 'accident' | 'suspicious_activity' | 'other';
}

export interface SOSResponse {
  success: boolean;
  alertId?: string;
  message: string;
  notificationsSent?: number;
}

export interface SOSState {
  isSOSActive: boolean;
  currentAlert: SOSAlert | null;
  emergencyContacts: EmergencyContact[];
  lastSOSTime?: number;
  isLoading: boolean;
  error: string | null;
}

