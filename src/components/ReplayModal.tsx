import { MapContainer, TileLayer, Marker, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useReplay, type ReplaySpeed } from '../hooks/useReplay';
import type { RideRecord } from '../types';

function carIcon() {
  return L.divIcon({
    className: '',
    html: '<div style="font-size:22px;line-height:1;filter:drop-shadow(0 0 4px #60a5fa)">🚗</div>',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}
function greenPin() {
  return L.divIcon({
    className: '',
    html: '<div style="width:16px;height:22px;background:#22c55e;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2px solid white"></div>',
    iconSize: [16, 22],
    iconAnchor: [8, 22],
  });
}
function redPin() {
  return L.divIcon({
    className: '',
    html: '<div style="width:16px;height:22px;background:#ef4444;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2px solid white"></div>',
    iconSize: [16, 22],
    iconAnchor: [8, 22],
  });
}

interface Props {
  record: RideRecord;
  onClose: () => void;
}

export function ReplayModal({ record, onClose }: Props) {
  const { currentPos, playing, speed, elapsedMs, totalMs, elapsedFormatted, totalFormatted, play, pause, seek, setSpeed } = useReplay(record.driverPath);
  const speeds: ReplaySpeed[] = [1, 2, 5, 10];
  const center: [number, number] = [
    (record.pickupLat + record.destinationLat) / 2,
    (record.pickupLng + record.destinationLng) / 2,
  ];

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-2xl w-full max-w-2xl border border-slate-600 overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-slate-700">
          <div>
            <h2 className="font-bold text-white">Route Replay</h2>
            <p className="text-xs text-slate-400">{record.pickupName} → {record.destinationName}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-xl">✕</button>
        </div>

        <div style={{ height: '400px' }}>
          <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; OpenStreetMap contributors'
            />
            <Marker position={[record.pickupLat, record.pickupLng]} icon={greenPin()} />
            <Marker position={[record.destinationLat, record.destinationLng]} icon={redPin()} />
            <Polyline
              positions={[[record.pickupLat, record.pickupLng], [record.destinationLat, record.destinationLng]]}
              pathOptions={{ color: '#94a3b8', weight: 2, dashArray: '6 4', opacity: 0.5 }}
            />
            {currentPos && (
              <Marker position={[currentPos.lat, currentPos.lng]} icon={carIcon()} />
            )}
          </MapContainer>
        </div>

        <div className="p-4 space-y-3 border-t border-slate-700">
          {/* Playback controls */}
          <div className="flex items-center gap-3">
            <button
              onClick={playing ? pause : play}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm rounded-lg font-semibold transition-colors"
            >
              {playing ? '⏸ Pause' : '▶ Play'}
            </button>
            <div className="flex gap-1">
              {speeds.map(s => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  className={`px-2 py-1 text-xs rounded transition-colors ${speed === s ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                >
                  {s}×
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-400 ml-auto">{elapsedFormatted} / {totalFormatted}</span>
          </div>

          <input
            type="range"
            min={0}
            max={totalMs}
            value={elapsedMs}
            onChange={e => seek(Number(e.target.value))}
            className="w-full h-2 appearance-none bg-slate-700 rounded-full cursor-pointer accent-blue-500"
          />
        </div>
      </div>
    </div>
  );
}
