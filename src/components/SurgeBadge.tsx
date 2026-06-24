import type { SurgeInfo } from '../utils/surgeCalc';

interface Props { surge: SurgeInfo; }

export function SurgeBadge({ surge }: Props) {
  if (surge.tier === 'none') return null;

  const styles: Record<string, string> = {
    busy: 'bg-yellow-500 text-black',
    very_busy: 'bg-orange-500 text-white',
    surge: 'bg-red-600 text-white animate-pulse',
  };

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${styles[surge.tier]}`}>
      ⚡ {surge.label} {surge.multiplier}×
    </span>
  );
}
