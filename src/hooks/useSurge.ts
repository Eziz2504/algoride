import { useState, useEffect } from 'react';
import { calcSurge, type SurgeInfo } from '../utils/surgeCalc';

let simulatedActiveRequests = 0;
let simulatedAvailableDrivers = 5;

export function useSimulatedSurgeData() {
  return {
    setActiveRequests: (n: number) => { simulatedActiveRequests = n; },
    setAvailableDrivers: (n: number) => { simulatedAvailableDrivers = n; },
  };
}

export function useSurge(): SurgeInfo & { activeRequests: number; availableDrivers: number } {
  const [surge, setSurge] = useState<SurgeInfo & { activeRequests: number; availableDrivers: number }>({
    ...calcSurge(0, 5),
    activeRequests: 0,
    availableDrivers: 5,
  });

  useEffect(() => {
    const recalculate = () => {
      // Randomly drift active requests for demo feel (1–8 range)
      simulatedActiveRequests = Math.max(0, simulatedActiveRequests + (Math.random() > 0.5 ? 1 : -1));
      simulatedActiveRequests = Math.min(simulatedActiveRequests, 8);
      simulatedAvailableDrivers = Math.max(1, Math.min(5, simulatedAvailableDrivers + (Math.random() > 0.7 ? -1 : 1)));
      const info = calcSurge(simulatedActiveRequests, simulatedAvailableDrivers);
      setSurge({ ...info, activeRequests: simulatedActiveRequests, availableDrivers: simulatedAvailableDrivers });
    };

    const id = setInterval(recalculate, 30000);
    recalculate();
    return () => clearInterval(id);
  }, []);

  return surge;
}
