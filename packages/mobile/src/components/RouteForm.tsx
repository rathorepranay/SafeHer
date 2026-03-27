import React, { useState } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Text,
  Switch,
  ActivityIndicator,
} from "react-native";
import { GeoPoint } from "@safeher/shared";
import {
  colors,
  spacing,
  borderRadius,
  elevation,
} from "@safeher/shared/theme";

interface RouteFormProps {
  startPoint: GeoPoint | null;
  endPoint: GeoPoint | null;
  timeOfDay: "day" | "night";
  onStartChange: (point: GeoPoint) => void;
  onEndChange: (point: GeoPoint) => void;
  onTimeOfDayChange: (time: "day" | "night") => void;
  onFindRoute: () => Promise<void>;
  isLoading: boolean;
  isOnline: boolean;
  isSyncing: boolean;
}

export default function RouteForm({
  startPoint,
  endPoint,
  timeOfDay,
  onStartChange,
  onEndChange,
  onTimeOfDayChange,
  onFindRoute,
  isLoading,
  isOnline,
  isSyncing,
}: RouteFormProps) {
  const [startInput, setStartInput] = useState("");
  const [endInput, setEndInput] = useState("");

  const handleStartChange = (text: string) => {
    setStartInput(text);
    // In a real app, would do geocoding
  };

  const handleEndChange = (text: string) => {
    setEndInput(text);
    // In a real app, would do geocoding
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Starting Point</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter starting location"
        value={startInput}
        onChangeText={handleStartChange}
        editable={!isLoading}
      />
      {startPoint && (
        <Text style={styles.coordinates}>
          {startPoint.lat.toFixed(4)}, {startPoint.lng.toFixed(4)}
        </Text>
      )}

      <Text style={[styles.label, { marginTop: 12 }]}>Destination</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter destination"
        value={endInput}
        onChangeText={handleEndChange}
        editable={!isLoading}
      />
      {endPoint && (
        <Text style={styles.coordinates}>
          {endPoint.lat.toFixed(4)}, {endPoint.lng.toFixed(4)}
        </Text>
      )}

      <View style={styles.timeOfDayControl}>
        <Text style={styles.label}>Night Mode</Text>
        <Switch
          value={timeOfDay === "night"}
          onValueChange={(val) => onTimeOfDayChange(val ? "night" : "day")}
          disabled={isLoading}
        />
      </View>

      <TouchableOpacity
        style={[
          styles.findButton,
          { opacity: isLoading || !startPoint || !endPoint ? 0.5 : 1 },
        ]}
        onPress={onFindRoute}
        disabled={isLoading || !startPoint || !endPoint}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.findButtonText}>Find Safest Route</Text>
        )}
      </TouchableOpacity>

      {!isOnline && (
        <View style={styles.warningContainer}>
          <Text style={styles.warningText}>
            📡 Running in offline mode. Using cached data.
          </Text>
        </View>
      )}

      {isSyncing && (
        <View style={styles.syncContainer}>
          <ActivityIndicator size="small" color="#3b82f6" />
          <Text style={styles.syncText}>Updating safety data...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.outline,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    fontSize: 14,
    marginBottom: spacing.md,
    backgroundColor: colors.surfaceDim,
    color: colors.textPrimary,
  },
  coordinates: {
    fontSize: 12,
    color: colors.textTertiary,
    marginBottom: spacing.md,
    fontWeight: "500",
  },
  timeOfDayControl: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.outline,
  },
  findButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    alignItems: "center",
    marginTop: spacing.md,
    ...elevation.md,
  },
  findButtonText: {
    color: colors.onPrimary,
    fontSize: 16,
    fontWeight: "600",
  },
  warningContainer: {
    marginTop: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.warningContainer,
    borderRadius: borderRadius.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.warning,
  },
  warningText: {
    fontSize: 12,
    color: colors.warningDark,
    fontWeight: "500",
  },
  syncContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.infoContainer,
    borderRadius: borderRadius.md,
  },
  syncText: {
    marginLeft: spacing.md,
    fontSize: 12,
    color: colors.infoDark,
    fontWeight: "500",
  },
});
