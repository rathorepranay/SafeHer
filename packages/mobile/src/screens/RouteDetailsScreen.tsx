import React from "react";
import {
  View,
  StyleSheet,
  Text,
  ScrollView,
  TouchableOpacity,
} from "react-native";

export default function RouteDetailsScreen({ navigation, route }: any) {
  const routeData = route?.params?.route;

  return (
    <View style={styles.container}>
      <ScrollView style={styles.content}>
        <Text style={styles.title}>Route Details</Text>

        {routeData ? (
          <View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Safety Information</Text>
              <Text style={styles.detail}>
                Risk Score: {routeData.riskScore}
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Route Information</Text>
              <Text style={styles.detail}>
                Distance: {routeData.distance} km
              </Text>
            </View>

            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.backButtonText}>Back to Map</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <Text style={styles.noData}>No route data available</Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 20,
    color: "#1f2937",
  },
  card: {
    padding: 16,
    marginBottom: 12,
    backgroundColor: "#f9fafb",
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: "#3b82f6",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
    color: "#1f2937",
  },
  detail: {
    fontSize: 14,
    color: "#4b5563",
    lineHeight: 20,
  },
  backButton: {
    marginTop: 20,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: "#3b82f6",
    borderRadius: 8,
    alignItems: "center",
  },
  backButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  noData: {
    fontSize: 14,
    color: "#9ca3af",
    textAlign: "center",
    marginTop: 20,
  },
});
