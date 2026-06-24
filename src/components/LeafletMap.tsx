import { MapContainer, TileLayer, Marker, Polyline, Tooltip } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LOCATIONS } from '../locations';
import type { SimulatedDriver } from '../types';

// Fix default leaflet icon paths
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)['_getIconUrl'];
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

function colorDot(color: string, size = 14) {
  return L.divIcon({
    className: '',
    html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${color};border:2px solid white;box-shadow:0 1px 3px rgba(0,0,0,0.5);"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function carIcon(active: boolean) {
  return L.divIcon({
    className: '',
    html: `<div style="font-size:${active ? 22 : 16}px;line-height:1;filter:${active ? 'drop-shadow(0 0 4px #60a5fa)' : 'none'}">🚗</div>`,
    iconSize: [active ? 22 : 16, active ? 22 : 16],
    iconAnchor: [active ? 11 : 8, active ? 11 : 8],
  });
}

function greenPin() {
  return L.divIcon({
    className: '',
    html: `<div style="width:20px;height:28px;background:#22c55e;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.4)"></div>`,
    iconSize: [20, 28],
    iconAnchor: [10, 28],
  });
}

function redPin() {
  return L.divIcon({
    className: '',
    html: `<div style="width:20px;height:28px;background:#ef4444;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.4)"></div>`,
    iconSize: [20, 28],
    iconAnchor: [10, 28],
  });
}

interface Props {
  pickupId: string | null;
  destinationId: string | null;
  drivers: SimulatedDriver[];
  assignedDriverId: string | null;
  height?: number;
}

// Inner component that uses useMap hooks
function DriverMarkers({ drivers, assignedDriverId }: { drivers: SimulatedDriver[]; assignedDriverId: string | null }) {
  return (
    <>
      {drivers.map(driver => (
        <Marker
          key={driver.id}
          position={[driver.lat, driver.lng]}
          icon={carIcon(driver.id === assignedDriverId)}
        >
          <Tooltip permanent={false} direction="top">
            {driver.id === assignedDriverId ? '🚗 Your Driver' : 'Available'}
          </Tooltip>
        </Marker>
      ))}
    </>
  );
}

export function LeafletMap({ pickupId, destinationId, drivers, assignedDriverId, height = 400 }: Props) {
  const pickup = LOCATIONS.find(l => l.id === pickupId);
  const destination = LOCATIONS.find(l => l.id === destinationId);

  return (
    <div style={{ height: `${height}px`, borderRadius: '12px', overflow: 'hidden' }}>
      <MapContainer
        center={[24.1600, 120.6500]}
        zoom={13}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />

        {/* All 6 location markers */}
        {LOCATIONS.map(loc => (
          <Marker key={loc.id} position={[loc.lat, loc.lng]} icon={colorDot('#94a3b8', 10)}>
            <Tooltip direction="top" offset={[0, -8]} permanent={false}>
              <div>
                <div className="font-semibold">{loc.name}</div>
                <div className="text-xs text-slate-500">{loc.description}</div>
              </div>
            </Tooltip>
          </Marker>
        ))}

        {/* Pickup pin */}
        {pickup && (
          <Marker position={[pickup.lat, pickup.lng]} icon={greenPin()}>
            <Tooltip direction="top" offset={[0, -30]} permanent>
              <span className="text-xs font-semibold">Pickup</span>
            </Tooltip>
          </Marker>
        )}

        {/* Destination pin */}
        {destination && (
          <Marker position={[destination.lat, destination.lng]} icon={redPin()}>
            <Tooltip direction="top" offset={[0, -30]} permanent>
              <span className="text-xs font-semibold">Destination</span>
            </Tooltip>
          </Marker>
        )}

        {/* Route polyline */}
        {pickup && destination && (
          <Polyline
            positions={[[pickup.lat, pickup.lng], [destination.lat, destination.lng]]}
            pathOptions={{ color: '#3b82f6', weight: 3, dashArray: '8 6', opacity: 0.8 }}
          />
        )}

        {/* Driver markers */}
        <DriverMarkers drivers={drivers} assignedDriverId={assignedDriverId} />
      </MapContainer>
    </div>
  );
}
