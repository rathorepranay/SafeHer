import React from 'react';
import { TextInput, View, Text, StyleSheet, TextInputProps, ViewStyle } from 'react-native';
import { colors, spacing, borderRadius, typography, elevation } from '@safeher/shared/theme';

interface ProfessionalInputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  disabled?: boolean;
  containerStyle?: ViewStyle;
  variant?: 'outline' | 'filled';
  prefix?: string;
}

export const ProfessionalInput: React.FC<ProfessionalInputProps> = ({
  label,
  error,
  helperText,
  disabled = false,
  containerStyle,
  variant = 'outline',
  prefix,
  style,
  ...props
}) => {
  const getBorderColor = () => {
    if (error) return colors.error;
    return colors.outline;
  };

  return (
    <View style={containerStyle}>
      {label && (
        <Text
          style={[
            styles.label,
            {
              color: disabled ? colors.textDisabled : colors.textPrimary,
            },
          ]}
        >
          {label}
        </Text>
      )}

      <View
        style={[
          styles.inputContainer,
          variant === 'filled' && styles.filledContainer,
          {
            borderColor: getBorderColor(),
            backgroundColor: variant === 'filled' ? colors.surfaceDim : colors.surface,
            opacity: disabled ? 0.5 : 1,
          },
          elevation.xs,
        ]}
      >
        {prefix && <Text style={styles.prefix}>{prefix}</Text>}
        <TextInput
          {...props}
          editable={!disabled}
          style={[
            styles.input,
            {
              flex: 1,
              color: disabled ? colors.textDisabled : colors.textPrimary,
            },
            style,
          ]}
          placeholderTextColor={colors.textTertiary}
        />
      </View>

      {(error || helperText) && (
        <Text
          style={[
            styles.helperText,
            {
              color: error ? colors.error : colors.textSecondary,
            },
          ]}
        >
          {error || helperText}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  label: {
    fontSize: typography.labelLarge.fontSize,
    fontWeight: typography.labelLarge.fontWeight,
    marginBottom: spacing.sm,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
  },
  filledContainer: {
    borderWidth: 0,
  },
  input: {
    fontSize: 14,
    paddingVertical: spacing.md,
    fontWeight: '500',
  },
  prefix: {
    color: colors.textSecondary,
    fontWeight: '600',
    marginRight: spacing.sm,
  },
  helperText: {
    fontSize: 12,
    marginTop: spacing.xs,
    fontWeight: '500',
  },
});
