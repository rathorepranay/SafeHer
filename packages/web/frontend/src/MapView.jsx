import React, { useState, useEffect } from "react";
import { MapContainer, TileLayer, GeoJSON, Marker, Popup, useMapEvents, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet Default Icons
import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

const createEmojiIcon = (emoji) => {
  return L.divIcon({
    html: `<div style="font-size: 18px; background: white; border-radius: 50%; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 5px rgba(0,0,0,0.3); border: 2px solid #ccc;">${emoji}</div>`,
    className: 'custom-emoji-icon',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15]
  });
};

const policeIcon = createEmojiIcon('🚓');
const cctvIcon = createEmojiIcon('📷');
const lightIcon = createEmojiIcon('💡');

const startIcon = L.icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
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
      map.fitBounds([
        [startPoint.lat, startPoint.lng],
        [endPoint.lat, endPoint.lng]
      ], { padding: [50, 50], maxZoom: 12 });
    }
  }, [startPoint, endPoint, map]);
  return null;
}

function LocationFetcher({ setStartPoint, setStartSearch }) {
  const map = useMap();
  useEffect(() => {
    map.locate({ setView: true, maxZoom: 10 });
    map.on('locationfound', (e) => {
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
    }
  });
  return null;
}

function MapView() {
  const [geoData, setGeoData] = useState(null);
  
  // Dual Explicit Mapping System 
  const [startPoint, setStartPoint] = useState(null);
  const [endPoint, setEndPoint] = useState(null);
  
  // Frontend Text Overlays & Toggles
  const [startSearch, setStartSearch] = useState("");
  const [endSearch, setEndSearch] = useState("");
  const [timeOfDay, setTimeOfDay] = useState("day"); // 'day' or 'night'
  
  const [routingState, setRoutingState] = useState({ loading: false, data: null, error: null });
  
  // POI Trackers
  const [safetyPOIs, setSafetyPOIs] = useState({ police: [], cctv: [], lights: [] });
  const [loadingPOIs, setLoadingPOIs] = useState(false);

  useEffect(() => {
    fetch("http://127.0.0.1:5000/crime-map")
      .then(res => res.json())
      .then(setGeoData)
      .catch(console.error);
  }, []);

  const geocode = async (query) => {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)},India&limit=1`);
    const data = await res.json();
    if (data && data.length > 0) {
      return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
    }
    throw new Error("Location not found in India");
  };

  const handleStartSearch = (e) => {
    e.preventDefault();
    if (!startSearch) return;
    geocode(startSearch).then(setStartPoint).catch(err => alert(err.message));
  };

  const handleEndSearch = (e) => {
    e.preventDefault();
    if (!endSearch) return;
    geocode(endSearch).then(setEndPoint).catch(err => alert(err.message));
  };

  const fetchSafetyPOIs = (routeCoords, activeTimeOfDay) => {
    if (!routeCoords || routeCoords.length === 0) return;
    setLoadingPOIs(true);

    const lats = routeCoords.map(c => c[1]);
    const lngs = routeCoords.map(c => c[0]);
    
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
        if (includeLights && activeTimeOfDay === 'night') {
            query += `nwr["highway"="street_lamp"](${south},${west},${north},${east});`;
        }
        query += `);out center;`;

        return fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`)
          .then(res => {
              if (!res.ok) throw new Error("Overpass Density Timeout");
              return res.json();
          });
    };

    executeOverpass(true)
      .then(data => {
        const elements = data.elements || [];
        
        // Normalize coordinates since ways/relations use element.center while nodes use element.lat
        const police = elements
          .filter(e => e.tags?.amenity === 'police')
          .map(e => ({ id: e.id, lat: e.lat || e.center?.lat, lon: e.lon || e.center?.lon, tags: e.tags }));
          
        const cctv = elements
          .filter(e => e.tags?.man_made === 'surveillance' || e.tags?.['surveillance:type'])
          .map(e => ({ id: e.id, lat: e.lat || e.center?.lat, lon: e.lon || e.center?.lon, tags: e.tags }));
          
        const lights = elements
          .filter(e => e.tags?.highway === 'street_lamp')
          .map(e => ({ id: e.id, lat: e.lat || e.center?.lat, lon: e.lon || e.center?.lon, tags: e.tags }));
        
        setSafetyPOIs({ police, cctv, lights });
        setLoadingPOIs(false);
      })
      .catch((err) => {
        console.warn("Overpass Streetlamp Timeout. Executing self-healing fallback...", err);
        // Fallback: Strip the lights to salvage the police and CCTV arrays globally
        executeOverpass(false)
          .then(data => {
              const elements = data.elements || [];
              const police = elements
                .filter(e => e.tags?.amenity === 'police')
                .map(e => ({ id: e.id, lat: e.lat || e.center?.lat, lon: e.lon || e.center?.lon, tags: e.tags }));
              const cctv = elements
                .filter(e => e.tags?.man_made === 'surveillance' || e.tags?.['surveillance:type'])
                .map(e => ({ id: e.id, lat: e.lat || e.center?.lat, lon: e.lon || e.center?.lon, tags: e.tags }));
                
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
      .then(res => res.json())
      .then(data => {
        if (data.error) throw new Error(data.error);
        setRoutingState({ loading: false, data: data, error: null });
        if (data.best_route && data.best_route.route.geometry.coordinates) {
             fetchSafetyPOIs(data.best_route.route.geometry.coordinates, timeOfDay);
        }
      })
      .catch(err => {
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
      }
    });

    if (feature.properties) {
      const { District, Risk_Level, Crime_Risk } = feature.properties;
      layer.bindPopup(`
          <h3 style="margin:0;">${District || "Unknown"}</h3>
          <p style="margin: 0; color: ${feature.properties.Risk_Color}">Risk: ${Risk_Level || 'N/A'}</p>
          <p style="margin: 0;">Crimes: ${Crime_Risk || 0}</p>
      `);
    }
  };

  return (
    <div style={{ position: "relative", height: "100vh", width: "100%", backgroundColor: '#e5e3df' }}>
      
      {/* PROFESSIONAL START JOURNEY HUD OVERLAY */}
      <div style={{ position: 'absolute', top: 20, left: 20, zIndex: 1000, backgroundColor: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 8px 16px rgba(0,0,0,0.15)', width: '350px', fontFamily: 'sans-serif' }}>
        <h2 style={{ margin: '0 0 15px 0', color: '#333' }}>Safety Navigator <span style={{fontSize:'12px', color:'#777'}}>(AI Edge)</span></h2>
        
        {/* Origin Input */}
        <form onSubmit={handleStartSearch} style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
            <span style={{ fontSize: '18px' }}>🟢</span>
            <input 
              type="text" 
              placeholder="Origin (Start Location)" 
              value={startSearch}
              onChange={(e) => setStartSearch(e.target.value)}
              style={{ flex: 1, padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px' }}
              disabled={routingState.data != null}
            />
            <button type="submit" disabled={routingState.data != null} style={{ padding: '0 10px', background: '#e9ecef', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>Set</button>
        </form>

        <div style={{ paddingLeft: '8px', color: '#999', margin: '2px 0 2px 0' }}>|</div>

        {/* Destination Input */}
        <form onSubmit={handleEndSearch} style={{ display: 'flex', gap: '8px', marginBottom: '15px' }}>
            <span style={{ fontSize: '18px' }}>📍</span>
            <input 
              type="text" 
              placeholder="Destination (Click Map or Type)" 
              value={endSearch}
              onChange={(e) => setEndSearch(e.target.value)}
              style={{ flex: 1, padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px' }}
              disabled={routingState.data != null}
            />
            <button type="submit" disabled={routingState.data != null} style={{ padding: '0 10px', background: '#e9ecef', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>Set</button>
        </form>

        {/* Dynamic Time of Travel Escalator */}
        <div style={{ marginBottom: '20px', padding: '10px', backgroundColor: '#f8f9fa', borderRadius: '8px', border: '1px solid #dee2e6' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#495057', marginBottom: '8px' }}>⏰ Travel Time Context</label>
            <div style={{ display: 'flex', gap: '10px' }}>
               <label style={{ fontSize: '14px', cursor: 'pointer' }}>
                 <input type="radio" value="day" checked={timeOfDay === 'day'} onChange={(e) => setTimeOfDay(e.target.value)} disabled={routingState.data != null} style={{marginRight: '5px'}} />
                 Day (Balanced)
               </label>
               <label style={{ fontSize: '14px', cursor: 'pointer' }}>
                 <input type="radio" value="night" checked={timeOfDay === 'night'} onChange={(e) => setTimeOfDay(e.target.value)} disabled={routingState.data != null} style={{marginRight: '5px'}} />
                 Night (High-Risk)
               </label>
            </div>
            {timeOfDay === 'night' && <div style={{ fontSize: '11px', color: '#ef4444', marginTop: '6px' }}>* Night algorithm aggressively avoids unsafe zones & verifies streetlights.</div>}
        </div>

        {/* Action Button */}
        {!routingState.data ? (
           <button 
              onClick={startJourney}
              style={{ width: '100%', padding: '14px', fontSize: '16px', fontWeight: 'bold', backgroundColor: timeOfDay === 'night' ? '#1e1b4b' : '#0056b3', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', opacity: (!startPoint || !endPoint) ? 0.6 : 1, transition: '0.2s' }}
           >
             {routingState.loading ? "Computing Safest Route..." : `Start ${timeOfDay === 'night' ? 'Night ' : ''}Journey`}
           </button>
        ) : (
           <div style={{ backgroundColor: '#f0fdf4', padding: '15px', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
              <h3 style={{ margin: '0 0 10px 0', color: '#166534' }}>Navigation Active</h3>
              <p style={{ margin: '4px 0', fontSize: '14px' }}><strong>Distance:</strong> {(routingState.data.best_route.distance / 1000).toFixed(1)} km</p>
              <p style={{ margin: '4px 0', fontSize: '14px' }}><strong>Est. Time:</strong> {(routingState.data.best_route.duration / 60).toFixed(0)} mins</p>
              
              <div style={{ margin: '15px 0', padding: '12px', backgroundColor: '#e0f2fe', borderRadius: '6px', color: '#075985', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                 <div style={{fontWeight: 'bold', borderBottom: '1px solid #bae6fd', paddingBottom: '5px', marginBottom: '5px'}}>🛡️ Infrastructure Scraped</div>
                 {loadingPOIs ? <span>Scanning Route...</span> : (
                     <>
                        <span>🚓 Police Stations: <b>{safetyPOIs.police.length}</b></span>
                        <span>📷 CCTV Cameras: <b>{safetyPOIs.cctv.length}</b></span>
                        {timeOfDay === 'night' && <span>💡 Road Lights: <b>{safetyPOIs.lights.length}</b></span>}
                     </>
                 )}
              </div>

              <button 
                onClick={cancelJourney}
                style={{ width: '100%', padding: '12px', fontSize: '15px', fontWeight: 'bold', backgroundColor: '#ef4444', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
              >
                Cancel Journey
              </button>
           </div>
        )}
        
        {routingState.error && <div style={{ color: '#dc2626', marginTop: '10px', fontSize: '13px' }}>Error: {routingState.error}</div>}
      </div>

      <MapContainer center={center} zoom={5} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          url={timeOfDay === 'night' ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        
        <MapEvents setEndPoint={setEndPoint} routingLoading={routingState.loading} setEndSearch={setEndSearch} />
        <LocationFetcher setStartPoint={setStartPoint} setStartSearch={setStartSearch} />
        <MapFitter startPoint={startPoint} endPoint={endPoint} />

        {geoData && <GeoJSON data={geoData} style={styleFeature} onEachFeature={onEachFeature} />}
        
        {startPoint && (
          <Marker position={startPoint} icon={startIcon}>
            <Popup><b>Origin</b><br/>{startSearch}</Popup>
          </Marker>
        )}

        {endPoint && (
          <Marker position={endPoint}>
            <Popup><b>Destination</b><br/>{endSearch}</Popup>
          </Marker>
        )}

        {routingState.data && routingState.data.best_route && (
           <GeoJSON 
              key={Date.now()} 
              data={routingState.data.best_route.route.geometry} 
              style={{ color: timeOfDay === 'night' ? '#3b82f6' : '#007bff', weight: 6, opacity: 0.9 }} 
           />
        )}

        {safetyPOIs.police.map((station, i) => (
            <Marker key={`p-${station.id || i}`} position={[station.lat, station.lon]} icon={policeIcon}>
                <Popup><b>🚓 Police Base</b><br/>{station.tags?.name || "Active"}</Popup>
            </Marker>
        ))}

        {safetyPOIs.cctv.map((cam, i) => (
            <Marker key={`c-${cam.id || i}`} position={[cam.lat, cam.lon]} icon={cctvIcon}>
                <Popup><b>📷 CCTV Coverage</b><br/>Surveillance Zone Active</Popup>
            </Marker>
        ))}

        {safetyPOIs.lights.map((lamp, i) => (
            <Marker key={`l-${lamp.id || i}`} position={[lamp.lat, lamp.lon]} icon={lightIcon}>
                <Popup><b>💡 Street Light</b></Popup>
            </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

export default MapView;
