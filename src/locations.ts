export interface Location {
  id: string;
  name: string;
  lat: number;
  lng: number;
  description: string;
}

export const LOCATIONS: Location[] = [
  { id: "tunghai", name: "Tunghai University", lat: 24.1825, lng: 120.6025, description: "Main gate, Xitun District" },
  { id: "train_station", name: "Taichung Train Station", lat: 24.1373, lng: 120.6869, description: "Central District, Taiwan Blvd" },
  { id: "fengjia", name: "Fengjia Night Market", lat: 24.1762, lng: 120.6456, description: "Wenhua Rd, Xitun District" },
  { id: "ntt", name: "National Taichung Theater", lat: 24.1626, lng: 120.6403, description: "Huilai Rd, Xitun District" },
  { id: "taichung_park", name: "Taichung Park", lat: 24.1448, lng: 120.6845, description: "Shuangshi Rd, North District" },
  { id: "miyahara", name: "Miyahara Ice Cream", lat: 24.1378, lng: 120.6836, description: "Zhongshan Rd, Central District" },
];

export function haversineKm(a: Location, b: Location): number {
  const R = 6371;
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;
  const lat1 = a.lat * Math.PI / 180;
  const lat2 = b.lat * Math.PI / 180;
  const x = Math.sin(dLat/2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng/2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1-x));
}

export interface RouteInfo {
  distanceKm: number;
  durationMin: number;
}

function buildRoutes(): Record<string, RouteInfo> {
  const routes: Record<string, RouteInfo> = {};
  for (const a of LOCATIONS) {
    for (const b of LOCATIONS) {
      if (a.id !== b.id) {
        const distanceKm = haversineKm(a, b);
        routes[`${a.id}->${b.id}`] = { distanceKm, durationMin: distanceKm / 0.5 };
      }
    }
  }
  return routes;
}

export const ROUTES = buildRoutes();

export function getRoute(fromId: string, toId: string): RouteInfo | null {
  return ROUTES[`${fromId}->${toId}`] ?? null;
}
