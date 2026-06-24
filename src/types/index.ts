export type RideStatus = 'IDLE' | 'REQUESTED' | 'DRIVER_ACCEPTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type Currency = 'ALGO' | 'USDC';
export type AppRole = 'rider' | 'driver' | 'admin' | 'history';

export interface PathPoint { lat: number; lng: number; t: number; }

export interface RideRecord {
  id: string;
  timestamp: number;
  pickupId: string;
  destinationId: string;
  pickupName: string;
  destinationName: string;
  pickupLat: number;
  pickupLng: number;
  destinationLat: number;
  destinationLng: number;
  driverPath: PathPoint[];
  distanceKm: number;
  durationMin: number;
  fareAlgo: number;
  fareUsdc: number;
  currency: Currency;
  fareTotal: number;
  surgeMultiplier: number;
  platformFee: number;
  driverEarnings: number;
  txnId: string | null;
  driverWallet: string;
  riderWallet: string;
  driverRating: number | null;
  ratingNote: string;
  ratingTxnId: string | null;
}

export interface RatingAggregate {
  driverWallet: string;
  totalRatings: number;
  sumStars: number;
  avgRating: number;
  breakdown: Record<1 | 2 | 3 | 4 | 5, number>;
  recentComments: Array<{ stars: number; note: string; timestamp: number }>;
}

export interface SimulatedDriver {
  id: string;
  lat: number;
  lng: number;
  available: boolean;
  heading: number;
}

export interface FareBreakdown {
  baseFee: number;
  distanceFee: number;
  timeFee: number;
  subtotal: number;
  surgeMultiplier: number;
  total: number;
  platformFee: number;
  driverEarnings: number;
  currency: Currency;
}

export interface RideState {
  status: RideStatus;
  rideId: string | null;
  pickupId: string | null;
  destinationId: string | null;
  currency: Currency;
  fareBreakdown: FareBreakdown | null;
  surgeMultiplier: number;
  driverAddress: string | null;
  riderAddress: string | null;
  txnId: string | null;
  assignedDriverId: string | null;
  rideStartTime: number | null;
  driverPath: PathPoint[];
  qrDataUrl: string | null;
  arrivalCountdown: number;
  progressPercent: number;
  cancellationFee: number;
}

export type RideAction =
  | { type: 'SET_PICKUP'; pickupId: string }
  | { type: 'SET_DESTINATION'; destinationId: string }
  | { type: 'SET_CURRENCY'; currency: Currency }
  | { type: 'SET_SURGE'; multiplier: number }
  | { type: 'SET_FARE'; fare: FareBreakdown }
  | { type: 'REQUEST_RIDE'; rideId: string; riderAddress: string }
  | { type: 'DRIVER_ACCEPT'; driverAddress: string; assignedDriverId: string }
  | { type: 'START_RIDE' }
  | { type: 'RECORD_PATH_POINT'; point: PathPoint }
  | { type: 'SET_QR'; dataUrl: string }
  | { type: 'COMPLETE_RIDE'; txnId: string | null }
  | { type: 'CANCEL_RIDE' }
  | { type: 'SET_COUNTDOWN'; seconds: number }
  | { type: 'SET_PROGRESS'; percent: number }
  | { type: 'SET_RIDER_ADDRESS'; address: string }
  | { type: 'SET_DRIVER_ADDRESS'; address: string }
  | { type: 'RESET' };
