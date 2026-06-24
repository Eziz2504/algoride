import type { RideRecord, RatingAggregate } from '../types';
import { useSurge } from '../hooks/useSurge';

interface Props {
  records: RideRecord[];
  ratings: Record<string, RatingAggregate>;
  currentStatus: string;
}

function truncAddr(addr: string) {
  return addr.slice(0, 8) + '...' + addr.slice(-6);
}

export function AdminView({ records, ratings, currentStatus }: Props) {
  const surge = useSurge();

  const completed = records.filter(r => r.txnId);
  const totalFees = completed.reduce((sum, r) => sum + r.platformFee, 0);
  const unrated = records.filter(r => r.driverRating == null).length;

  const statusCounts = {
    IDLE: currentStatus === 'IDLE' ? 1 : 0,
    REQUESTED: currentStatus === 'REQUESTED' ? 1 : 0,
    IN_PROGRESS: currentStatus === 'IN_PROGRESS' ? 1 : 0,
    COMPLETED: records.length,
  };

  // Build top drivers from ratings
  const topDrivers = Object.values(ratings)
    .sort((a, b) => b.avgRating - a.avgRating)
    .slice(0, 5)
    .map(r => {
      const driverRides = records.filter(rec => rec.driverWallet === r.driverWallet);
      const totalEarnings = driverRides.reduce((sum, rec) => sum + rec.driverEarnings, 0);
      return { ...r, totalRides: driverRides.length, totalEarnings };
    });

  const surgeColors: Record<string, string> = {
    none: 'text-green-400',
    busy: 'text-yellow-400',
    very_busy: 'text-orange-400',
    surge: 'text-red-400',
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <h2 className="text-xl font-bold text-white">Admin Dashboard</h2>

      {/* Status counters */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {Object.entries(statusCounts).map(([status, count]) => (
          <div key={status} className="bg-slate-800 rounded-xl p-4 border border-slate-700 text-center">
            <div className="text-2xl font-bold text-white">{count}</div>
            <div className="text-xs text-slate-400 mt-1">{status}</div>
          </div>
        ))}
      </div>

      {/* Surge + driver stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
          <div className="text-xs text-slate-500 mb-1">Current Surge</div>
          <div className={`text-lg font-bold ${surgeColors[surge.tier]}`}>
            {surge.tier === 'none' ? 'Normal (1×)' : surge.label + ' (' + surge.multiplier + '×)'}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {surge.activeRequests} active / {surge.availableDrivers} available drivers
          </div>
        </div>
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
          <div className="text-xs text-slate-500 mb-1">Platform Fees Collected</div>
          <div className="text-lg font-bold text-emerald-400">
            {totalFees.toFixed(4)} ALGO
          </div>
          <div className="text-xs text-slate-400 mt-1">From {completed.length} completed rides</div>
        </div>
      </div>

      {/* Unrated rides */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 flex items-center justify-between">
        <span className="text-sm text-slate-300">Unrated rides</span>
        <span className="text-white font-bold">{unrated}</span>
      </div>

      {/* Top rated drivers */}
      {topDrivers.length > 0 && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-700">
            <h3 className="font-semibold text-slate-200 text-sm">Top Rated Drivers</h3>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 border-b border-slate-700">
                <th className="text-left px-4 py-2">Driver</th>
                <th className="text-right px-4 py-2">Avg Rating</th>
                <th className="text-right px-4 py-2">Rides</th>
                <th className="text-right px-4 py-2">Earnings</th>
              </tr>
            </thead>
            <tbody>
              {topDrivers.map(d => (
                <tr key={d.driverWallet} className="border-b border-slate-700/50 last:border-0">
                  <td className="px-4 py-2 font-mono text-xs text-slate-400">{truncAddr(d.driverWallet)}</td>
                  <td className="px-4 py-2 text-right text-amber-400 font-semibold">
                    {d.avgRating.toFixed(1)} ★
                  </td>
                  <td className="px-4 py-2 text-right text-slate-300">{d.totalRides}</td>
                  <td className="px-4 py-2 text-right text-slate-300">{d.totalEarnings.toFixed(3)} ALGO</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Recent rides */}
      {records.length > 0 && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-700">
            <h3 className="font-semibold text-slate-200 text-sm">Recent Rides</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-500 border-b border-slate-700">
                  <th className="text-left px-4 py-2">Route</th>
                  <th className="text-right px-4 py-2">Fare</th>
                  <th className="text-right px-4 py-2">Surge</th>
                  <th className="text-right px-4 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {records.slice(0, 10).map(r => (
                  <tr key={r.id} className="border-b border-slate-700/50 last:border-0">
                    <td className="px-4 py-2 text-slate-300 text-xs">
                      {r.pickupName.split(' ')[0]} → {r.destinationName.split(' ')[0]}
                    </td>
                    <td className="px-4 py-2 text-right text-slate-300 text-xs font-mono">
                      {r.fareTotal.toFixed(3)} {r.currency}
                    </td>
                    <td className="px-4 py-2 text-right text-xs">
                      {r.surgeMultiplier > 1
                        ? <span className="text-orange-400">x{r.surgeMultiplier}</span>
                        : <span className="text-slate-500">1×</span>}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {r.txnId
                        ? <span className="text-emerald-400 text-xs">Paid</span>
                        : <span className="text-slate-500 text-xs">-</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
