import React, { useState, useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  GeoJSON,
  Marker,
  Popup,
  useMapEvents,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { RouteForm } from './RouteForm';
import { RouteResults } from './RouteResults';
import { SafetyPOIMarkers } from './SafetyPOIMarkers';
import { SOSModal } from './SOSModal';
import { useRoute } from '../hooks/useRoute';
import { useMap as useMapHook } from '../hooks/useMap';
import { useOfflineData } from '../hooks/useOfflineData';

// Fix default Leaflet icons
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

const startIcon = L.icon({
  iconUrl:
    'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const center = [20.5937, 78.9629];

// Sub-component for map interaction
function MapEvents({
  setEndPoint,
  routingLoading,
  setEndSearch,
}: {
  setEndPoint: (point: { lat: number; lng: number }) => void;
  routingLoading: boolean;
  setEndSearch: (search: string) => void;
}) {
  useMapEvents({
    contextmenu(e) {
      if (routingLoading) return;
      setEndPoint({ lat: e.latlng.lat, lng: e.latlng.lng });
      setEndSearch('Dropped Pin');
    },
    click(e) {
      if (routingLoading) return;
      setEndPoint({ lat: e.latlng.lat, lng: e.latlng.lng });
      setEndSearch('Dropped Pin');
    },
  });
  return null;
}

// Sub-component for geolocation
function LocationFetcher({
  setStartPoint,
  setStartSearch,
}: {
  setStartPoint: (point: { lat: number; lng: number }) => void;
  setStartSearch: (search: string) => void;
}) {
  const map = useMap();
  useEffect(() => {
    map.locate({ setView: true, maxZoom: 10 });
    map.on('locationfound', (e: any) => {
      setStartPoint({ lat: e.latlng.lat, lng: e.latlng.lng });
      setStartSearch('My Local Position (GPS)');
      map.flyTo(e.latlng, 10, { duration: 1.5 });
    });
  }, [map, setStartPoint, setStartSearch]);
  return null;
}

// Sub-component for map fitting
function MapFitter({
  startPoint,
  endPoint,
}: {
  startPoint: { lat: number; lng: number } | null;
  endPoint: { lat: number; lng: number } | null;
}) {
  const map = useMap();
  useEffect(() => {
    if (startPoint && endPoint) {
      map.fitBounds(
        [
          [startPoint.lat, startPoint.lng],
          [endPoint.lat, endPoint.lng],
        ],
        { padding: [50, 50], maxZoom: 12 }
      );
    }
  }, [startPoint, endPoint, map]);
  return null;
}

export function MapContainer_Component() {
  const [startPoint, setStartPoint] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [endPoint, setEndPoint] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [startSearch, setStartSearch] = useState('');
  const [endSearch, setEndSearch] = useState('');
  const [timeOfDay, setTimeOfDay] = useState<'day' | 'night'>('day');
  const [sosModalOpen, setSosModalOpen] = useState(false);

  const { geoData, loading: geoLoading } = useOfflineData();
  const { routingState, safetyPOIs, loadingPOIs, startJourney, cancelJourney } =
    useRoute(startPoint, endPoint, timeOfDay);
  const { geocode, styleFeature, getPopup } = useMapHook();

  const handleStartSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startSearch) return;
    try {
      const point = await geocode(startSearch);
      setStartPoint(point);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleEndSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!endSearch) return;
    try {
      const point = await geocode(endSearch);
      setEndPoint(point);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const onEachFeature = (feature: any, layer: any) => {
    layer.on({
      contextmenu: (e: any) => {
        if (routingState.loading) return;
        setEndPoint({ lat: e.latlng.lat, lng: e.latlng.lng });
        setEndSearch('Dropped Pin');
      },
      click: (e: any) => {
        if (routingState.loading) return;
        setEndPoint({ lat: e.latlng.lat, lng: e.latlng.lng });
        setEndSearch('Dropped Pin');
      },
    });

    if (feature.properties) {
      layer.bindPopup(getPopup(feature));
    }
  };

  return (
    <div
      style={{
        position: 'relative',
        height: '100vh',
        width: '100%',
        backgroundColor: '#e5e3df',
      }}
    >
      {/* SOS Button */}
      <button
        onClick={() => setSosModalOpen(true)}
        style={{
          position: 'absolute',
          bottom: 20,
          right: 20,
          zIndex: 999,
          backgroundColor: '#dc2626',
          color: 'white',
          padding: '12px 16px',
          borderRadius: '8px',
          border: 'none',
          fontWeight: 'bold',
          fontSize: '16px',
          cursor: 'pointer',
          boxShadow: '0 4px 12px rgba(220, 38, 38, 0.4)',
          transition: 'transform 0.2s, box-shadow 0.2s',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}
        onMouseEnter={(e) => {
          e.target.style.transform = 'scale(1.05)';
          e.target.style.boxShadow = '0 6px 16px rgba(220, 38, 38, 0.6)';
        }}
        onMouseLeave={(e) => {
          e.target.style.transform = 'scale(1)';
          e.target.style.boxShadow = '0 4px 12px rgba(220, 38, 38, 0.4)';
        }}
      >
        🆘 SOS
      </button>

      {/* SOS Modal */}
      <SOSModal
        location={startPoint}
        isOpen={sosModalOpen}
        onClose={() => setSosModalOpen(false)}
      />

      {/* Form or Results */}
      {!routingState.data ? (
        <RouteForm
          startPoint={startPoint}
          endPoint={endPoint}
          startSearch={startSearch}
          endSearch={endSearch}
          timeOfDay={timeOfDay}
          onStartChange={setStartSearch}
          onEndChange={setEndSearch}
          onTimeOfDayChange={setTimeOfDay}
          onStartSubmit={handleStartSearch}
          onEndSubmit={handleEndSearch}
          onFindRoute={startJourney}
          isLoading={routingState.loading}
          hasActiveRoute={routingState.data != null}
        />
      ) : (
        <RouteResults
          routingData={routingState.data}
          safetyPOIs={safetyPOIs}
          loadingPOIs={loadingPOIs}
          timeOfDay={timeOfDay}
          onCancel={cancelJourney}
        />
      )}

      {/* Error display */}
      {routingState.error && (
        <div
          style={{
            position: 'absolute',
            bottom: 20,
            left: 20,
            zIndex: 1000,
            backgroundColor: '#fee2e2',
            color: '#dc2626',
            padding: '12px 16px',
            borderRadius: '6px',
            fontSize: '14px',
            border: '1px solid #fecaca',
          }}
        >
          Error: {routingState.error}
        </div>
      )}

      <MapContainer center={center} zoom={5} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          url={
            timeOfDay === 'night'
              ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
              : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'
          }
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />

        <MapEvents
          setEndPoint={setEndPoint}
          routingLoading={routingState.loading}
          setEndSearch={setEndSearch}
        />
        <LocationFetcher setStartPoint={setStartPoint} setStartSearch={setStartSearch} />
        <MapFitter startPoint={startPoint} endPoint={endPoint} />

        {geoData && (
          <GeoJSON data={geoData} style={styleFeature} onEachFeature={onEachFeature} />
        )}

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

        {/* Route polyline */}
        {routingState.data && routingState.data.best_route && (
          <GeoJSON
            key={Date.now()}
            data={routingState.data.best_route.route.geometry}
            style={{
              color: timeOfDay === 'night' ? '#3b82f6' : '#007bff',
              weight: 6,
              opacity: 0.9,
            }}
          />
        )}

        {/* Safety POI markers */}
        <SafetyPOIMarkers safetyPOIs={safetyPOIs} timeOfDay={timeOfDay} />
      </MapContainer>
    </div>
  );
}

export default MapContainer_Component;
