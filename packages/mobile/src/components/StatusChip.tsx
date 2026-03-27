import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, borderRadius } from '@safeher/shared/theme';

interface StatusChipProps {
  status: 'online' | 'offline' | 'syncing' | 'warning' | 'success' | 'error';
  label: string;
  icon?: string;
  size?: 'sm' | 'md';
}

export const StatusChip: React.FC<StatusChipProps> = ({ status, label, icon, size = 'md' }) => {
  const getStatusColor = () => {
    switch (status) {
      case 'online':
        return colors.success;
      case 'offline':
        return colors.error;
      case 'syncing':
        return colors.info;
      case 'warning':
        return colors.warning;
      case 'success':
        return colors.success;
      case 'error':
        return colors.error;
      default:
        return colors.textSecondary;
    }
  };

  const statusColor = getStatusColor();
  const isSm = size === 'sm';

  return (
    <View
      style={[
        styles.chip,
        {
          backgroundColor: statusColor,
          opacity: 0.15,
          paddingHorizontal: isSm ? spacing.sm : spacing.md,
          paddingVertical: isSm ? 4 : 6,
        },
      ]}
    >
      <View style={styles.content}>
        <View
          style={[
            styles.dot,
            {
              backgroundColor: statusColor,
              width: isSm ? 6 : 8,
              height: isSm ? 6 : 8,
            },
          ]}
        />
        <Text
          style={[
            styles.label,
            {
              color: statusColor,
              fontSize: isSm ? 11 : 12,
              marginLeft: spacing.xs,
            },
          ]}
        >
          {icon ? `${icon} ` : ''}
          {label}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  chip: {
    borderRadius: borderRadius.circle,
    alignSelf: 'flex-start',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    borderRadius: 999,
  },
  label: {
    fontWeight: '600',
  },
});
