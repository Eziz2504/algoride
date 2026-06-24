import { useState, useEffect, useRef, useCallback } from 'react';
import { LOCATIONS } from '../locations';
import { interpolate } from '../utils/routeCalc';
import type { SimulatedDriver } from '../types';

function randomNear(base: number, spread = 0.01): number {
  return base + (Math.random() - 0.5) * spread;
}

function initialDrivers(): SimulatedDriver[] {
  return Array.from({ length: 5 }, (_, i) => {
    const base = LOCATIONS[i % LOCATIONS.length];
    return {
      id: `driver_${i + 1}`,
      lat: randomNear(base.lat),
      lng: randomNear(base.lng),
      available: true,
      heading: Math.random() * 360,
    };
  });
}

export function useDriverSimulation(
  assignedDriverId: string | null,
  pickupLat: number | null,
  pickupLng: number | null,
  destLat: number | null,
  destLng: number | null,
  rideStatus: string,
  arrivalDurationSec: number,
  rideDurationSec: number,
  onArrivalCountdown: (s: number) => void,
  onProgressPercent: (p: number) => void,
  onPathPoint: (pt: { lat: number; lng: number; t: number }) => void
) {
  const [drivers, setDrivers] = useState<SimulatedDriver[]>(initialDrivers);
  const idleIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const animIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rideStartRef = useRef<number>(0);

  // Idle drift
  useEffect(() => {
    idleIntervalRef.current = setInterval(() => {
      setDrivers(prev =>
        prev.map(d => ({
          ...d,
          lat: d.lat + (Math.random() - 0.5) * 0.001,
          lng: d.lng + (Math.random() - 0.5) * 0.001,
          heading: (d.heading + (Math.random() - 0.5) * 20 + 360) % 360,
        }))
      );
    }, 3000);
    return () => { if (idleIntervalRef.current) clearInterval(idleIntervalRef.current); };
  }, []);

  // Animate assigned driver toward pickup on REQUESTED/DRIVER_ACCEPTED
  useEffect(() => {
    if (!assignedDriverId || !pickupLat || !pickupLng) return;
    if (rideStatus !== 'DRIVER_ACCEPTED') return;

    if (animIntervalRef.current) clearInterval(animIntervalRef.current);

    const driver = drivers.find(d => d.id === assignedDriverId);
    if (!driver) return;

    const fromLat = driver.lat;
    const fromLng = driver.lng;
    const totalMs = arrivalDurationSec * 1000;
    const startTime = Date.now();

    animIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const t = Math.min(elapsed / totalMs, 1);
      const pos = interpolate({ lat: fromLat, lng: fromLng }, { lat: pickupLat, lng: pickupLng }, t);
      setDrivers(prev => prev.map(d => d.id === assignedDriverId ? { ...d, ...pos } : d));
      const remaining = Math.max(0, Math.ceil((totalMs - elapsed) / 1000));
      onArrivalCountdown(remaining);
      if (t >= 1) {
        if (animIntervalRef.current) clearInterval(animIntervalRef.current);
      }
    }, 100);

    return () => { if (animIntervalRef.current) clearInterval(animIntervalRef.current); };
  }, [assignedDriverId, rideStatus, pickupLat, pickupLng, arrivalDurationSec]);

  // Animate driver along ride route IN_PROGRESS
  useEffect(() => {
    if (!assignedDriverId || !pickupLat || !pickupLng || !destLat || !destLng) return;
    if (rideStatus !== 'IN_PROGRESS') return;

    if (animIntervalRef.current) clearInterval(animIntervalRef.current);
    rideStartRef.current = Date.now();
    const totalMs = rideDurationSec * 1000;

    animIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - rideStartRef.current;
      const t = Math.min(elapsed / totalMs, 1);
      const pos = interpolate({ lat: pickupLat, lng: pickupLng }, { lat: destLat, lng: destLng }, t);
      setDrivers(prev => prev.map(d => d.id === assignedDriverId ? { ...d, ...pos } : d));
      onProgressPercent(Math.round(t * 100));
      onPathPoint({ lat: pos.lat, lng: pos.lng, t: elapsed });
      if (t >= 1) {
        if (animIntervalRef.current) clearInterval(animIntervalRef.current);
      }
    }, 500);

    return () => { if (animIntervalRef.current) clearInterval(animIntervalRef.current); };
  }, [assignedDriverId, rideStatus, pickupLat, pickupLng, destLat, destLng, rideDurationSec]);

  const getAssignedDriver = useCallback((id: string) => drivers.find(d => d.id === id) ?? null, [drivers]);

  const getNearestAvailableDriver = useCallback((lat: number, lng: number): SimulatedDriver | null => {
    const available = drivers.filter(d => d.available);
    if (!available.length) return null;
    return available.reduce((nearest, d) => {
      const distN = Math.hypot(nearest.lat - lat, nearest.lng - lng);
      const distD = Math.hypot(d.lat - lat, d.lng - lng);
      return distD < distN ? d : nearest;
    });
  }, [drivers]);

  const markDriverUnavailable = useCallback((id: string) => {
    setDrivers(prev => prev.map(d => d.id === id ? { ...d, available: false } : d));
  }, []);

  const markDriverAvailable = useCallback((id: string) => {
    setDrivers(prev => prev.map(d => d.id === id ? { ...d, available: true } : d));
  }, []);

  return { drivers, getAssignedDriver, getNearestAvailableDriver, markDriverUnavailable, markDriverAvailable };
}
