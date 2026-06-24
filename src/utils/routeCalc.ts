import { LOCATIONS, getRoute, type RouteInfo } from '../locations';

export function getLocationById(id: string) {
  return LOCATIONS.find(l => l.id === id) ?? null;
}

export function getRouteInfo(fromId: string, toId: string): RouteInfo | null {
  return getRoute(fromId, toId);
}

export function interpolate(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
  t: number
): { lat: number; lng: number } {
  return {
    lat: from.lat + (to.lat - from.lat) * t,
    lng: from.lng + (to.lng - from.lng) * t,
  };
}
