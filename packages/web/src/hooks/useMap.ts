import { useCallback } from 'react';

export function useMap() {
  const geocode = useCallback(async (query: string) => {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        query
      )},India&limit=1`
    );
    const data = await res.json();
    if (data && data.length > 0) {
      return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
    }
    throw new Error('Location not found in India');
  }, []);

  const styleFeature = useCallback((feature: any) => {
    return {
      fillColor: feature.properties.Risk_Color || 'gray',
      weight: 1,
      opacity: 0.4,
      color: 'white',
      fillOpacity: 0.25,
    };
  }, []);

  const getPopup = useCallback((feature: any) => {
    const { District, Risk_Level, Crime_Risk } = feature.properties;
    return `
      <h3 style="margin:0;">${District || 'Unknown'}</h3>
      <p style="margin: 0; color: ${feature.properties.Risk_Color}">Risk: ${Risk_Level || 'N/A'}</p>
      <p style="margin: 0;">Crimes: ${Crime_Risk || 0}</p>
    `;
  }, []);

  return {
    geocode,
    styleFeature,
    getPopup,
  };
}
