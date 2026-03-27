import React from "react";
import { Marker } from "react-native-maps";

interface SafetyPOI {
  id: string;
  type: "police" | "cctv" | "light";
  lat: number;
  lon: number;
  name?: string;
}

interface Route {
  coordinates: [number, number][];
  distance: number;
  riskScore: number;
}

interface SafetyPOIMarkersProps {
  route: Route;
  timeOfDay: "day" | "night";
}

// Mock POI data (in real app, would fetch from backend)
const MOCK_POIS: SafetyPOI[] = [
  {
    id: "1",
    type: "police",
    lat: 20.5937,
    lon: 78.9629,
    name: "Central Police Station",
  },
  {
    id: "2",
    type: "cctv",
    lat: 20.5945,
    lon: 78.9635,
    name: "CCTV Zone",
  },
  {
    id: "3",
    type: "light",
    lat: 20.592,
    lon: 78.962,
    name: "Street Light",
  },
];

export default function SafetyPOIMarkers({
  route,
  timeOfDay,
}: SafetyPOIMarkersProps) {
  // Filter POIs relevant to night mode
  const visiblePOIs =
    timeOfDay === "night"
      ? MOCK_POIS
      : MOCK_POIS.filter((p) => p.type !== "light");

  const getPOIColor = (type: string) => {
    switch (type) {
      case "police":
        return "#3b82f6"; // Blue
      case "cctv":
        return "#8b5cf6"; // Purple
      case "light":
        return "#fbbf24"; // Amber
      default:
        return "#6b7280"; // Gray
    }
  };

  const getPOIEmoji = (type: string) => {
    switch (type) {
      case "police":
        return "🚓";
      case "cctv":
        return "📷";
      case "light":
        return "💡";
      default:
        return "📍";
    }
  };

  return (
    <>
      {visiblePOIs.map((poi) => (
        <Marker
          key={poi.id}
          coordinate={{
            latitude: poi.lat,
            longitude: poi.lon,
          }}
          title={poi.name || poi.type}
          description={`Type: ${poi.type}`}
          pinColor={getPOIColor(poi.type)}
        >
          {/* Custom icon would go here in a real app */}
        </Marker>
      ))}
    </>
  );
}
