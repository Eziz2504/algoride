import { useState, useCallback } from 'react';
import type { RatingAggregate } from '../types';

const STORAGE_KEY = 'driverRatings';

function loadRatings(): Record<string, RatingAggregate> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as Record<string, RatingAggregate>;
  } catch { return {}; }
}

export function useRatings() {
  const [ratings, setRatings] = useState<Record<string, RatingAggregate>>(loadRatings);

  const addRating = useCallback((driverWallet: string, stars: number, note: string) => {
    setRatings(prev => {
      const existing = prev[driverWallet] ?? {
        driverWallet,
        totalRatings: 0,
        sumStars: 0,
        avgRating: 0,
        breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as Record<1|2|3|4|5, number>,
        recentComments: [],
      };
      const updated: RatingAggregate = {
        ...existing,
        totalRatings: existing.totalRatings + 1,
        sumStars: existing.sumStars + stars,
        avgRating: Math.round(((existing.sumStars + stars) / (existing.totalRatings + 1)) * 10) / 10,
        breakdown: {
          ...existing.breakdown,
          [stars as 1|2|3|4|5]: existing.breakdown[stars as 1|2|3|4|5] + 1,
        },
        recentComments: note
          ? [{ stars, note, timestamp: Date.now() }, ...existing.recentComments].slice(0, 5)
          : existing.recentComments,
      };
      const next = { ...prev, [driverWallet]: updated };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const getDriverRatings = useCallback((driverWallet: string): RatingAggregate | null => {
    return ratings[driverWallet] ?? null;
  }, [ratings]);

  return { ratings, addRating, getDriverRatings };
}
