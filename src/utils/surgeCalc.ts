export type SurgeTier = 'none' | 'busy' | 'very_busy' | 'surge';

export interface SurgeInfo {
  multiplier: number;
  tier: SurgeTier;
  label: string;
  color: string;
}

export function calcSurge(activeRequests: number, availableDrivers: number): SurgeInfo {
  const ratio = availableDrivers === 0 ? 5 : activeRequests / availableDrivers;
  if (ratio >= 4.0) return { multiplier: 2, tier: 'surge', label: 'Surge Pricing', color: 'red' };
  if (ratio >= 2.5) return { multiplier: 1.5, tier: 'very_busy', label: 'Very Busy', color: 'orange' };
  if (ratio >= 1.5) return { multiplier: 1.25, tier: 'busy', label: 'Busy', color: 'yellow' };
  return { multiplier: 1, tier: 'none', label: '', color: 'green' };
}
