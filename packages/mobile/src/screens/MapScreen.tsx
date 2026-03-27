import React, { useState, useRef, useEffect } from "react";
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Text,
  ScrollView,
} from "react-native";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import { GeoPoint } from "@safeher/shared";
import {
  colors,
  spacing,
  borderRadius,
  elevation,
  safetyTheme,
  typography,
} from "@safeher/shared/theme";
import { parseError } from "@safeher/shared/utils/errors";
import { useLocation } from "@context/LocationContext";
import { useOffline } from "@context/OfflineContext";
import { useSOS } from "@context/SOSContext";
import { useOfflineRoute } from "@hooks/useOfflineRoute";
import RouteForm from "@components/RouteForm";
import SafetyPOIMarkers from "@components/SafetyPOIMarkers";
import { ErrorDisplay } from "@components/ErrorDisplay";
import { SOSButton, SOSActiveModal } from "@components/SOSButton";
import { Card, Button, RiskIndicator, StatusChip } from "@components";

export default function MapScreen() {
  const [startPoint, setStartPoint] = useState<GeoPoint | null>(null);
  const [endPoint, setEndPoint] = useState<GeoPoint | null>(null);
  const [timeOfDay, setTimeOfDay] = useState<"day" | "night">("day");
  const [mapReady, setMapReady] = useState(false);
  const [displayedError, setDisplayedError] = useState<string | null>(null);
  const [sosModalVisible, setSOSModalVisible] = useState(false);
  const mapRef = useRef<MapView>(null);

  const { currentLocation, startTracking } = useLocation();
  const { isOnline, isSyncing, startSync, timeSinceSync } = useOffline();
  const { route, safePoints, isLoading, error, findRoute, clearRoute } =
    useOfflineRoute();
  const {
    isSOSActive,
    currentAlert,
    emergencyContacts,
    triggerSOS,
    resolveSOS,
    isLoading: sosLoading,
  } = useSOS();

  useEffect(() => {
    startTracking();
  }, [startTracking]);

  useEffect(() => {
    if (currentLocation && !startPoint) {
      setStartPoint(currentLocation);
    }
  }, [currentLocation, startPoint]);

  useEffect(() => {
    if (mapReady && startPoint && endPoint) {
      mapRef.current?.fitToCoordinates(
        [
          { latitude: startPoint.lat, longitude: startPoint.lng },
          { latitude: endPoint.lat, longitude: endPoint.lng },
        ],
        { edgePadding: { top: 150, right: 50, bottom: 150, left: 50 } },
      );
    }
  }, [startPoint, endPoint, mapReady]);

  useEffect(() => {
    if (error) {
      const parsedError = parseError(new Error(error));
      setDisplayedError(parsedError.userMessage);
    }
  }, [error]);

  const handleFindRoute = async () => {
    if (!startPoint || !endPoint) {
      Alert.alert("Error", "Please set both start and end points");
      return;
    }

    try {
      await findRoute(startPoint, endPoint, timeOfDay);
    } catch (error) {
      Alert.alert("Error", "Failed to find route");
      console.error(error);
    }
  };

  const handleMapPress = (e: any) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;

    if (!startPoint) {
      setStartPoint({ lat: latitude, lng: longitude });
    } else if (!endPoint) {
      setEndPoint({ lat: latitude, lng: longitude });
    }
  };

  const handleClearRoute = () => {
    clearRoute();
    setEndPoint(null);
  };

  const handleSOSPress = async () => {
    if (isSOSActive) {
      // Show modal if SOS is already active
      setSOSModalVisible(true);
      return;
    }

    if (emergencyContacts.length === 0) {
      Alert.alert(
        "No Emergency Contacts",
        "Please add at least one emergency contact before triggering SOS.\n\nGo to Settings → SOS to add contacts.",
        [{ text: "OK" }],
      );
      return;
    }

    // Confirm SOS trigger
    Alert.alert(
      "Trigger Emergency SOS?",
      "This will immediately notify all your emergency contacts with your current location.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Trigger SOS",
          style: "destructive",
          onPress: async () => {
            try {
              await triggerSOS(
                "suspicious_activity",
                "Emergency SOS activated",
              );
              setSOSModalVisible(true);
            } catch (err) {
              Alert.alert(
                "Error",
                err instanceof Error ? err.message : "Failed to trigger SOS",
              );
            }
          },
        },
      ],
    );
  };

  const handleCancelSOS = async () => {
    if (!currentAlert) return;

    Alert.alert(
      "Cancel Emergency SOS?",
      "Are you sure you want to cancel the emergency alert?",
      [
        { text: "Keep Active", style: "cancel" },
        {
          text: "Cancel SOS",
          style: "default",
          onPress: async () => {
            try {
              await resolveSOS(currentAlert.id);
              setSOSModalVisible(false);
              Alert.alert("Success", "Emergency SOS has been cancelled");
            } catch (err) {
              Alert.alert(
                "Error",
                err instanceof Error ? err.message : "Failed to cancel SOS",
              );
            }
          },
        },
      ],
    );
  };

  const formatTimeSinceSync = (): string => {
    if (!timeSinceSync) return "Never";
    const hours = Math.floor(timeSinceSync / (1000 * 60 * 60));
    const minutes = Math.floor(
      (timeSinceSync % (1000 * 60 * 60)) / (1000 * 60),
    );

    if (hours > 0) {
      return `${hours}h ${minutes}m ago`;
    }
    return `${minutes}m ago`;
  };

  const getRiskLevel = ():
    | "critical"
    | "high"
    | "moderate"
    | "low"
    | "minimal" => {
    if (!route) return "low";
    const score = route.adjusted_risk;
    if (score >= 8) return "critical";
    if (score >= 6) return "high";
    if (score >= 4) return "moderate";
    if (score >= 2) return "low";
    return "minimal";
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: 20.5937,
          longitude: 78.9629,
          latitudeDelta: 15,
          longitudeDelta: 15,
        }}
        onPress={handleMapPress}
        onMapReady={() => setMapReady(true)}
        mapType={timeOfDay === "night" ? "standard" : "standard"}
      >
        {startPoint && (
          <Marker
            coordinate={{
              latitude: startPoint.lat,
              longitude: startPoint.lng,
            }}
            title="Start"
            description="Your starting point"
            pinColor="green"
          />
        )}

        {endPoint && (
          <Marker
            coordinate={{
              latitude: endPoint.lat,
              longitude: endPoint.lng,
            }}
            title="Destination"
            description="Your destination"
            pinColor="red"
          />
        )}

        {route && (
          <Polyline
            coordinates={route.route.geometry.coordinates.map(([lng, lat]) => ({
              latitude: lat,
              longitude: lng,
            }))}
            strokeColor={timeOfDay === "night" ? "#3b82f6" : "#007bff"}
            strokeWidth={4}
          />
        )}

        {route && (
          <SafetyPOIMarkers
            safetyPOIs={{
              police: safePoints.filter((p) => p.type === "police"),
              cctv: safePoints.filter((p) => p.type === "cctv"),
              lights: safePoints.filter((p) => p.type === "light"),
            }}
            timeOfDay={timeOfDay}
          />
        )}
      </MapView>

      {/* Bottom sheet with controls */}
      <View style={styles.bottomSheet}>
        <ScrollView
          style={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Status bar - Top */}
          <View style={styles.statusRow}>
            <StatusChip
              status={isOnline ? "online" : "offline"}
              label={isOnline ? "Online" : "Offline Mode"}
              icon={isOnline ? "📡" : "🚫"}
              size="md"
            />
            {isSyncing && (
              <StatusChip
                status="syncing"
                label="Syncing..."
                icon="⟳"
                size="md"
              />
            )}
          </View>

          {/* Route Form */}
          <RouteForm
            startPoint={startPoint}
            endPoint={endPoint}
            timeOfDay={timeOfDay}
            onStartChange={setStartPoint}
            onEndChange={setEndPoint}
            onTimeOfDayChange={setTimeOfDay}
            onFindRoute={handleFindRoute}
            isLoading={isLoading}
            isOnline={isOnline}
            isSyncing={isSyncing}
          />

          {/* Route results - Professional Card */}
          {route && (
            <Card variant="success" padding="lg" style={styles.routeCard}>
              <View style={styles.routeHeader}>
                <Text style={styles.routeTitle}>✅ Safest Route Found</Text>
                <RiskIndicator
                  level={getRiskLevel()}
                  score={Math.round(route.adjusted_risk * 10) / 10}
                  showLabel={false}
                  size="sm"
                />
              </View>

              <View style={styles.routeStats}>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Distance</Text>
                  <Text style={styles.statValue}>
                    {(route.route.distance / 1000).toFixed(1)} km
                  </Text>
                </View>
                <View style={[styles.statItem, styles.statDivider]}>
                  <Text style={styles.statLabel}>Est. Time</Text>
                  <Text style={styles.statValue}>
                    {(route.route.duration / 60).toFixed(0)} min
                  </Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Safety</Text>
                  <Text style={[styles.statValue, { color: colors.success }]}>
                    High
                  </Text>
                </View>
              </View>

              {route.districts_crossed.length > 0 && (
                <View style={styles.districtsSection}>
                  <Text style={styles.districtsLabel}>Districts Crossed</Text>
                  <Text style={styles.districtsList}>
                    {route.districts_crossed.join(" • ")}
                  </Text>
                </View>
              )}

              <Button
                onPress={handleClearRoute}
                title="Clear Route"
                variant="danger"
                size="md"
                fullWidth
                style={{ marginTop: spacing.lg }}
              />
            </Card>
          )}

          {/* Error display */}
          {displayedError && (
            <ErrorDisplay
              error={displayedError}
              severity={error?.includes("offline") ? "warning" : "error"}
              onDismiss={() => setDisplayedError(null)}
            />
          )}

          {/* Sync Information Card */}
          <Card variant="info" padding="md" style={styles.syncCard}>
            <View style={styles.syncContent}>
              <View>
                <Text style={styles.syncLabel}>Last Data Sync</Text>
                <Text style={styles.syncTime}>{formatTimeSinceSync()}</Text>
              </View>
              {isOnline && !isSyncing && (
                <Button
                  onPress={startSync}
                  title="Sync"
                  variant="secondary"
                  size="sm"
                />
              )}
            </View>
          </Card>

          {/* Safety Tips */}
          <Card variant="default" padding="md" style={styles.tipsCard}>
            <Text style={styles.tipsTitle}>💡 Safety Tips</Text>
            <Text style={styles.tipsText}>
              • Tap on the map to set your destination • The safest routes
              consider security infrastructure like CCTV and street lights •
              Enable location services for real-time positioning • Keep offline
              data updated for better suggestions
            </Text>
          </Card>

          {/* POIs Summary */}
          {route && safePoints.length > 0 && (
            <Card variant="outlined" padding="md" style={styles.poisCard}>
              <Text style={styles.poisTitle}>
                Safety Infrastructure on Route
              </Text>
              <View style={styles.poisGrid}>
                {[
                  {
                    type: "police",
                    count: safePoints.filter((p) => p.type === "police").length,
                  },
                  {
                    type: "cctv",
                    count: safePoints.filter((p) => p.type === "cctv").length,
                  },
                  {
                    type: "light",
                    count: safePoints.filter((p) => p.type === "light").length,
                  },
                ].map((poi) => (
                  <View key={poi.type} style={styles.poiItem}>
                    <Text style={styles.poiIcon}>
                      {
                        safetyTheme.poiTypes[
                          poi.type as keyof typeof safetyTheme.poiTypes
                        ].icon
                      }
                    </Text>
                    <Text style={styles.poiLabel}>{poi.count}</Text>
                  </View>
                ))}
              </View>
            </Card>
          )}
        </ScrollView>
      </View>

      {/* Loading overlay */}
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <Card variant="default" style={styles.loadingCard}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Finding the safest route...</Text>
          </Card>
        </View>
      )}

      {/* SOS Floating Button */}
      <SOSButton
        onPress={handleSOSPress}
        size="lg"
        isActive={isSOSActive}
        loading={sosLoading}
        style={styles.sosButton}
      />

      {/* SOS Active Modal */}
      <SOSActiveModal
        isVisible={sosModalVisible && isSOSActive}
        isLoading={sosLoading}
        onCancel={handleCancelSOS}
        location={currentAlert?.location}
        contactsNotified={emergencyContacts.length}
        alertId={currentAlert?.id}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  map: {
    flex: 1,
  },
  bottomSheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: "55%",
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    ...elevation.xl,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  statusRow: {
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.lg,
    flexWrap: "wrap",
  },
  routeCard: {
    marginBottom: spacing.lg,
  },
  routeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  routeTitle: {
    fontSize: typography.titleMedium.fontSize,
    fontWeight: typography.titleMedium.fontWeight,
    color: colors.successDark,
  },
  routeStats: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: spacing.md,
    marginBottom: spacing.lg,
    backgroundColor: colors.surfaceLight,
    borderRadius: borderRadius.md,
  },
  statItem: {
    alignItems: "center",
    flex: 1,
  },
  statDivider: {
    borderLeftWidth: 1,
    borderLeftColor: colors.outline,
    borderRightWidth: 1,
    borderRightColor: colors.outline,
  },
  statLabel: {
    fontSize: typography.bodySmall.fontSize,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    fontWeight: "500",
  },
  statValue: {
    fontSize: typography.labelLarge.fontSize,
    fontWeight: typography.labelLarge.fontWeight,
    color: colors.successDark,
  },
  districtsSection: {
    marginVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  districtsLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: "600",
    marginBottom: spacing.xs,
  },
  districtsList: {
    fontSize: 13,
    color: colors.successDark,
    fontWeight: "500",
  },
  syncCard: {
    marginBottom: spacing.lg,
  },
  syncContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  syncLabel: {
    fontSize: typography.bodySmall.fontSize,
    color: colors.infoDark,
    fontWeight: "600",
    marginBottom: spacing.xs,
  },
  syncTime: {
    fontSize: 14,
    color: colors.infoDark,
    fontWeight: "500",
  },
  tipsCard: {
    marginBottom: spacing.lg,
    backgroundColor: colors.primaryContainer,
  },
  tipsTitle: {
    fontSize: typography.labelLarge.fontSize,
    fontWeight: "600",
    color: colors.primary,
    marginBottom: spacing.md,
  },
  tipsText: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.primary,
    opacity: 0.8,
  },
  poisCard: {
    marginBottom: spacing.xxxl,
  },
  poisTitle: {
    fontSize: typography.labelLarge.fontSize,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  poisGrid: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  poiItem: {
    alignItems: "center",
  },
  poiIcon: {
    fontSize: 28,
    marginBottom: spacing.xs,
  },
  poiLabel: {
    fontSize: 14,
    fontWeight: "bold",
    color: colors.textPrimary,
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.scrim,
    justifyContent: "center",
    alignItems: "center",
    ...elevation.xl,
  },
  loadingCard: {
    padding: spacing.xl,
    justifyContent: "center",
    alignItems: "center",
    minWidth: 200,
  },
  loadingText: {
    marginTop: spacing.lg,
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: "500",
  },
  sosButton: {
    position: "absolute",
    bottom: spacing.xxl + 60, // Above the bottom sheet
    right: spacing.lg,
    zIndex: 100,
  },
});
