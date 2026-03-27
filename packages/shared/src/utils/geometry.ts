/**
 * Geometry utilities for SafeHer
 */

import { GeoPoint, RouteCoordinate } from '../types/index.js';

/**
 * Calculate distance between two points using Haversine formula
 * Returns distance in kilometers
 */
export function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Convert degrees to radians
 */
function toRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Calculate bearing from point A to point B
 * Returns bearing in degrees (0-360)
 */
export function calculateBearing(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);

  let bearing: number = Math.atan2(y, x);
  bearing = toDeg(bearing);
  bearing = ((bearing + 360) % 360);
  const bearingStr = bearing.toFixed(2);

  return parseFloat(bearingStr);
}

/**
 * Convert radians to degrees
 */
function toDeg(radians: number): number {
  return (radians * 180) / Math.PI;
}

/**
 * Check if two points are within a certain distance (in meters)
 */
export function isWithinProximity(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  distanceMeters: number
): boolean {
  const distance = haversineDistance(lat1, lon1, lat2, lon2);
  return distance * 1000 <= distanceMeters;
}

/**
 * Calculate bounding box from a list of coordinates
 */
export function getBoundingBox(
  coordinates: RouteCoordinate[]
): {
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
} {
  const lats = coordinates.map(([_, lat]) => lat);
  const lons = coordinates.map(([lon, _]) => lon);

  return {
    minLat: Math.min(...lats),
    maxLat: Math.max(...lats),
    minLon: Math.min(...lons),
    maxLon: Math.max(...lons),
  };
}

/**
 * Format GeoPoint to readable string
 */
export function formatGeoPoint(point: GeoPoint): string {
  return `${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`;
}

/**
 * Convert route coordinates to GeoPoint array
 */
export function coordinatesToGeoPoints(
  coordinates: RouteCoordinate[]
): GeoPoint[] {
  return coordinates.map(([lng, lat]) => ({
    lat,
    lng,
  }));
}

/**
 * Calculate the length of a route in kilometers
 * Sums up distances between consecutive points
 */
export function calculateRouteLength(coordinates: RouteCoordinate[]): number {
  let totalDistance = 0;

  for (let i = 0; i < coordinates.length - 1; i++) {
    const [lon1, lat1] = coordinates[i];
    const [lon2, lat2] = coordinates[i + 1];
    totalDistance += haversineDistance(lat1, lon1, lat2, lon2);
  }

  return totalDistance;
}

/**
 * Get midpoint of a route
 */
export function getRouteMidpoint(coordinates: RouteCoordinate[]): GeoPoint {
  const midIndex = Math.floor(coordinates.length / 2);
  const [lng, lat] = coordinates[midIndex];
  return { lat, lng };
}

/**
 * Format distance for display
 */
export function formatDistance(distanceMeters: number): string {
  if (distanceMeters < 1000) {
    return `${Math.round(distanceMeters)} m`;
  }
  return `${(distanceMeters / 1000).toFixed(1)} km`;
}

/**
 * Format duration for display
 */
export function formatDuration(durationSeconds: number): string {
  const hours = Math.floor(durationSeconds / 3600);
  const minutes = Math.floor((durationSeconds % 3600) / 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}
