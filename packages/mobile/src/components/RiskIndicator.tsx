import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, borderRadius, safetyTheme, typography } from '@safeher/shared/theme';

type RiskLevel = 'critical' | 'high' | 'moderate' | 'low' | 'minimal';

interface RiskIndicatorProps {
  level: RiskLevel;
  score?: number;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export const RiskIndicator: React.FC<RiskIndicatorProps> = ({
  level,
  score,
  label,
  size = 'md',
  showLabel = true,
}) => {
  const riskData = safetyTheme.riskLevels[level];

  const getSizeStyles = () => {
    switch (size) {
      case 'sm':
        return {
          width: 40,
          height: 40,
          fontSize: 12,
          scoreFontSize: 10,
        };
      case 'lg':
        return {
          width: 60,
          height: 60,
          fontSize: 16,
          scoreFontSize: 12,
        };
      default:
        return {
          width: 48,
          height: 48,
          fontSize: 14,
          scoreFontSize: 11,
        };
    }
  };

  const sizeStyles = getSizeStyles();

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.indicator,
          {
            width: sizeStyles.width,
            height: sizeStyles.height,
            backgroundColor: riskData.color,
            opacity: 0.15,
          },
        ]}
      >
        <View
          style={[
            styles.innerCircle,
            {
              backgroundColor: riskData.color,
            },
          ]}
        >
          <Text style={[styles.emoji, { fontSize: sizeStyles.fontSize }]}>
            {riskData.emoji}
          </Text>
          {score !== undefined && (
            <Text
              style={[
                styles.score,
                {
                  fontSize: sizeStyles.scoreFontSize,
                  color: colors.surface,
                },
              ]}
            >
              {score}
            </Text>
          )}
        </View>
      </View>
      {showLabel && (
        <Text
          style={[
            styles.label,
            {
              color: riskData.color,
              fontSize: size === 'sm' ? 11 : size === 'lg' ? 13 : 12,
            },
          ]}
        >
          {label || riskData.label}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  indicator: {
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  innerCircle: {
    width: '60%',
    height: '60%',
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emoji: {
    fontWeight: 'bold',
  },
  score: {
    fontWeight: 'bold',
    marginTop: 2,
  },
  label: {
    fontWeight: '600',
    textAlign: 'center',
  },
});
