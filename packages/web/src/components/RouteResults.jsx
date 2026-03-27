import React from 'react';

interface RouteResultsProps {
  routingData: any;
  safetyPOIs: { police: any[]; cctv: any[]; lights: any[] };
  loadingPOIs: boolean;
  timeOfDay: 'day' | 'night';
  onCancel: () => void;
}

export function RouteResults({
  routingData,
  safetyPOIs,
  loadingPOIs,
  timeOfDay,
  onCancel,
}: RouteResultsProps) {
  return (
    <div
      style={{
        position: 'absolute',
        top: 20,
        left: 20,
        zIndex: 1000,
        backgroundColor: 'white',
        padding: '20px',
        borderRadius: '12px',
        boxShadow: '0 8px 16px rgba(0,0,0,0.15)',
        width: '350px',
        fontFamily: 'sans-serif',
      }}
    >
      <div
        style={{
          backgroundColor: '#f0fdf4',
          padding: '15px',
          borderRadius: '8px',
          border: '1px solid #bbf7d0',
        }}
      >
        <h3 style={{ margin: '0 0 10px 0', color: '#166534' }}>
          Navigation Active
        </h3>
        <p style={{ margin: '4px 0', fontSize: '14px' }}>
          <strong>Distance:</strong>{' '}
          {(routingData.best_route.distance / 1000).toFixed(1)} km
        </p>
        <p style={{ margin: '4px 0', fontSize: '14px' }}>
          <strong>Est. Time:</strong> {(routingData.best_route.duration / 60).toFixed(0)} mins
        </p>

        <div
          style={{
            margin: '15px 0',
            padding: '12px',
            backgroundColor: '#e0f2fe',
            borderRadius: '6px',
            color: '#075985',
            display: 'flex',
            flexDirection: 'column',
            gap: '5px',
          }}
        >
          <div
            style={{
              fontWeight: 'bold',
              borderBottom: '1px solid #bae6fd',
              paddingBottom: '5px',
              marginBottom: '5px',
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
              {timeOfDay === 'night' && (
                <span>
                  💡 Road Lights: <b>{safetyPOIs.lights.length}</b>
                </span>
              )}
            </>
          )}
        </div>

        <button
          onClick={onCancel}
          style={{
            width: '100%',
            padding: '12px',
            fontSize: '15px',
            fontWeight: 'bold',
            backgroundColor: '#ef4444',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
          }}
        >
          Cancel Journey
        </button>
      </div>
    </div>
  );
}
