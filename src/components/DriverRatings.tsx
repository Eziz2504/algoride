import type { RatingAggregate } from '../types';
import { getNetwork } from '../utils/algorandPayment';

interface Props {
  aggregate: RatingAggregate | null;
  driverWallet: string;
}

function StarBar({ count, total }: { count: number; total: number }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="flex-1 bg-slate-700 rounded-full h-2 overflow-hidden">
      <div className="bg-amber-400 h-full rounded-full transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function DriverRatings({ aggregate, driverWallet }: Props) {
  const net = getNetwork();
  const indexerUrl = net === 'mainnet'
    ? `https://explorer.perawallet.app/address/${driverWallet}`
    : `https://testnet.explorer.perawallet.app/address/${driverWallet}`;

  if (!aggregate || aggregate.totalRatings === 0) {
    return (
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 text-center text-slate-500 text-sm">
        No ratings yet
      </div>
    );
  }

  const { avgRating, totalRatings, breakdown, recentComments } = aggregate;
  const filledStars = Math.round(avgRating);

  return (
    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-4">
      <h3 className="font-semibold text-slate-200">My Ratings</h3>

      <div className="flex items-center gap-4">
        <div className="text-5xl font-bold text-white">{avgRating.toFixed(1)}</div>
        <div>
          <div className="text-amber-400 text-xl">
            {'★'.repeat(filledStars)}{'☆'.repeat(5 - filledStars)}
          </div>
          <div className="text-xs text-slate-400">({totalRatings} rating{totalRatings !== 1 ? 's' : ''})</div>
        </div>
      </div>

      <div className="space-y-1.5">
        {([5, 4, 3, 2, 1] as const).map(s => (
          <div key={s} className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 w-4">{s}★</span>
            <StarBar count={breakdown[s]} total={totalRatings} />
            <span className="text-slate-500 w-4 text-right">{breakdown[s]}</span>
          </div>
        ))}
      </div>

      {recentComments.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs text-slate-500 font-semibold">Recent Comments</div>
          {recentComments.map((c, i) => (
            <div key={i} className="bg-slate-700/50 rounded-lg p-2.5">
              <div className="text-amber-400 text-xs">{'★'.repeat(c.stars)}</div>
              <div className="text-slate-300 text-xs mt-0.5">{c.note}</div>
            </div>
          ))}
        </div>
      )}

      <a
        href={indexerUrl}
        target="_blank"
        rel="noreferrer"
        className="block text-center text-xs text-blue-400 hover:underline"
      >
        View all on explorer →
      </a>
    </div>
  );
}
