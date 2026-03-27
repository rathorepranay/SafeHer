import { useEffect, useState } from 'react';

export function useOfflineData() {
  const [geoData, setGeoData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetch('http://127.0.0.1:5000/crime-map')
      .then((res) => res.json())
      .then((data) => {
        setGeoData(data);
        setError(null);
      })
      .catch((err) => {
        setError(err.message);
        console.error('Failed to load crime map:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return { geoData, loading, error };
}
