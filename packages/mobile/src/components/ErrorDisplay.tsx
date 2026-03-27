import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { colors, spacing, borderRadius } from "@safeher/shared/theme";

interface ErrorDisplayProps {
  error: string | null;
  severity?: "info" | "warning" | "error" | "critical";
  onDismiss?: () => void;
  action?: {
    label: string;
    onPress: () => void;
  };
}

export function ErrorDisplay({
  error,
  severity = "error",
  onDismiss,
  action,
}: ErrorDisplayProps) {
  if (!error) return null;

  const severityStyles = {
    info: {
      backgroundColor: colors.infoContainer,
      borderColor: colors.info,
      iconColor: colors.info,
      textColor: colors.infoDark,
    },
    warning: {
      backgroundColor: colors.warningContainer,
      borderColor: colors.warning,
      iconColor: colors.warning,
      textColor: colors.warningDark,
    },
    error: {
      backgroundColor: colors.errorContainer,
      borderColor: colors.error,
      iconColor: colors.error,
      textColor: colors.errorDark,
    },
    critical: {
      backgroundColor: "#FECACA",
      borderColor: "#DC2626",
      iconColor: "#DC2626",
      textColor: "#7F1D1D",
    },
  };

  const style = severityStyles[severity];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: style.backgroundColor,
          borderColor: style.borderColor,
        },
      ]}
    >
      <View style={styles.content}>
        <Text
          style={[
            styles.message,
            {
              color: style.textColor,
            },
          ]}
        >
          {error}
        </Text>
      </View>

      <View style={styles.actions}>
        {action && (
          <TouchableOpacity
            style={[
              styles.actionButton,
              {
                backgroundColor: style.iconColor,
              },
            ]}
            onPress={action.onPress}
          >
            <Text style={styles.actionText}>{action.label}</Text>
          </TouchableOpacity>
        )}

        {onDismiss && (
          <TouchableOpacity
            onPress={onDismiss}
            hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
          >
            <Text style={[styles.dismissText, { color: style.textColor }]}>
              ✕
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderLeftWidth: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  content: {
    flex: 1,
    marginRight: spacing.md,
  },
  message: {
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  actionButton: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.sm,
  },
  actionText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  dismissText: {
    fontSize: 20,
    fontWeight: "600",
  },
});
