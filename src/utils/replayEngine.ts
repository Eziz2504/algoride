import type { PathPoint } from '../types';

export function interpolateAtTime(path: PathPoint[], elapsedMs: number): { lat: number; lng: number } | null {
  if (!path.length) return null;
  if (elapsedMs <= path[0].t) return { lat: path[0].lat, lng: path[0].lng };
  const last = path[path.length - 1];
  if (elapsedMs >= last.t) return { lat: last.lat, lng: last.lng };
  for (let i = 1; i < path.length; i++) {
    if (path[i].t >= elapsedMs) {
      const prev = path[i - 1];
      const next = path[i];
      const ratio = (elapsedMs - prev.t) / (next.t - prev.t);
      return {
        lat: prev.lat + (next.lat - prev.lat) * ratio,
        lng: prev.lng + (next.lng - prev.lng) * ratio,
      };
    }
  }
  return { lat: last.lat, lng: last.lng };
}

export function getTotalDuration(path: PathPoint[]): number {
  if (path.length < 2) return 0;
  return path[path.length - 1].t - path[0].t;
}

export function formatElapsed(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
