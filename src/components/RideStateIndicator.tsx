import type { RideStatus } from '../types';

const STATUS_CONFIG: Record<RideStatus, { label: string; color: string }> = {
  IDLE: { label: 'Idle', color: 'text-slate-400 bg-slate-800' },
  REQUESTED: { label: 'Finding Driver…', color: 'text-yellow-300 bg-yellow-900/40 animate-pulse' },
  DRIVER_ACCEPTED: { label: 'Driver Accepted', color: 'text-blue-300 bg-blue-900/40' },
  IN_PROGRESS: { label: 'Ride In Progress', color: 'text-green-300 bg-green-900/40' },
  COMPLETED: { label: 'Completed', color: 'text-emerald-300 bg-emerald-900/40' },
  CANCELLED: { label: 'Cancelled', color: 'text-red-400 bg-red-900/40' },
};

export function RideStateIndicator({ status }: { status: RideStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${cfg.color}`}>
      {cfg.label}
    </span>
  );
}
