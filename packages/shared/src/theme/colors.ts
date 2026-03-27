/**
 * Material Design Color Palette - SafeHer Professional Theme
 * Based on Material 3 design system with SafeHer primary brand color
 */

export const colors = {
  // Primary Brand Color - Purple
  primary: '#6B46C1',
  primaryLight: '#9F7AEA',
  primaryDark: '#553399',
  primaryContainer: '#EDE9FE',
  onPrimary: '#FFFFFF',

  // Secondary Color - Teal (for safety/trust)
  secondary: '#0891B2',
  secondaryLight: '#22D3EE',
  secondaryDark: '#0E7490',
  secondaryContainer: '#164E63',
  onSecondary: '#FFFFFF',

  // Tertiary Color - Rose (for alerts)
  tertiary: '#EC4899',
  tertiaryLight: '#F472B6',
  tertiaryDark: '#BE185D',
  tertiaryContainer: '#FFE4E6',
  onTertiary: '#FFFFFF',

  // Semantic Colors
  success: '#10B981',
  successLight: '#6EE7B7',
  successDark: '#047857',
  successContainer: '#D1FAE5',

  warning: '#F59E0B',
  warningLight: '#FCD34D',
  warningDark: '#D97706',
  warningContainer: '#FEF3C7',

  error: '#EF4444',
  errorLight: '#FECACA',
  errorDark: '#DC2626',
  errorContainer: '#FEE2E2',

  info: '#3B82F6',
  infoLight: '#93C5FD',
  infoDark: '#1E40AF',
  infoContainer: '#EFF6FF',

  // Neutral Colors (Grayscale)
  neutral: '#6B7280',
  surface: '#FFFFFF',
  surfaceDim: '#F9FAFB',
  surfaceLight: '#F3F4F6',
  surfaceMedium: '#E5E7EB',
  surfaceDark: '#D1D5DB',
  surfaceDarker: '#9CA3AF',
  outline: '#D1D5DB',
  outlineVariant: '#E5E7EB',

  onSurface: '#1F2937',
  onSurfaceVariant: '#6B7280',

  // Text Colors
  textPrimary: '#111827',
  textSecondary: '#4B5563',
  textTertiary: '#9CA3AF',
  textDisabled: '#D1D5DB',

  // Background
  background: '#FFFFFF',
  backgroundAlt: '#F9FAFB',
};

// Safety/Risk specific colors
export const safetyColors = {
  highRisk: '#EF4444',
  mediumRisk: '#F59E0B',
  lowRisk: '#10B981',
  noRisk: '#3B82F6',
};

// District risk gradient
export const districtRiskGradient = {
  critical: '#7F1D1D',      // darkred
  high: '#EF4444',           // red
  medium: '#F59E0B',         // amber
  low: '#10B981',            // green
  minimal: '#3B82F6',        // blue
};
