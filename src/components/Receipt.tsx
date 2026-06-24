import { getExplorerUrl } from '../utils/algorandPayment';
import type { FareBreakdown } from '../types';

interface Props {
  txnId: string | null;
  fare: FareBreakdown;
  pickup: string;
  destination: string;
  onClose: () => void;
}

export function Receipt({ txnId, fare, pickup, destination, onClose }: Props) {
  const fmt = (n: number) => fare.currency === 'ALGO' ? `${n.toFixed(4)} ALGO` : `$${n.toFixed(4)}`;
  const explorerUrl = txnId ? getExplorerUrl(txnId) : null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 border border-slate-600">
        <div className="text-center">
          <div className="text-4xl mb-2">✅</div>
          <h2 className="text-xl font-bold text-white">Ride Complete!</h2>
          <p className="text-slate-400 text-sm">{pickup} → {destination}</p>
        </div>

        <div className="bg-slate-700/50 rounded-xl p-4 space-y-2">
          <div className="flex justify-between text-sm text-slate-300">
            <span>Fare Total</span><span className="font-bold text-white">{fmt(fare.total)}</span>
          </div>
          <div className="flex justify-between text-sm text-slate-400">
            <span>Driver (95%)</span><span>{fmt(fare.driverEarnings)}</span>
          </div>
          <div className="flex justify-between text-sm text-slate-400">
            <span>Platform fee (5%)</span><span>{fmt(fare.platformFee)}</span>
          </div>
          {fare.surgeMultiplier > 1 && (
            <div className="flex justify-between text-xs text-orange-400">
              <span>Surge ×{fare.surgeMultiplier} applied</span>
            </div>
          )}
        </div>

        {txnId && (
          <div className="bg-slate-700/30 rounded-xl p-3 space-y-1">
            <div className="text-xs text-slate-500">Transaction ID</div>
            <div className="font-mono text-xs text-slate-300 break-all">{txnId}</div>
            {explorerUrl && (
              <a href={explorerUrl} target="_blank" rel="noreferrer" className="text-xs text-blue-400 hover:underline">
                View on Pera Explorer →
              </a>
            )}
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  );
}
