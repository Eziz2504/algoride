import { createContext, useContext, useReducer, type ReactNode } from 'react';
import type { RideState, RideAction, Currency, FareBreakdown, PathPoint } from '../types';

const initialState: RideState = {
  status: 'IDLE',
  rideId: null,
  pickupId: null,
  destinationId: null,
  currency: 'ALGO',
  fareBreakdown: null,
  surgeMultiplier: 1,
  driverAddress: null,
  riderAddress: null,
  txnId: null,
  assignedDriverId: null,
  rideStartTime: null,
  driverPath: [],
  qrDataUrl: null,
  arrivalCountdown: 0,
  progressPercent: 0,
  cancellationFee: 0.2,
};

function rideReducer(state: RideState, action: RideAction): RideState {
  switch (action.type) {
    case 'SET_PICKUP':
      return { ...state, pickupId: action.pickupId };
    case 'SET_DESTINATION':
      return { ...state, destinationId: action.destinationId };
    case 'SET_CURRENCY':
      return { ...state, currency: action.currency as Currency };
    case 'SET_SURGE':
      return { ...state, surgeMultiplier: action.multiplier };
    case 'SET_FARE':
      return { ...state, fareBreakdown: action.fare as FareBreakdown };
    case 'REQUEST_RIDE':
      return { ...state, status: 'REQUESTED', rideId: action.rideId, riderAddress: action.riderAddress };
    case 'DRIVER_ACCEPT':
      return { ...state, status: 'DRIVER_ACCEPTED', driverAddress: action.driverAddress, assignedDriverId: action.assignedDriverId };
    case 'START_RIDE':
      return { ...state, status: 'IN_PROGRESS', rideStartTime: Date.now(), driverPath: [] };
    case 'RECORD_PATH_POINT':
      return { ...state, driverPath: [...state.driverPath, action.point as PathPoint] };
    case 'SET_QR':
      return { ...state, qrDataUrl: action.dataUrl };
    case 'COMPLETE_RIDE':
      return { ...state, status: 'COMPLETED', txnId: action.txnId };
    case 'CANCEL_RIDE':
      return { ...state, status: 'CANCELLED' };
    case 'SET_COUNTDOWN':
      return { ...state, arrivalCountdown: action.seconds };
    case 'SET_PROGRESS':
      return { ...state, progressPercent: action.percent };
    case 'SET_RIDER_ADDRESS':
      return { ...state, riderAddress: action.address };
    case 'SET_DRIVER_ADDRESS':
      return { ...state, driverAddress: action.address };
    case 'RESET':
      return { ...initialState, riderAddress: state.riderAddress, driverAddress: state.driverAddress, currency: state.currency };
    default:
      return state;
  }
}

interface RideContextValue {
  state: RideState;
  dispatch: React.Dispatch<RideAction>;
}

const RideContext = createContext<RideContextValue | null>(null);

export function RideProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(rideReducer, initialState);
  return <RideContext.Provider value={{ state, dispatch }}>{children}</RideContext.Provider>;
}

export function useRide() {
  const ctx = useContext(RideContext);
  if (!ctx) throw new Error('useRide must be used within RideProvider');
  return ctx;
}
