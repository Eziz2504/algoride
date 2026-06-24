import type { Currency, FareBreakdown } from '../types';

const ALGO_RATES = { BASE_FEE: 0.5, PRICE_PER_KM: 0.2, PRICE_PER_MIN: 0.05, MINIMUM_FARE: 1.0, CANCELLATION_FEE: 0.2 };
const USDC_RATES = { BASE_FEE: 0.10, PRICE_PER_KM: 0.04, PRICE_PER_MIN: 0.01, MINIMUM_FARE: 0.20, CANCELLATION_FEE: 0.04 };

export function getRates(currency: Currency) {
  return currency === 'ALGO' ? ALGO_RATES : USDC_RATES;
}

export function calculateFare(distanceKm: number, durationMin: number, surgeMultiplier: number, currency: Currency): FareBreakdown {
  const r = getRates(currency);
  const baseFee = r.BASE_FEE;
  const distanceFee = r.PRICE_PER_KM * distanceKm;
  const timeFee = r.PRICE_PER_MIN * durationMin;
  const subtotal = baseFee + distanceFee + timeFee;
  const total = Math.max(subtotal * surgeMultiplier, r.MINIMUM_FARE);
  return {
    baseFee,
    distanceFee,
    timeFee,
    subtotal,
    surgeMultiplier,
    total,
    platformFee: baseFee,
    driverEarnings: total - baseFee,
    currency,
  };
}

export function toMicroUnits(amount: number): number {
  return Math.round(amount * 1_000_000);
}

export function formatAmount(amount: number, currency: Currency): string {
  return currency === 'ALGO'
    ? `${amount.toFixed(4)} ALGO`
    : `$${amount.toFixed(4)} USDC`;
}
