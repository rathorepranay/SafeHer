import React, { useState } from 'react';
import { Alert } from './ErrorBoundary';

interface RouteFormProps {
  startPoint: { lat: number; lng: number } | null;
  endPoint: { lat: number; lng: number } | null;
  startSearch: string;
  endSearch: string;
  timeOfDay: 'day' | 'night';
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
  onTimeOfDayChange: (value: 'day' | 'night') => void;
  onStartSubmit: (e: React.FormEvent) => void;
  onEndSubmit: (e: React.FormEvent) => void;
  onFindRoute: () => void;
  isLoading: boolean;
  hasActiveRoute: boolean;
}

export function RouteForm({
  startPoint,
  endPoint,
  startSearch,
  endSearch,
  timeOfDay,
  onStartChange,
  onEndChange,
  onTimeOfDayChange,
  onStartSubmit,
  onEndSubmit,
  onFindRoute,
  isLoading,
  hasActiveRoute,
}: RouteFormProps) {
  const [showCoordinates, setShowCoordinates] = useState(false);

  return (
    <div className="route-form-container">
      <div className="route-form-header">
        <h2>
          🛡️ Safety Navigator
          <span style={{ fontSize: '12px', display: 'block', fontWeight: 400, marginTop: '4px', color: 'rgba(255,255,255,0.8)' }}>
            Find your safest route
          </span>
        </h2>
      </div>

      {/* Origin Input */}
      <div className="form-group">
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '18px' }}>📍</span>
          <span>Starting Point</span>
        </label>
        <form onSubmit={onStartSubmit} style={{ display: 'flex', gap: '8px' }}>
          <input
            type="text"
            placeholder="Enter starting location or click map"
            value={startSearch}
            onChange={(e) => onStartChange(e.target.value)}
            disabled={hasActiveRoute || isLoading}
          />
          <button
            type="submit"
            className="btn btn-small"
            disabled={hasActiveRoute || isLoading || !startSearch}
          >
            Search
          </button>
        </form>
        {startPoint && (
          <div style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', marginTop: '4px', fontFamily: 'var(--font-mono)' }}>
            {startPoint.lat.toFixed(4)}, {startPoint.lng.toFixed(4)}
          </div>
        )}
      </div>

      {/* Destination Input */}
      <div className="form-group">
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '18px' }}>🎯</span>
          <span>Destination</span>
        </label>
        <form onSubmit={onEndSubmit} style={{ display: 'flex', gap: '8px' }}>
          <input
            type="text"
            placeholder="Enter destination or click map"
            value={endSearch}
            onChange={(e) => onEndChange(e.target.value)}
            disabled={hasActiveRoute || isLoading}
          />
          <button
            type="submit"
            className="btn btn-small"
            disabled={hasActiveRoute || isLoading || !endSearch}
          >
            Search
          </button>
        </form>
        {endPoint && (
          <div style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', marginTop: '4px', fontFamily: 'var(--font-mono)' }}>
            {endPoint.lat.toFixed(4)}, {endPoint.lng.toFixed(4)}
          </div>
        )}
      </div>

      {/* Time of Day Selection */}
      <div className="form-group">
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <span style={{ fontSize: '18px' }}>🌙</span>
          <span>Travel Time</span>
        </label>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            className={`btn btn-small ${timeOfDay === 'day' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => onTimeOfDayChange('day')}
            disabled={isLoading}
            style={{ flex: 1 }}
          >
            ☀️ Day
          </button>
          <button
            type="button"
            className={`btn btn-small ${timeOfDay === 'night' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => onTimeOfDayChange('night')}
            disabled={isLoading}
            style={{ flex: 1 }}
          >
            🌙 Night
          </button>
        </div>
      </div>

      {/* Find Route Button */}
      <button
        className="btn btn-primary"
        onClick={onFindRoute}
        disabled={isLoading || !startPoint || !endPoint}
        style={{ width: '100%', padding: '12px' }}
      >
        {isLoading ? (
          <>
            <span className="spinner" style={{ display: 'inline-block', width: '16px', height: '16px', marginRight: '8px' }}></span>
            Finding Safest Route...
          </>
        ) : (
          '🗺️ Find Safest Route'
        )}
      </button>

      {/* Offline Mode Indicator */}
      {typeof navigator !== 'undefined' && !navigator.onLine && (
        <Alert
          message="📡 You are offline. Using cached data."
          severity="warning"
          onClose={() => {}}
        />
      )}
    </div>
  );
}
