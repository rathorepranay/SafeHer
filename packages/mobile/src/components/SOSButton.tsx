import React from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  Modal,
  Alert,
  ActivityIndicator,
} from "react-native";
import { colors, spacing, typography, elevation } from "@safeher/shared/theme";

interface SOSButtonProps {
  onPress: () => void;
  size?: "sm" | "md" | "lg";
  isActive?: boolean;
  loading?: boolean;
  style?: any;
}

export const SOSButton = ({
  onPress,
  size = "lg",
  isActive = false,
  loading = false,
  style,
}: SOSButtonProps) => {
  const sizeConfig = {
    sm: { width: 50, height: 50, fontSize: 24 },
    md: { width: 60, height: 60, fontSize: 28 },
    lg: { width: 70, height: 70, fontSize: 32 },
  };

  const config = sizeConfig[size];

  return (
    <TouchableOpacity
      style={[
        styles.button,
        {
          width: config.width,
          height: config.height,
          backgroundColor: isActive ? colors.error : colors.error,
          opacity: isActive ? 1 : 0.9,
        },
        style,
      ]}
      onPress={onPress}
      disabled={loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.onError} />
      ) : (
        <Text style={[styles.buttonText, { fontSize: config.fontSize }]}>
          SOS
        </Text>
      )}
    </TouchableOpacity>
  );
};

export interface SOSActiveModalProps {
  isVisible: boolean;
  isLoading: boolean;
  onCancel: () => void;
  location?: { lat: number; lng: number };
  contactsNotified?: number;
  alertId?: string;
}

export const SOSActiveModal = ({
  isVisible,
  isLoading,
  onCancel,
  location,
  contactsNotified = 0,
  alertId,
}: SOSActiveModalProps) => {
  return (
    <Modal
      visible={isVisible}
      transparent
      animationType="fade"
      onRequestClose={() => !isLoading && onCancel()}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Animated SOS Indicator */}
          <View
            style={[
              styles.sosIndicator,
              isLoading && styles.sosIndicatorAnimate,
            ]}
          >
            <Text style={styles.sosText}>SOS</Text>
          </View>

          <Text style={styles.modalTitle}>🚨 Emergency Alert Active</Text>

          <View style={styles.statusContainer}>
            <View style={styles.statusItem}>
              <Text style={styles.statusLabel}>Status</Text>
              <Text style={styles.statusValue}>ACTIVE</Text>
            </View>
            {contactsNotified > 0 && (
              <View style={styles.statusItem}>
                <Text style={styles.statusLabel}>Contacts Notified</Text>
                <Text style={styles.statusValue}>{contactsNotified}</Text>
              </View>
            )}
          </View>

          {location && (
            <View style={styles.locationContainer}>
              <Text style={styles.locationLabel}>📍 Your Location</Text>
              <Text style={styles.locationText}>
                {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
              </Text>
            </View>
          )}

          <View style={styles.warningBox}>
            <Text style={styles.warningText}>
              Emergency contacts have been notified with your current location.
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.cancelButton, isLoading && styles.buttonDisabled]}
            onPress={onCancel}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={colors.background} />
            ) : (
              <Text style={styles.cancelButtonText}>Cancel SOS</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.emergencyText}>
            In immediate danger, call police: 100
          </Text>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    ...elevation.xl,
    shadowColor: colors.error,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  buttonText: {
    color: colors.onError,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.xl,
    alignItems: "center",
    width: "85%",
    maxWidth: 350,
    ...elevation.xl,
  },
  sosIndicator: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.error,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  sosIndicatorAnimate: {
    // Animation would be handled by react-native-reanimated in production
  },
  sosText: {
    fontSize: 48,
    fontWeight: "bold",
    color: colors.onError,
    letterSpacing: 3,
  },
  modalTitle: {
    fontSize: typography.titleLarge.fontSize,
    fontWeight: "700",
    color: colors.error,
    marginBottom: spacing.lg,
    textAlign: "center",
  },
  statusContainer: {
    width: "100%",
    backgroundColor: colors.errorContainer,
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  statusItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  statusLabel: {
    fontSize: typography.bodySmall.fontSize,
    color: colors.onErrorContainer,
    fontWeight: "500",
  },
  statusValue: {
    fontSize: typography.labelLarge.fontSize,
    fontWeight: "700",
    color: colors.error,
  },
  locationContainer: {
    width: "100%",
    backgroundColor: colors.surfaceLight,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  locationLabel: {
    fontSize: typography.bodySmall.fontSize,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    fontWeight: "500",
  },
  locationText: {
    fontSize: typography.bodyLarge.fontSize,
    color: colors.textPrimary,
    fontWeight: "600",
    fontFamily: "monospace",
  },
  warningBox: {
    width: "100%",
    backgroundColor: colors.warningContainer || "#FFF3CD",
    borderLeftWidth: 4,
    borderLeftColor: colors.warning || "#FF9800",
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  warningText: {
    fontSize: typography.bodySmall.fontSize,
    color: colors.textPrimary,
    lineHeight: 18,
  },
  cancelButton: {
    width: "100%",
    paddingVertical: spacing.lg,
    backgroundColor: colors.error,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  cancelButtonText: {
    color: colors.onError,
    fontSize: typography.labelLarge.fontSize,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  emergencyText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontStyle: "italic",
    textAlign: "center",
  },
});
