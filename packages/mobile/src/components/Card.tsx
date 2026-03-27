import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { colors, spacing, borderRadius, elevation } from '@safeher/shared/theme';

interface CardProps {
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'outlined' | 'success' | 'warning' | 'error' | 'info';
  style?: ViewStyle;
  padding?: 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({ children, variant = 'default', style, padding = 'md' }) => {
  const getVariantStyle = (): ViewStyle => {
    switch (variant) {
      case 'elevated':
        return { ...elevation.lg };
      case 'outlined':
        return { borderWidth: 1, borderColor: colors.outline };
      case 'success':
        return {
          backgroundColor: colors.successContainer,
          borderLeftWidth: 4,
          borderLeftColor: colors.success,
        };
      case 'warning':
        return {
          backgroundColor: colors.warningContainer,
          borderLeftWidth: 4,
          borderLeftColor: colors.warning,
        };
      case 'error':
        return {
          backgroundColor: colors.errorContainer,
          borderLeftWidth: 4,
          borderLeftColor: colors.error,
        };
      case 'info':
        return {
          backgroundColor: colors.infoContainer,
          borderLeftWidth: 4,
          borderLeftColor: colors.info,
        };
      default:
        return { ...elevation.sm };
    }
  };

  const getPaddingValue = () => {
    switch (padding) {
      case 'sm':
        return spacing.sm;
      case 'lg':
        return spacing.lg;
      default:
        return spacing.md;
    }
  };

  return (
    <View
      style={[
        styles.card,
        {
          padding: getPaddingValue(),
          backgroundColor: colors.surface,
        },
        getVariantStyle(),
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: borderRadius.md,
    marginVertical: spacing.sm,
  },
});
