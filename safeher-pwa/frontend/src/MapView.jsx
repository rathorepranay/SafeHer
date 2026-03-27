import React, { useState, useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  GeoJSON,
  Marker,
  Popup,
  Circle,
  useMapEvents,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { Link } from "react-router-dom";

// Fix Leaflet Default Icons
import L from "leaflet";
import icon from "leaflet/dist/images/marker-icon.png";
import iconShadow from "leaflet/dist/images/marker-shadow.png";

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

const createEmojiIcon = (emoji) => {
  return L.divIcon({
    html: `<div style="font-size: 18px; background: white; border-radius: 50%; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 5px rgba(0,0,0,0.3); border: 2px solid #ccc;">${emoji}</div>`,
    className: "custom-emoji-icon",
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15],
  });
};

const policeIcon = createEmojiIcon("🚓");
const cctvIcon = createEmojiIcon("📷");
const lightIcon = createEmojiIcon("💡");

const startIcon = L.icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const center = [20.5937, 78.9629];

function MapFitter({ startPoint, endPoint }) {
  const map = useMap();
  useEffect(() => {
    if (startPoint && endPoint) {
      map.fitBounds(
        [
          [startPoint.lat, startPoint.lng],
          [endPoint.lat, endPoint.lng],
        ],
        { padding: [50, 50], maxZoom: 12 },
      );
    }
  }, [startPoint, endPoint, map]);
  return null;
}

function LocationFetcher({ setStartPoint, setStartSearch }) {
  const map = useMap();
  useEffect(() => {
    map.locate({ setView: true, maxZoom: 10 });
    map.on("locationfound", (e) => {
      // Setup GPS as the default starting Origin Point securely
      setStartPoint({ lat: e.latlng.lat, lng: e.latlng.lng });
      setStartSearch("My Local Position (GPS)");
      map.flyTo(e.latlng, 10, { duration: 1.5 });
    });
  }, [map, setStartPoint, setStartSearch]);
  return null;
}

function MapEvents({ setEndPoint, routingLoading, setEndSearch }) {
  useMapEvents({
    contextmenu(e) {
      if (routingLoading) return;
      setEndPoint({ lat: e.latlng.lat, lng: e.latlng.lng });
      setEndSearch("Dropped Pin");
    },
    click(e) {
      if (routingLoading) return;
      setEndPoint({ lat: e.latlng.lat, lng: e.latlng.lng });
      setEndSearch("Dropped Pin");
    },
  });
  return null;
}

function MapView() {
  const [geoData, setGeoData] = useState(null);
  const [areaData, setAreaData] = useState(null);
  const [showAreas, setShowAreas] = useState(true);

  // Dual Explicit Mapping System
  const [startPoint, setStartPoint] = useState(null);
  const [endPoint, setEndPoint] = useState(null);

  // Frontend Text Overlays & Toggles
  const [startSearch, setStartSearch] = useState("");
  const [endSearch, setEndSearch] = useState("");
  const [timeOfDay, setTimeOfDay] = useState("day"); // 'day' or 'night'

  const [routingState, setRoutingState] = useState({
    loading: false,
    data: null,
    error: null,
  });

  // Mobile screen navigation
  const [mobileScreen, setMobileScreen] = useState("map"); // 'map', 'navigate', 'results', 'contacts'
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 480);

  // SOS Modal State
  const [sosAlertModal, setSosAlertModal] = useState(null); // null or alert object
  const [sosConfirmModal, setSosConfirmModal] = useState(false); // Confirmation before sending

  // POI Trackers
  const [safetyPOIs, setSafetyPOIs] = useState({
    police: [],
    cctv: [],
    lights: [],
  });
  const [loadingPOIs, setLoadingPOIs] = useState(false);

  // Authentication State
  const [userName, setUserName] = useState("");

  useEffect(() => {
    setUserName(localStorage.getItem("userName") || "");
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("userName");
    localStorage.removeItem("emergencyContacts");
    // Remove old single contact storage
    localStorage.removeItem("emergencyContactName");
    localStorage.removeItem("emergencyContactPhone");
    setUserName("");
  };

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 480);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    fetch("http://127.0.0.1:5000/crime-map")
      .then((res) => res.json())
      .then(setGeoData)
      .catch(console.error);
    fetch("http://127.0.0.1:5000/area-crime-map")
      .then((res) => res.json())
      .then(setAreaData)
      .catch(console.error);
  }, []);

  const sendSOSRequest = (lat, lon) => {
    console.log("🆘 [sendSOSRequest] Starting...");

    // Get all emergency contacts
    const storedContacts = localStorage.getItem("emergencyContacts");
    const contacts = storedContacts ? JSON.parse(storedContacts) : [];

    console.log("🆘 [sendSOSRequest] Contacts:", contacts);

    if (!contacts || contacts.length === 0) {
      alert("No emergency contacts configured. Please set up contacts first.");
      console.warn("🆘 [sendSOSRequest] No contacts in localStorage");
      return;
    }

    const payload = {
      location: { lat, lng: lon },
      incidentType: "other",
      message: "Emergency SOS activated - I need immediate help!",
      emergencyContacts: contacts.map((c) => ({
        name: c.name,
        email: c.email,
      })),
    };

    console.log("🆘 [sendSOSRequest] Sending payload:", payload);

    fetch("http://127.0.0.1:5000/api/sos/trigger", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((res) => {
        console.log("🆘 [sendSOSRequest] Response status:", res.status);
        return res.json();
      })
      .then((data) => {
        console.log("🆘 [sendSOSRequest] Response data:", data);
        console.log("🆘 FULL RESPONSE:", JSON.stringify(data, null, 2));
        console.log("🆘 emailSent:", data.emailSent);
        console.log("🆘 emailFailed:", data.emailFailed);
        console.log("🆘 telegramSent:", data.telegramSent);
        console.log("🆘 emailResults:", data.emailResults);

        if (data.success) {
          const googleMapsLink = `https://www.google.com/maps?q=${lat},${lon}`;
          setSosAlertModal({
            success: true,
            emailSent: data.emailSent,
            telegramSent: data.telegramSent,
            location: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
            googleMapsLink: googleMapsLink,
            alertId: data.alertId,
          });
        } else {
          setSosAlertModal({
            success: false,
            error: data.message,
          });
        }
      })
      .catch((err) => {
        console.error("🆘 [sendSOSRequest] Error:", err);
        setSosAlertModal({
          success: false,
          error: `Failed to send SOS: ${err.message}`,
        });
      });
  };

  const triggerSOS = () => {
    console.log("🆘 [SOS] Button clicked!");
    setSosConfirmModal(true);
  };

  const confirmSOS = () => {
    console.log("🆘 [SOS] User confirmed. Getting location...");
    setSosConfirmModal(false);

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          console.log(
            "🆘 [SOS] Got GPS location:",
            position.coords.latitude,
            position.coords.longitude,
          );
          sendSOSRequest(position.coords.latitude, position.coords.longitude);
        },
        (err) => {
          console.warn("🆘 [SOS] GPS error:", err.message);
          alert("Could not get exact GPS. Using map origin/center.");
          const lat = startPoint ? startPoint.lat : center[0];
          const lon = startPoint ? startPoint.lng : center[1];
          console.log("🆘 [SOS] Using fallback location:", lat, lon);
          sendSOSRequest(lat, lon);
        },
        { enableHighAccuracy: true, timeout: 5000 },
      );
    } else {
      console.warn("🆘 [SOS] Geolocation not supported");
      const lat = startPoint ? startPoint.lat : center[0];
      const lon = startPoint ? startPoint.lng : center[1];
      console.log("🆘 [SOS] Using fallback location:", lat, lon);
      sendSOSRequest(lat, lon);
    }
  };

  const geocode = async (query) => {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)},India&limit=1`,
    );
    const data = await res.json();
    if (data && data.length > 0) {
      return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
    }
    throw new Error("Location not found in India");
  };

  const handleStartSearch = (e) => {
    e.preventDefault();
    if (!startSearch) return;
    geocode(startSearch)
      .then(setStartPoint)
      .catch((err) => alert(err.message));
  };

  const handleEndSearch = (e) => {
    e.preventDefault();
    if (!endSearch) return;
    geocode(endSearch)
      .then(setEndPoint)
      .catch((err) => alert(err.message));
  };

  const fetchSafetyPOIs = (routeCoords, activeTimeOfDay) => {
    if (!routeCoords || routeCoords.length === 0) return;
    setLoadingPOIs(true);

    const lats = routeCoords.map((c) => c[1]);
    const lngs = routeCoords.map((c) => c[0]);

    // Calculate Bounding Box
    const pad = 0.05;
    const south = Math.min(...lats) - pad;
    const north = Math.max(...lats) + pad;
    const west = Math.min(...lngs) - pad;
    const east = Math.max(...lngs) + pad;

    const executeOverpass = (includeLights) => {
      let query = `[out:json][timeout:15];(`;
      query += `nwr["amenity"="police"](${south},${west},${north},${east});`;
      query += `nwr["man_made"="surveillance"](${south},${west},${north},${east});`;
      if (includeLights && activeTimeOfDay === "night") {
        query += `nwr["highway"="street_lamp"](${south},${west},${north},${east});`;
      }
      query += `);out center;`;

      return fetch(
        `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`,
      ).then((res) => {
        if (!res.ok) throw new Error("Overpass Density Timeout");
        return res.json();
      });
    };

    executeOverpass(true)
      .then((data) => {
        const elements = data.elements || [];

        // Normalize coordinates since ways/relations use element.center while nodes use element.lat
        const police = elements
          .filter((e) => e.tags?.amenity === "police")
          .map((e) => ({
            id: e.id,
            lat: e.lat || e.center?.lat,
            lon: e.lon || e.center?.lon,
            tags: e.tags,
          }));

        const cctv = elements
          .filter(
            (e) =>
              e.tags?.man_made === "surveillance" ||
              e.tags?.["surveillance:type"],
          )
          .map((e) => ({
            id: e.id,
            lat: e.lat || e.center?.lat,
            lon: e.lon || e.center?.lon,
            tags: e.tags,
          }));

        const lights = elements
          .filter((e) => e.tags?.highway === "street_lamp")
          .map((e) => ({
            id: e.id,
            lat: e.lat || e.center?.lat,
            lon: e.lon || e.center?.lon,
            tags: e.tags,
          }));

        setSafetyPOIs({ police, cctv, lights });
        setLoadingPOIs(false);
      })
      .catch((err) => {
        console.warn(
          "Overpass Streetlamp Timeout. Executing self-healing fallback...",
          err,
        );
        // Fallback: Strip the lights to salvage the police and CCTV arrays globally
        executeOverpass(false)
          .then((data) => {
            const elements = data.elements || [];
            const police = elements
              .filter((e) => e.tags?.amenity === "police")
              .map((e) => ({
                id: e.id,
                lat: e.lat || e.center?.lat,
                lon: e.lon || e.center?.lon,
                tags: e.tags,
              }));
            const cctv = elements
              .filter(
                (e) =>
                  e.tags?.man_made === "surveillance" ||
                  e.tags?.["surveillance:type"],
              )
              .map((e) => ({
                id: e.id,
                lat: e.lat || e.center?.lat,
                lon: e.lon || e.center?.lon,
                tags: e.tags,
              }));

            setSafetyPOIs({ police, cctv, lights: [] });
            setLoadingPOIs(false);
          })
          .catch(() => setLoadingPOIs(false));
      });
  };

  const startJourney = () => {
    if (!startPoint || !endPoint) {
      alert("Both Origin and Destination must be set!");
      return;
    }
    setRoutingState({ loading: true, data: null, error: null });
    setSafetyPOIs({ police: [], cctv: [], lights: [] });

    // Pass timeOfDay modifier firmly to Backend Engine algorithms
    const url = `http://127.0.0.1:5000/safest-route?start_lat=${startPoint.lat}&start_lon=${startPoint.lng}&end_lat=${endPoint.lat}&end_lon=${endPoint.lng}&time_of_day=${timeOfDay}`;

    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setRoutingState({ loading: false, data: data, error: null });
        if (data.best_route && data.best_route.route.geometry.coordinates) {
          fetchSafetyPOIs(
            data.best_route.route.geometry.coordinates,
            timeOfDay,
          );
        }
      })
      .catch((err) => {
        setRoutingState({ loading: false, data: null, error: err.message });
      });
  };

  const cancelJourney = () => {
    setRoutingState({ loading: false, data: null, error: null });
    setEndPoint(null);
    setEndSearch("");
    setSafetyPOIs({ police: [], cctv: [], lights: [] });
  };

  const styleFeature = (feature) => {
    return {
      fillColor: feature.properties.Risk_Color || "gray",
      weight: 1,
      opacity: 0.4,
      color: "white",
      fillOpacity: 0.25,
    };
  };

  const onEachFeature = (feature, layer) => {
    layer.on({
      contextmenu: (e) => {
        if (routingState.loading) return;
        setEndPoint({ lat: e.latlng.lat, lng: e.latlng.lng });
        setEndSearch("Dropped Pin");
      },
      click: (e) => {
        if (routingState.loading) return;
        setEndPoint({ lat: e.latlng.lat, lng: e.latlng.lng });
        setEndSearch("Dropped Pin");
      },
    });

    if (feature.properties) {
      const { District, Risk_Level, Crime_Risk } = feature.properties;
      layer.bindPopup(`
          <h3 style="margin:0;">${District || "Unknown"}</h3>
          <p style="margin: 0; color: ${feature.properties.Risk_Color}">Risk: ${Risk_Level || "N/A"}</p>
          <p style="margin: 0;">Crimes: ${Crime_Risk || 0}</p>
      `);
    }
  };

  return (
    <div
      style={{
        position: "relative",
        height: "100vh",
        width: "100%",
        backgroundColor: "#e5e3df",
      }}
    >
      {/* AUTHENTICATION OVERLAY */}
      <div
        style={{
          position: "absolute",
          top: 20,
          right: 20,
          zIndex: 1000,
          display: "flex",
          alignItems: "center",
          gap: "10px",
        }}
      >
        {userName ? (
          <>
            <span
              style={{
                fontWeight: "bold",
                color: "#333",
                backgroundColor: "rgba(255,255,255,0.9)",
                padding: "10px 15px",
                borderRadius: "8px",
                boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
              }}
            >
              👋 Welcome, {userName.split("@")[0]}
            </span>
            <Link
              to="/setup-contact"
              style={{
                padding: "10px 18px",
                background: "white",
                border: "1px solid #ccc",
                borderRadius: "8px",
                textDecoration: "none",
                color: "#333",
                fontWeight: "bold",
                boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
              }}
            >
              Emergency Contacts
            </Link>
            <button
              onClick={handleLogout}
              style={{
                padding: "10px 18px",
                background: "#dc2626",
                border: "none",
                borderRadius: "8px",
                color: "white",
                fontWeight: "bold",
                cursor: "pointer",
                boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
              }}
            >
              Log Out
            </button>
          </>
        ) : (
          <>
            <Link
              to="/login"
              style={{
                padding: "10px 18px",
                background: "white",
                border: "1px solid #ccc",
                borderRadius: "8px",
                textDecoration: "none",
                color: "#333",
                fontWeight: "bold",
                boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
              }}
            >
              Log In
            </Link>
            <Link
              to="/register"
              style={{
                padding: "10px 18px",
                background: "#0056b3",
                border: "none",
                borderRadius: "8px",
                textDecoration: "none",
                color: "white",
                fontWeight: "bold",
                boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
              }}
            >
              Sign Up
            </Link>
          </>
        )}
      </div>

      {/* PROFESSIONAL START JOURNEY HUD OVERLAY */}
      {(!isMobile || mobileScreen === "navigate") && (
        <div
          style={{
            position: "absolute",
            top: 20,
            left: 20,
            zIndex: 1000,
            backgroundColor: "white",
            padding: "20px",
            borderRadius: "12px",
            boxShadow: "0 8px 16px rgba(0,0,0,0.15)",
            width: "350px",
            fontFamily: "sans-serif",
            maxHeight: isMobile ? "85vh" : "auto",
            overflow: "auto",
          }}
        >
          <h2 style={{ margin: "0 0 15px 0", color: "#333" }}>
            Safety Navigator{" "}
            <span style={{ fontSize: "12px", color: "#777" }}>(AI Edge)</span>
          </h2>

          {/* Origin Input */}
          <form
            onSubmit={handleStartSearch}
            style={{ display: "flex", gap: "8px", marginBottom: "10px" }}
          >
            <span style={{ fontSize: "18px" }}>🟢</span>
            <input
              type="text"
              placeholder="Origin (Start Location)"
              value={startSearch}
              onChange={(e) => setStartSearch(e.target.value)}
              style={{
                flex: 1,
                padding: "10px",
                border: "1px solid #ccc",
                borderRadius: "6px",
                fontSize: "14px",
              }}
              disabled={routingState.data != null}
            />
            <button
              type="submit"
              disabled={routingState.data != null}
              style={{
                padding: "0 10px",
                background: "#e9ecef",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
              }}
            >
              Set
            </button>
          </form>

          <div
            style={{ paddingLeft: "8px", color: "#999", margin: "2px 0 2px 0" }}
          >
            |
          </div>

          {/* Destination Input */}
          <form
            onSubmit={handleEndSearch}
            style={{ display: "flex", gap: "8px", marginBottom: "15px" }}
          >
            <span style={{ fontSize: "18px" }}>📍</span>
            <input
              type="text"
              placeholder="Destination (Click Map or Type)"
              value={endSearch}
              onChange={(e) => setEndSearch(e.target.value)}
              style={{
                flex: 1,
                padding: "10px",
                border: "1px solid #ccc",
                borderRadius: "6px",
                fontSize: "14px",
              }}
              disabled={routingState.data != null}
            />
            <button
              type="submit"
              disabled={routingState.data != null}
              style={{
                padding: "0 10px",
                background: "#e9ecef",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
              }}
            >
              Set
            </button>
          </form>

          {/* Dynamic Time of Travel Escalator */}
          <div
            style={{
              marginBottom: "20px",
              padding: "10px",
              backgroundColor: "#f8f9fa",
              borderRadius: "8px",
              border: "1px solid #dee2e6",
            }}
          >
            <label
              style={{
                display: "block",
                fontSize: "13px",
                fontWeight: "bold",
                color: "#495057",
                marginBottom: "8px",
              }}
            >
              ⏰ Travel Time Context
            </label>
            <div style={{ display: "flex", gap: "10px" }}>
              <label style={{ fontSize: "14px", cursor: "pointer" }}>
                <input
                  type="radio"
                  value="day"
                  checked={timeOfDay === "day"}
                  onChange={(e) => setTimeOfDay(e.target.value)}
                  disabled={routingState.data != null}
                  style={{ marginRight: "5px" }}
                />
                Day (Balanced)
              </label>
              <label style={{ fontSize: "14px", cursor: "pointer" }}>
                <input
                  type="radio"
                  value="night"
                  checked={timeOfDay === "night"}
                  onChange={(e) => setTimeOfDay(e.target.value)}
                  disabled={routingState.data != null}
                  style={{ marginRight: "5px" }}
                />
                Night (High-Risk)
              </label>
            </div>
            {timeOfDay === "night" && (
              <div
                style={{ fontSize: "11px", color: "#ef4444", marginTop: "6px" }}
              >
                * Night algorithm aggressively avoids unsafe zones & verifies
                streetlights.
              </div>
            )}
          </div>

          {/* Action Button */}
          {!routingState.data ? (
            <button
              onClick={startJourney}
              style={{
                width: "100%",
                padding: "14px",
                fontSize: "16px",
                fontWeight: "bold",
                backgroundColor: timeOfDay === "night" ? "#1e1b4b" : "#0056b3",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                opacity: !startPoint || !endPoint ? 0.6 : 1,
                transition: "0.2s",
              }}
            >
              {routingState.loading
                ? "Computing Safest Route..."
                : `Start ${timeOfDay === "night" ? "Night " : ""}Journey`}
            </button>
          ) : (
            <div
              style={{
                backgroundColor: "#f0fdf4",
                padding: "15px",
                borderRadius: "8px",
                border: "1px solid #bbf7d0",
              }}
            >
              <h3 style={{ margin: "0 0 10px 0", color: "#166534" }}>
                Navigation Active
              </h3>
              <p style={{ margin: "4px 0", fontSize: "14px" }}>
                <strong>Distance:</strong>{" "}
                {(routingState.data.best_route.distance / 1000).toFixed(1)} km
              </p>
              <p style={{ margin: "4px 0", fontSize: "14px" }}>
                <strong>Est. Time:</strong>{" "}
                {(routingState.data.best_route.duration / 60).toFixed(0)} mins
              </p>

              <div
                style={{
                  margin: "15px 0",
                  padding: "12px",
                  backgroundColor: "#e0f2fe",
                  borderRadius: "6px",
                  color: "#075985",
                  display: "flex",
                  flexDirection: "column",
                  gap: "5px",
                }}
              >
                <div
                  style={{
                    fontWeight: "bold",
                    borderBottom: "1px solid #bae6fd",
                    paddingBottom: "5px",
                    marginBottom: "5px",
                  }}
                >
                  🛡️ Infrastructure Scraped
                </div>
                {loadingPOIs ? (
                  <span>Scanning Route...</span>
                ) : (
                  <>
                    <span>
                      🚓 Police Stations: <b>{safetyPOIs.police.length}</b>
                    </span>
                    <span>
                      📷 CCTV Cameras: <b>{safetyPOIs.cctv.length}</b>
                    </span>
                    {timeOfDay === "night" && (
                      <span>
                        💡 Road Lights: <b>{safetyPOIs.lights.length}</b>
                      </span>
                    )}
                  </>
                )}
              </div>

              {/* Turn-by-Turn Navigation Directions */}
              {routingState.data.best_route.navigation_steps &&
                routingState.data.best_route.navigation_steps.length > 0 && (
                  <div
                    style={{
                      margin: "15px 0",
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        padding: "10px 12px",
                        backgroundColor: "#1e293b",
                        color: "white",
                        fontWeight: "bold",
                        fontSize: "13px",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      🧭 Turn-by-Turn Directions
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: "normal",
                          color: "#94a3b8",
                        }}
                      >
                        ({routingState.data.best_route.navigation_steps.length}{" "}
                        steps)
                      </span>
                    </div>
                    <div
                      style={{
                        maxHeight: "220px",
                        overflowY: "auto",
                        backgroundColor: "#fff",
                      }}
                    >
                      {routingState.data.best_route.navigation_steps.map(
                        (step, idx) => {
                          const getIcon = (type, mod) => {
                            if (type === "arrive") return "🏁";
                            if (type === "depart") return "🚩";
                            if (type === "roundabout" || type === "rotary")
                              return "🔄";
                            if (mod === "left") return "↰";
                            if (mod === "right") return "↱";
                            if (mod === "slight left") return "↖";
                            if (mod === "slight right") return "↗";
                            if (mod === "sharp left") return "⮢";
                            if (mod === "sharp right") return "⮣";
                            if (mod === "uturn") return "↩";
                            return "↑";
                          };
                          const icon = getIcon(
                            step.maneuver_type,
                            step.modifier,
                          );
                          const distText =
                            step.distance >= 1000
                              ? `${(step.distance / 1000).toFixed(1)} km`
                              : `${step.distance} m`;
                          const isLast = step.maneuver_type === "arrive";
                          return (
                            <div
                              key={idx}
                              style={{
                                display: "flex",
                                alignItems: "flex-start",
                                padding: "10px 12px",
                                borderBottom: "1px solid #f1f5f9",
                                backgroundColor: isLast
                                  ? "#f0fdf4"
                                  : idx % 2 === 0
                                    ? "#fafafa"
                                    : "#fff",
                                gap: "10px",
                                transition: "background-color 0.2s",
                              }}
                            >
                              <div
                                style={{
                                  fontSize: "22px",
                                  width: "36px",
                                  height: "36px",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  backgroundColor: isLast
                                    ? "#dcfce7"
                                    : "#f1f5f9",
                                  borderRadius: "8px",
                                  flexShrink: 0,
                                }}
                              >
                                {icon}
                              </div>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div
                                  style={{
                                    fontSize: "13px",
                                    fontWeight: "600",
                                    color: "#1e293b",
                                    lineHeight: "1.3",
                                  }}
                                >
                                  {step.instruction}
                                </div>
                                {!isLast && (
                                  <div
                                    style={{
                                      fontSize: "11px",
                                      color: "#64748b",
                                      marginTop: "3px",
                                    }}
                                  >
                                    {distText} · {Math.ceil(step.duration / 60)}{" "}
                                    min
                                  </div>
                                )}
                              </div>
                              <div
                                style={{
                                  fontSize: "11px",
                                  color: "#94a3b8",
                                  fontWeight: "bold",
                                  flexShrink: 0,
                                }}
                              >
                                {idx + 1}
                              </div>
                            </div>
                          );
                        },
                      )}
                    </div>
                  </div>
                )}

              <button
                onClick={cancelJourney}
                style={{
                  width: "100%",
                  padding: "12px",
                  fontSize: "15px",
                  fontWeight: "bold",
                  backgroundColor: "#ef4444",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                }}
              >
                Cancel Journey
              </button>
            </div>
          )}

          {routingState.error && (
            <div
              style={{ color: "#dc2626", marginTop: "10px", fontSize: "13px" }}
            >
              Error: {routingState.error}
            </div>
          )}

          {/* Area Crime Toggle */}
          <div
            style={{
              marginTop: "12px",
              padding: "10px",
              backgroundColor: "#f8f9fa",
              borderRadius: "8px",
              border: "1px solid #dee2e6",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span
              style={{ fontSize: "13px", fontWeight: "bold", color: "#495057" }}
            >
              📍 Area Crime Markers
            </span>
            <button
              onClick={() => setShowAreas(!showAreas)}
              style={{
                padding: "6px 14px",
                fontSize: "12px",
                fontWeight: "bold",
                backgroundColor: showAreas ? "#22c55e" : "#94a3b8",
                color: "white",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                transition: "0.2s",
              }}
            >
              {showAreas ? "ON" : "OFF"}
            </button>
          </div>
        </div>
      )}

      <MapContainer
        center={center}
        zoom={5}
        style={{
          height: "100%",
          width: "100%",
          marginBottom: isMobile ? "70px" : "0",
        }}
      >
        <TileLayer
          url={
            timeOfDay === "night"
              ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          }
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />

        <MapEvents
          setEndPoint={setEndPoint}
          routingLoading={routingState.loading}
          setEndSearch={setEndSearch}
        />
        <LocationFetcher
          setStartPoint={setStartPoint}
          setStartSearch={setStartSearch}
        />
        <MapFitter startPoint={startPoint} endPoint={endPoint} />

        {geoData && (
          <GeoJSON
            data={geoData}
            style={styleFeature}
            onEachFeature={onEachFeature}
          />
        )}

        {/* Area-Level Crime Circle Markers */}
        {showAreas &&
          areaData &&
          areaData.features &&
          areaData.features.map((feature, idx) => {
            const {
              Area,
              District,
              State,
              Crime_Total,
              Risk_Level,
              Risk_Color,
              Assault,
              Harassment,
              Rape,
              Road_Accidents,
              Risk_Score,
            } = feature.properties;
            const [lon, lat] = feature.geometry.coordinates;
            return (
              <Circle
                key={`area-${idx}`}
                center={[lat, lon]}
                radius={1500}
                pathOptions={{
                  fillColor: Risk_Color || "#999",
                  color: "#fff",
                  weight: 2,
                  opacity: 0.9,
                  fillOpacity: 0.7,
                }}
              >
                <Popup>
                  <div style={{ minWidth: "180px" }}>
                    <h3
                      style={{
                        margin: "0 0 6px 0",
                        fontSize: "15px",
                        borderBottom: "2px solid " + (Risk_Color || "#999"),
                        paddingBottom: "4px",
                      }}
                    >
                      {Area}
                    </h3>
                    <p
                      style={{
                        margin: "2px 0",
                        fontSize: "12px",
                        color: "#666",
                      }}
                    >
                      {District}, {State}
                    </p>
                    <p
                      style={{
                        margin: "6px 0 2px 0",
                        fontSize: "13px",
                        fontWeight: "bold",
                        color: Risk_Color,
                      }}
                    >
                      Risk: {Risk_Level} ({((Risk_Score || 0) * 100).toFixed(0)}
                      %)
                    </p>
                    <div
                      style={{
                        fontSize: "12px",
                        marginTop: "6px",
                        lineHeight: "1.6",
                      }}
                    >
                      <div>
                        ⚔️ Assault: <b>{Assault}</b>
                      </div>
                      <div>
                        🚫 Harassment: <b>{Harassment}</b>
                      </div>
                      <div>
                        ⚠️ Rape: <b>{Rape}</b>
                      </div>
                      <div>
                        🚗 Road Accidents: <b>{Road_Accidents}</b>
                      </div>
                      <div
                        style={{
                          borderTop: "1px solid #eee",
                          marginTop: "4px",
                          paddingTop: "4px",
                          fontWeight: "bold",
                        }}
                      >
                        Total Crimes: {Crime_Total}
                      </div>
                    </div>
                  </div>
                </Popup>
              </Circle>
            );
          })}

        {startPoint && (
          <Marker position={startPoint} icon={startIcon}>
            <Popup>
              <b>Origin</b>
              <br />
              {startSearch}
            </Popup>
          </Marker>
        )}

        {endPoint && (
          <Marker position={endPoint}>
            <Popup>
              <b>Destination</b>
              <br />
              {endSearch}
            </Popup>
          </Marker>
        )}

        {routingState.data && routingState.data.best_route && (
          <GeoJSON
            key={Date.now()}
            data={routingState.data.best_route.route.geometry}
            style={{
              color: timeOfDay === "night" ? "#3b82f6" : "#007bff",
              weight: 6,
              opacity: 0.9,
            }}
          />
        )}

        {safetyPOIs.police.map((station, i) => (
          <Marker
            key={`p-${station.id || i}`}
            position={[station.lat, station.lon]}
            icon={policeIcon}
          >
            <Popup>
              <b>🚓 Police Base</b>
              <br />
              {station.tags?.name || "Active"}
            </Popup>
          </Marker>
        ))}

        {safetyPOIs.cctv.map((cam, i) => (
          <Marker
            key={`c-${cam.id || i}`}
            position={[cam.lat, cam.lon]}
            icon={cctvIcon}
          >
            <Popup>
              <b>📷 CCTV Coverage</b>
              <br />
              Surveillance Zone Active
            </Popup>
          </Marker>
        ))}

        {safetyPOIs.lights.map((lamp, i) => (
          <Marker
            key={`l-${lamp.id || i}`}
            position={[lamp.lat, lamp.lon]}
            icon={lightIcon}
          >
            <Popup>
              <b>💡 Street Light</b>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* EMERGENCY SOS BUTTON */}
      <button
        onClick={triggerSOS}
        style={{
          position: "absolute",
          bottom: "40px",
          right: "40px",
          zIndex: 1000,
          backgroundColor: "#dc2626",
          color: "white",
          width: "90px",
          height: "90px",
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "28px",
          fontWeight: "bold",
          border: "4px solid white",
          boxShadow: "0 0 25px rgba(220, 38, 38, 0.8)",
          cursor: "pointer",
          transition: "transform 0.1s ease",
        }}
        onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.9)")}
        onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
        onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
      >
        SOS
      </button>

      {/* SOS CONFIRMATION MODAL */}
      {sosConfirmModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0, 0, 0, 0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9998,
            padding: "16px",
          }}
        >
          <div
            style={{
              backgroundColor: "white",
              borderRadius: "16px",
              padding: "24px",
              maxWidth: "380px",
              width: "100%",
              boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
              fontFamily: "sans-serif",
              animation: "slideUp 0.3s ease-out",
            }}
          >
            {/* Warning Header */}
            <div
              style={{
                backgroundColor: "#fef3c7",
                padding: "16px",
                borderRadius: "12px",
                marginBottom: "16px",
                border: "2px solid #fbbf24",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "48px", marginBottom: "8px" }}>⚠️</div>
              <h2
                style={{
                  margin: "0 0 8px 0",
                  color: "#92400e",
                  fontSize: "20px",
                }}
              >
                CONFIRM SOS ALERT
              </h2>
              <p
                style={{
                  margin: "0",
                  color: "#b45309",
                  fontSize: "14px",
                  fontWeight: "500",
                }}
              >
                Are you sure you want to send an emergency alert to your
                contacts?
              </p>
            </div>

            {/* Info Text */}
            <div
              style={{
                backgroundColor: "#f0fdf4",
                padding: "14px",
                borderRadius: "8px",
                marginBottom: "16px",
                border: "1px solid #bbf7d0",
                fontSize: "13px",
                color: "#166534",
                lineHeight: "1.6",
              }}
            >
              Your location and emergency details will be sent to your emergency
              contacts via email and Telegram.
            </div>

            {/* Action Buttons */}
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={() => setSosConfirmModal(false)}
                style={{
                  flex: 1,
                  padding: "12px",
                  backgroundColor: "#e5e7eb",
                  color: "#374151",
                  border: "none",
                  borderRadius: "8px",
                  fontWeight: "bold",
                  cursor: "pointer",
                  fontSize: "14px",
                  transition: "background 0.2s",
                }}
                onMouseEnter={(e) =>
                  (e.target.style.backgroundColor = "#d1d5db")
                }
                onMouseLeave={(e) =>
                  (e.target.style.backgroundColor = "#e5e7eb")
                }
              >
                Cancel
              </button>
              <button
                onClick={confirmSOS}
                style={{
                  flex: 1,
                  padding: "12px",
                  backgroundColor: "#dc2626",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  fontWeight: "bold",
                  cursor: "pointer",
                  fontSize: "14px",
                  transition: "background 0.2s",
                }}
                onMouseEnter={(e) =>
                  (e.target.style.backgroundColor = "#b91c1c")
                }
                onMouseLeave={(e) =>
                  (e.target.style.backgroundColor = "#dc2626")
                }
              >
                🚨 Send SOS
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SOS ALERT POPUP MODAL */}
      {sosAlertModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0, 0, 0, 0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "16px",
          }}
        >
          <div
            style={{
              backgroundColor: "white",
              borderRadius: "16px",
              padding: "24px",
              maxWidth: "420px",
              width: "100%",
              boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
              fontFamily: "sans-serif",
              animation: "slideUp 0.3s ease-out",
            }}
          >
            {sosAlertModal.success ? (
              <>
                {/* Success State */}
                <div
                  style={{
                    backgroundColor: "#dcfce7",
                    padding: "16px",
                    borderRadius: "12px",
                    marginBottom: "16px",
                    border: "2px solid #22c55e",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: "48px", marginBottom: "8px" }}>
                    🚨
                  </div>
                  <h2
                    style={{
                      margin: "0 0 8px 0",
                      color: "#166534",
                      fontSize: "20px",
                    }}
                  >
                    SOS ALERT SENT!
                  </h2>
                  <p
                    style={{
                      margin: "0",
                      color: "#166534",
                      fontSize: "14px",
                      fontWeight: "500",
                    }}
                  >
                    Emergency contacts have been notified
                  </p>
                </div>

                {/* Details */}
                <div
                  style={{
                    backgroundColor: "#f9fafb",
                    padding: "16px",
                    borderRadius: "8px",
                    marginBottom: "16px",
                    border: "1px solid #e5e7eb",
                  }}
                >
                  <div style={{ marginBottom: "14px" }}>
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#9ca3af",
                        fontWeight: "600",
                        marginBottom: "4px",
                      }}
                    >
                      📧 EMAIL ALERTS
                    </div>
                    <div
                      style={{
                        fontSize: "16px",
                        fontWeight: "bold",
                        color: "#059669",
                      }}
                    >
                      {sosAlertModal.emailSent} sent
                    </div>
                    {sosAlertModal.emailFailed > 0 && (
                      <div
                        style={{
                          fontSize: "12px",
                          color: "#dc2626",
                          marginTop: "4px",
                        }}
                      >
                        {sosAlertModal.emailFailed} failed
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      borderTop: "1px solid #e5e7eb",
                      paddingTop: "12px",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#9ca3af",
                        fontWeight: "600",
                        marginBottom: "4px",
                      }}
                    >
                      📱 TELEGRAM
                    </div>
                    <div
                      style={{
                        fontSize: "16px",
                        fontWeight: "bold",
                        color:
                          sosAlertModal.telegramSent > 0
                            ? "#059669"
                            : "#dc2626",
                      }}
                    >
                      {sosAlertModal.telegramSent > 0 ? "✓ Sent" : "✗ Failed"}
                    </div>
                  </div>
                </div>

                {/* Location & ID */}
                <div
                  style={{
                    backgroundColor: "#eff6ff",
                    padding: "14px",
                    borderRadius: "8px",
                    marginBottom: "16px",
                    border: "1px solid #bfdbfe",
                  }}
                >
                  <div
                    style={{
                      fontSize: "12px",
                      color: "#1e40af",
                      fontWeight: "600",
                      marginBottom: "8px",
                    }}
                  >
                    📍 LOCATION
                  </div>
                  <div
                    style={{
                      fontSize: "13px",
                      color: "#1e40af",
                      marginBottom: "8px",
                      fontFamily: "monospace",
                    }}
                  >
                    {sosAlertModal.location}
                  </div>
                  <a
                    href={sosAlertModal.googleMapsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "inline-block",
                      backgroundColor: "#10b981",
                      color: "white",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      textDecoration: "none",
                      fontSize: "12px",
                      fontWeight: "bold",
                    }}
                  >
                    View on Google Maps
                  </a>

                  <div
                    style={{
                      fontSize: "12px",
                      color: "#9ca3af",
                      fontWeight: "600",
                      marginTop: "12px",
                      marginBottom: "4px",
                    }}
                  >
                    🆔 ALERT ID
                  </div>
                  <div
                    style={{
                      fontSize: "12px",
                      color: "#6b7280",
                      fontFamily: "monospace",
                      wordBreak: "break-all",
                    }}
                  >
                    {sosAlertModal.alertId}
                  </div>
                </div>

                {/* Action Buttons */}
                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    onClick={() => setSosAlertModal(null)}
                    style={{
                      flex: 1,
                      padding: "12px",
                      backgroundColor: "#e5e7eb",
                      color: "#374151",
                      border: "none",
                      borderRadius: "8px",
                      fontWeight: "bold",
                      cursor: "pointer",
                      fontSize: "14px",
                    }}
                  >
                    Close
                  </button>
                  <button
                    onClick={() => {
                      navigator
                        .share({
                          title: "Emergency Alert",
                          text: `SOS Alert ID: ${sosAlertModal.alertId}\nLocation: ${sosAlertModal.location}`,
                          url: sosAlertModal.googleMapsLink,
                        })
                        .catch(() => {
                          // Share API not supported, copy to clipboard
                          navigator.clipboard.writeText(
                            `Emergency SOS\nAlert ID: ${sosAlertModal.alertId}\nLocation: ${sosAlertModal.googleMapsLink}`,
                          );
                          alert("Alert details copied to clipboard!");
                        });
                    }}
                    style={{
                      flex: 1,
                      padding: "12px",
                      backgroundColor: "#3b82f6",
                      color: "white",
                      border: "none",
                      borderRadius: "8px",
                      fontWeight: "bold",
                      cursor: "pointer",
                      fontSize: "14px",
                    }}
                  >
                    Share
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Error State */}
                <div
                  style={{
                    backgroundColor: "#fee2e2",
                    padding: "16px",
                    borderRadius: "12px",
                    marginBottom: "16px",
                    border: "2px solid #ef4444",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: "48px", marginBottom: "8px" }}>
                    ❌
                  </div>
                  <h2
                    style={{
                      margin: "0 0 8px 0",
                      color: "#7f1d1d",
                      fontSize: "20px",
                    }}
                  >
                    SOS FAILED
                  </h2>
                  <p
                    style={{ margin: "0", color: "#991b1b", fontSize: "14px" }}
                  >
                    {sosAlertModal.error}
                  </p>
                </div>

                {/* Action Button */}
                <button
                  onClick={() => setSosAlertModal(null)}
                  style={{
                    width: "100%",
                    padding: "12px",
                    backgroundColor: "#ef4444",
                    color: "white",
                    border: "none",
                    borderRadius: "8px",
                    fontWeight: "bold",
                    cursor: "pointer",
                    fontSize: "14px",
                  }}
                >
                  OK
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* MOBILE BOTTOM NAVIGATION */}
      {isMobile && (
        <div
          style={{
            position: "fixed",
            bottom: 0,
            left: 0,
            right: 0,
            height: "70px",
            backgroundColor: "white",
            borderTop: "2px solid #e5e7eb",
            display: "flex",
            justifyContent: "space-around",
            alignItems: "center",
            zIndex: 998,
            boxShadow: "0 -4px 12px rgba(0,0,0,0.1)",
          }}
        >
          {/* Map Button */}
          <button
            onClick={() => setMobileScreen("map")}
            style={{
              flex: 1,
              height: "100%",
              border: "none",
              background: mobileScreen === "map" ? "#dbeafe" : "white",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "4px",
              fontSize: "12px",
              fontWeight: mobileScreen === "map" ? "600" : "500",
              color: mobileScreen === "map" ? "#0369a1" : "#666",
            }}
          >
            <span style={{ fontSize: "20px" }}>🗺️</span>
            <span>Map</span>
          </button>

          {/* Navigate Button */}
          <button
            onClick={() => setMobileScreen("navigate")}
            style={{
              flex: 1,
              height: "100%",
              border: "none",
              background: mobileScreen === "navigate" ? "#dbeafe" : "white",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "4px",
              fontSize: "12px",
              fontWeight: mobileScreen === "navigate" ? "600" : "500",
              color: mobileScreen === "navigate" ? "#0369a1" : "#666",
            }}
          >
            <span style={{ fontSize: "20px" }}>🧭</span>
            <span>Navigate</span>
          </button>

          {/* Results Button */}
          <button
            onClick={() => setMobileScreen("results")}
            disabled={!routingState.data}
            style={{
              flex: 1,
              height: "100%",
              border: "none",
              background: mobileScreen === "results" ? "#dbeafe" : "white",
              cursor: routingState.data ? "pointer" : "not-allowed",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "4px",
              fontSize: "12px",
              fontWeight: mobileScreen === "results" ? "600" : "500",
              color: mobileScreen === "results" ? "#0369a1" : "#ccc",
              opacity: routingState.data ? 1 : 0.5,
            }}
          >
            <span style={{ fontSize: "20px" }}>📊</span>
            <span>Results</span>
          </button>

          {/* Contacts Button */}
          <button
            onClick={() => setMobileScreen("contacts")}
            style={{
              flex: 1,
              height: "100%",
              border: "none",
              background: mobileScreen === "contacts" ? "#dbeafe" : "white",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "4px",
              fontSize: "12px",
              fontWeight: mobileScreen === "contacts" ? "600" : "500",
              color: mobileScreen === "contacts" ? "#0369a1" : "#666",
            }}
          >
            <span style={{ fontSize: "20px" }}>👥</span>
            <span>Contacts</span>
          </button>
        </div>
      )}

      {/* RESULTS PANEL for MOBILE */}
      {isMobile && mobileScreen === "results" && routingState.data && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 70,
            backgroundColor: "white",
            zIndex: 1001,
            overflow: "auto",
            padding: "16px",
            fontFamily: "sans-serif",
          }}
        >
          <button
            onClick={() => setMobileScreen("map")}
            style={{
              marginBottom: "12px",
              padding: "8px 12px",
              background: "#e5e7eb",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            ← Back to Map
          </button>

          <div
            style={{
              background: "#f0fdf4",
              padding: "14px",
              borderRadius: "8px",
              border: "1px solid #bbf7d0",
              marginBottom: "12px",
            }}
          >
            <h3
              style={{
                margin: "0 0 10px 0",
                color: "#166534",
                fontSize: "16px",
              }}
            >
              Navigation Active
            </h3>
            <p style={{ margin: "8px 0", fontSize: "14px" }}>
              <strong>Distance:</strong>{" "}
              {(routingState.data.best_route.distance / 1000).toFixed(1)} km
            </p>
            <p style={{ margin: "8px 0", fontSize: "14px" }}>
              <strong>Est. Time:</strong>{" "}
              {(routingState.data.best_route.duration / 60).toFixed(0)} mins
            </p>

            <div
              style={{
                margin: "12px 0",
                padding: "12px",
                backgroundColor: "#e0f2fe",
                borderRadius: "6px",
                color: "#075985",
              }}
            >
              <div style={{ fontWeight: "bold", marginBottom: "8px" }}>
                🛡️ Infrastructure
              </div>
              {loadingPOIs ? (
                <span style={{ fontSize: "14px" }}>Scanning Route...</span>
              ) : (
                <>
                  <div style={{ fontSize: "14px", margin: "6px 0" }}>
                    🚓 Police: {safetyPOIs.police.length}
                  </div>
                  <div style={{ fontSize: "14px", margin: "6px 0" }}>
                    📷 CCTV: {safetyPOIs.cctv.length}
                  </div>
                  <div style={{ fontSize: "14px", margin: "6px 0" }}>
                    💡 Lights: {safetyPOIs.lights.length}
                  </div>
                </>
              )}
            </div>
          </div>

          <button
            onClick={cancelJourney}
            style={{
              width: "100%",
              padding: "14px",
              fontSize: "15px",
              fontWeight: "bold",
              backgroundColor: "#ef4444",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              marginTop: "12px",
            }}
          >
            Cancel Journey
          </button>
        </div>
      )}

      {/* CONTACTS PANEL for MOBILE */}
      {isMobile && mobileScreen === "contacts" && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 70,
            backgroundColor: "white",
            zIndex: 1001,
            overflow: "auto",
            padding: "16px",
            fontFamily: "sans-serif",
          }}
        >
          <button
            onClick={() => setMobileScreen("map")}
            style={{
              marginBottom: "12px",
              padding: "8px 12px",
              background: "#e5e7eb",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            ← Back to Map
          </button>

          <h3
            style={{
              margin: "0 0 14px 0",
              fontSize: "16px",
              fontWeight: "600",
            }}
          >
            👥 Emergency Contacts
          </h3>
          <p style={{ color: "#666", fontSize: "13px", marginBottom: "12px" }}>
            Manage your emergency contact list. Go to Setup Contacts page to
            add/edit contacts.
          </p>

          <Link
            to="/setup-contact"
            style={{
              display: "block",
              padding: "14px",
              backgroundColor: "#0369a1",
              color: "white",
              textAlign: "center",
              borderRadius: "6px",
              textDecoration: "none",
              fontWeight: "bold",
              marginBottom: "16px",
            }}
          >
            ⚙️ Manage Contacts
          </Link>

          <div>
            {(() => {
              const contacts = JSON.parse(
                localStorage.getItem("emergencyContacts") || "[]",
              );
              if (contacts.length === 0) {
                return (
                  <p
                    style={{
                      color: "#999",
                      textAlign: "center",
                      fontSize: "14px",
                    }}
                  >
                    No contacts added yet
                  </p>
                );
              }
              return contacts.map((contact, idx) => (
                <div
                  key={contact.id}
                  style={{
                    padding: "12px",
                    background: "#f9fafb",
                    borderRadius: "6px",
                    marginBottom: "8px",
                    border: "1px solid #e5e7eb",
                  }}
                >
                  <strong style={{ fontSize: "14px" }}>
                    {idx + 1}. {contact.name}
                  </strong>
                  <p
                    style={{
                      margin: "4px 0 0 0",
                      fontSize: "13px",
                      color: "#666",
                    }}
                  >
                    {contact.email || contact.phone}
                  </p>
                </div>
              ));
            })()}
          </div>
        </div>
      )}
    </div>
  );
}

export default MapView;
