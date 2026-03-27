/**
 * SafeHer Theme System - Main Export
 * Provides consistent Material Design theming across all platforms
 */

export * from './colors';
export * from './typography';
export * from './spacing';

import { colors, safetyColors, districtRiskGradient } from './colors';
import { typography, fonts } from './typography';
import { spacing, spacingPresets, borderRadius, elevation, timing } from './spacing';

// CSS Shadows for web
export const shadows = {
  none: 'none',
  xs: '0 1px 2px rgba(0, 0, 0, 0.05)',
  sm: '0 1px 3px rgba(0, 0, 0, 0.1)',
  md: '0 4px 6px rgba(0, 0, 0, 0.1)',
  lg: '0 10px 15px rgba(0, 0, 0, 0.1)',
  xl: '0 20px 25px rgba(0, 0, 0, 0.15)',
  inner: 'inset 0 2px 4px rgba(0, 0, 0, 0.06)',
};

// Transitions timing in milliseconds
export const transitions = {
  fast: 150,
  normal: 250,
  slow: 350,
  slower: 500,
};

// Responsive breakpoints
export const breakpoints = {
  xs: 360,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
};

// Safety-specific UI theme
export const safetyTheme = {
  riskLevels: {
    critical: { color: districtRiskGradient.critical, label: 'Critical Risk', emoji: '🔴' },
    high: { color: districtRiskGradient.high, label: 'High Risk', emoji: '🟠' },
    moderate: { color: districtRiskGradient.medium, label: 'Moderate Risk', emoji: '🟡' },
    low: { color: districtRiskGradient.low, label: 'Safe', emoji: '🟢' },
    minimal: { color: districtRiskGradient.minimal, label: 'Very Safe', emoji: '🔵' },
  },
  poiTypes: {
    police: { color: '#3B82F6', icon: '🚔', label: 'Police Station' },
    cctv: { color: '#8B5CF6', icon: '📹', label: 'CCTV Camera' },
    light: { color: '#FCD34D', icon: '💡', label: 'Street Light' },
    hospital: { color: '#EF4444', icon: '🏥', label: 'Hospital' },
    fire: { color: '#F97316', icon: '🚒', label: 'Fire Station' },
  },
};

export const theme = {
  colors,
  safetyColors,
  districtRiskGradient,
  typography,
  fonts,
  spacing,
  spacingPresets,
  borderRadius,
  elevation,
  shadows,
  timing,
  transitions,
  breakpoints,
  safetyTheme,
};

export type Theme = typeof theme;
