import React, { useState, useEffect } from "react";
import { SafeAreaView, StyleSheet, View, Text, ActivityIndicator, TouchableOpacity } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MapScreen from "@screens/MapScreen";
import RouteDetailsScreen from "@screens/RouteDetailsScreen";
import SOSScreen from "@screens/SOSScreen";
import { OfflineProvider } from "@context/OfflineContext";
import { LocationProvider } from "@context/LocationContext";
import { SOSProvider } from "@context/SOSContext";
import { ErrorBoundary } from "@components/ErrorBoundary";
import { colors, spacing } from "@safeher/shared/theme";

const Stack = createNativeStackNavigator();

function SafeHerApp() {
  const navigation = React.useRef<any>();

  return (
    <Stack.Navigator
              screenOptions={({ navigation }) => ({
                headerShown: true,
                headerStyle: {
                  backgroundColor: colors.primary,
                },
                headerTintColor: colors.onPrimary,
                headerTitleStyle: {
                  fontWeight: "700",
                  fontSize: 18,
                },
                headerBackTitleVisible: false,
              })}
            >
              <Stack.Screen
                name="MapScreen"
                component={MapScreen}
                options={({ navigation }) => ({
                  title: "SafeHer",
                  headerTitleAlign: "center",
                  headerRight: () => (
                    <TouchableOpacity
                      style={{ paddingRight: 16 }}
                      onPress={() => navigation.navigate('SOSScreen')}
                    >
                      <Text style={{ color: colors.onPrimary, fontSize: 18, fontWeight: '600' }}>
                        🚨 SOS
                      </Text>
                    </TouchableOpacity>
                  ),
                })}
              />
              <Stack.Screen
                name="RouteDetailsScreen"
                component={RouteDetailsScreen}
                options={{
                  title: "Route Details",
                }}
              />
              <Stack.Screen
                name="SOSScreen"
                component={SOSScreen}
                options={{
                  title: "Emergency Contacts",
                }}
              />
            </Stack.Navigator>
  );
}

export default function App() {
  const [loadingError, setLoadingError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      console.warn('[App] Providers taking >10s to initialize');
    }, 10000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <ErrorBoundary>
      <View style={styles.appContainer}>
        <Text style={styles.debugText}>Initializing SafeHer...</Text>
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
        <NavigationContainer>
          <OfflineProvider>
            <LocationProvider>
              <SOSProvider>
                <SafeHerApp />
              </SOSProvider>
            </LocationProvider>
          </OfflineProvider>
        </NavigationContainer>
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  appContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  debugText: {
    position: 'absolute',
    top: spacing.lg,
    left: spacing.lg,
    fontSize: 14,
    color: colors.textSecondary,
    zIndex: 1000,
  },
  loader: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -25,
    marginTop: -25,
    zIndex: 999,
  },
});
