import { useState, useCallback } from 'react';
import type { RideRecord } from '../types';

const STORAGE_KEY = 'rideHistory';
const MAX_RECORDS = 100;

function loadHistory(): RideRecord[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') as RideRecord[];
  } catch { return []; }
}

export function useRideHistory() {
  const [records, setRecords] = useState<RideRecord[]>(loadHistory);

  const addRecord = useCallback((record: RideRecord) => {
    setRecords(prev => {
      const updated = [record, ...prev].slice(0, MAX_RECORDS);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const updateRecord = useCallback((id: string, patch: Partial<RideRecord>) => {
    setRecords(prev => {
      const updated = prev.map(r => r.id === id ? { ...r, ...patch } : r);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setRecords([]);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return { records, addRecord, updateRecord, clearHistory };
}
