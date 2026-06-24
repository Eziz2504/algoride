import { useState, useRef, useCallback, useEffect } from 'react';
import { interpolateAtTime, getTotalDuration, formatElapsed } from '../utils/replayEngine';
import type { PathPoint } from '../types';

export type ReplaySpeed = 1 | 2 | 5 | 10;

export interface ReplayState {
  playing: boolean;
  speed: ReplaySpeed;
  elapsedMs: number;
  totalMs: number;
  currentPos: { lat: number; lng: number } | null;
}

export function useReplay(path: PathPoint[]) {
  const totalMs = getTotalDuration(path);
  const [state, setState] = useState<ReplayState>({
    playing: false,
    speed: 1,
    elapsedMs: 0,
    totalMs,
    currentPos: path.length ? { lat: path[0].lat, lng: path[0].lng } : null,
  });

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastTickRef = useRef<number>(0);

  const stop = useCallback(() => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    setState(s => ({ ...s, playing: false }));
  }, []);

  const play = useCallback(() => {
    if (!path.length) return;
    setState(s => {
      const elapsed = s.elapsedMs >= s.totalMs ? 0 : s.elapsedMs;
      return { ...s, playing: true, elapsedMs: elapsed };
    });
    lastTickRef.current = Date.now();
    intervalRef.current = setInterval(() => {
      const now = Date.now();
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;
      setState(s => {
        if (!s.playing) return s;
        const newElapsed = Math.min(s.elapsedMs + delta * s.speed, s.totalMs);
        const pos = interpolateAtTime(path, newElapsed);
        if (newElapsed >= s.totalMs) {
          stop();
          return { ...s, elapsedMs: s.totalMs, currentPos: pos, playing: false };
        }
        return { ...s, elapsedMs: newElapsed, currentPos: pos };
      });
    }, 50);
  }, [path, stop]);

  const pause = useCallback(() => stop(), [stop]);

  const seek = useCallback((ms: number) => {
    const clamped = Math.max(0, Math.min(ms, totalMs));
    const pos = interpolateAtTime(path, clamped);
    setState(s => ({ ...s, elapsedMs: clamped, currentPos: pos }));
  }, [path, totalMs]);

  const setSpeed = useCallback((speed: ReplaySpeed) => {
    setState(s => ({ ...s, speed }));
  }, []);

  useEffect(() => { return () => { if (intervalRef.current) clearInterval(intervalRef.current); }; }, []);

  return {
    ...state,
    totalMs,
    play,
    pause,
    seek,
    setSpeed,
    elapsedFormatted: formatElapsed(state.elapsedMs),
    totalFormatted: formatElapsed(totalMs),
  };
}
