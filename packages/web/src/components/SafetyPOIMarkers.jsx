import React, { useMemo } from 'react';
import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';

const createEmojiIcon = (emoji: string) => {
  return L.divIcon({
    html: `<div style="font-size: 18px; background: white; border-radius: 50%; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 5px rgba(0,0,0,0.3); border: 2px solid #ccc;">${emoji}</div>`,
    className: 'custom-emoji-icon',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15],
  });
};

const policeIcon = createEmojiIcon('🚓');
const cctvIcon = createEmojiIcon('📷');
const lightIcon = createEmojiIcon('💡');

interface SafetyPOIMarkersProps {
  safetyPOIs: {
    police: any[];
    cctv: any[];
    lights: any[];
  };
  timeOfDay: 'day' | 'night';
}

export function SafetyPOIMarkers({
  safetyPOIs,
  timeOfDay,
}: SafetyPOIMarkersProps) {
  // Only show lights during night mode
  const visibleLights = useMemo(
    () => (timeOfDay === 'night' ? safetyPOIs.lights : []),
    [safetyPOIs.lights, timeOfDay]
  );

  return (
    <>
      {/* Police stations */}
      {safetyPOIs.police.map((station, i) => (
        <Marker
          key={`p-${station.id || i}`}
          position={[station.lat, station.lon]}
          icon={policeIcon}
        >
          <Popup>
            <b>🚓 Police Base</b>
            <br />
            {station.tags?.name || 'Active'}
          </Popup>
        </Marker>
      ))}

      {/* CCTV cameras */}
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

      {/* Street lights (night mode only) */}
      {visibleLights.map((lamp, i) => (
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
    </>
  );
}
