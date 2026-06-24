import { useMemo } from 'react';
import { calculateFare } from '../utils/fareCalc';
import { getRouteInfo } from '../utils/routeCalc';
import type { Currency, FareBreakdown } from '../types';

export function useFareCalculator(
  pickupId: string | null,
  destinationId: string | null,
  surgeMultiplier: number,
  currency: Currency
): { fare: FareBreakdown | null; distanceKm: number; durationMin: number } {
  return useMemo(() => {
    if (!pickupId || !destinationId) return { fare: null, distanceKm: 0, durationMin: 0 };
    const route = getRouteInfo(pickupId, destinationId);
    if (!route) return { fare: null, distanceKm: 0, durationMin: 0 };
    const fare = calculateFare(route.distanceKm, route.durationMin, surgeMultiplier, currency);
    return { fare, distanceKm: route.distanceKm, durationMin: route.durationMin };
  }, [pickupId, destinationId, surgeMultiplier, currency]);
}
