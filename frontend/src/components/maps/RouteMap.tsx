import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { TripStop } from '../../types';

// Custom Leaflet DivIcon factories for Mandi Monsoon aesthetic
function createMarkerIcon(label: string | number, color: string, textColor: string = '#30243B') {
  return L.divIcon({
    className: 'custom-map-pin',
    html: `
      <div style="
        background-color: ${color};
        color: ${textColor};
        width: 26px;
        height: 26px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: 'IBM Plex Mono', monospace;
        font-weight: 700;
        font-size: 11px;
        border: 2px solid #FFF;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
      ">
        ${label}
      </div>
    `,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -13],
  });
}

function MapUpdater({ bounds }: { bounds: L.LatLngBoundsExpression | null }) {
  const map = useMap();
  useEffect(() => {
    if (bounds) {
      try {
        map.fitBounds(bounds, { padding: [30, 30], maxZoom: 14 });
      } catch {
        // ignore invalid bounds
      }
    }
  }, [bounds, map]);
  return null;
}

export interface MapMarkerItem {
  id: string;
  lat: number;
  lng: number;
  title: string;
  type: 'PICKUP' | 'DELIVERY' | 'ORIGIN' | 'MANDI';
  subtitle?: string;
  sequence?: number;
}

export interface RouteMapProps {
  markers?: MapMarkerItem[];
  stops?: TripStop[];
  height?: string;
  showFallbackList?: boolean;
}

export const RouteMap: React.FC<RouteMapProps> = ({
  markers = [],
  stops = [],
  height = '340px',
  showFallbackList = true,
}) => {
  // Construct coordinates for route line
  const coordinates: [number, number][] = [];
  const allPoints: [number, number][] = [];

  // If stops are provided, use their locations
  const itemsToRender: MapMarkerItem[] = [...markers];

  if (stops.length > 0) {
    stops.forEach((st) => {
      if (st.lat && st.lon) {
        itemsToRender.push({
          id: `stop-${st.seq}-${st.location}`,
          lat: st.lat,
          lng: st.lon,
          title: st.location || st.shipment_reference || `Stop ${st.seq}`,
          type: st.kind === 'DELIVERY' ? 'DELIVERY' : st.kind === 'START' || st.kind === 'END' ? 'ORIGIN' : 'PICKUP',
          sequence: st.seq,
          subtitle: st.shipment_reference ? `Shipment ${st.shipment_reference}` : st.kind,
        });
      }
    });
  }

  itemsToRender.forEach((m) => {
    if (m.lat && m.lng) {
      allPoints.push([m.lat, m.lng]);
      if (m.sequence !== undefined) {
        coordinates.push([m.lat, m.lng]);
      }
    }
  });

  const center: [number, number] = allPoints.length > 0 ? allPoints[0] : [20.0886, 73.9856];
  const bounds = allPoints.length > 1 ? L.latLngBounds(allPoints) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div
        style={{
          height,
          width: '100%',
          borderRadius: 'var(--radius-sm)',
          overflow: 'hidden',
          border: '1px solid var(--border-line)',
          position: 'relative',
          backgroundColor: '#EBE5D8',
        }}
      >
        <MapContainer
          center={center}
          zoom={10}
          scrollWheelZoom={false}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {itemsToRender.map((m, idx) => {
            const isPickup = m.type === 'PICKUP';
            const isDelivery = m.type === 'DELIVERY';
            const isMandi = m.type === 'MANDI';

            const color = isDelivery || isMandi
              ? 'var(--color-leaf)'
              : isPickup
              ? 'var(--color-turmeric)'
              : 'var(--color-jamun-ink)';

            const textColor = isPickup ? '#30243B' : '#FFFFFF';
            const label = m.sequence !== undefined ? m.sequence : idx + 1;
            const icon = createMarkerIcon(label, color, textColor);

            return (
              <Marker key={`${m.id}-${idx}`} position={[m.lat, m.lng]} icon={icon}>
                <Popup>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: '0.85rem' }}>
                    <strong>{m.title}</strong>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                      {m.type} {m.sequence !== undefined && `• Stop #${m.sequence}`}
                    </div>
                    {m.subtitle && <div style={{ fontSize: '0.78rem', marginTop: '4px' }}>{m.subtitle}</div>}
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {coordinates.length > 1 && (
            <Polyline
              positions={coordinates}
              pathOptions={{
                color: 'var(--color-jamun-ink)',
                weight: 3.5,
                opacity: 0.85,
                dashArray: '6, 6',
              }}
            />
          )}

          <MapUpdater bounds={bounds} />
        </MapContainer>
      </div>

      {/* Accessible Stop List alternative */}
      {showFallbackList && itemsToRender.length > 0 && (
        <div
          style={{
            backgroundColor: '#FAF5EA',
            border: '1px solid var(--border-line)',
            borderRadius: 'var(--radius-sm)',
            padding: '8px 12px',
            fontSize: '0.78rem',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span style={{ fontWeight: 700, color: 'var(--color-jamun-ink)' }}>Route Stops:</span>
          {itemsToRender.map((m, i) => (
            <span
              key={i}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                backgroundColor: '#FFFFFF',
                padding: '2px 6px',
                borderRadius: 'var(--radius-xs)',
                border: '1px solid var(--border-line)',
              }}
            >
              <strong style={{ fontFamily: 'var(--font-mono)' }}>#{m.sequence ?? i + 1}</strong>
              <span>{m.title}</span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>({m.type})</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
