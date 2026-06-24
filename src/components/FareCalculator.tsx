import type { FareBreakdown, Currency } from '../types';

interface Props {
  fare: FareBreakdown;
  algoFare: FareBreakdown;
  usdcFare: FareBreakdown;
  currency: Currency;
  onCurrencyChange: (c: Currency) => void;
  distanceKm: number;
  durationMin: number;
}

export function FareCalculator({ fare, algoFare, usdcFare, currency, onCurrencyChange, distanceKm, durationMin }: Props) {
  const fmt = (n: number, c: Currency) => c === 'ALGO' ? `${n.toFixed(4)} ALGO` : `$${n.toFixed(4)}`;

  return (
    <div className="bg-slate-800 rounded-xl p-4 space-y-3 border border-slate-700">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-200">Fare Estimate</h3>
        <div className="flex rounded-lg overflow-hidden border border-slate-600">
          {(['ALGO', 'USDC'] as Currency[]).map(c => (
            <button
              key={c}
              onClick={() => onCurrencyChange(c)}
              className={`px-3 py-1 text-xs font-semibold transition-colors ${currency === c ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="text-xs text-slate-400 flex gap-4">
        <span>{distanceKm.toFixed(2)} km</span>
        <span>{durationMin.toFixed(0)} min est.</span>
      </div>

      <div className="space-y-1.5">
        {[
          ['Base fee', fare.baseFee],
          ['Distance fee', fare.distanceFee],
          ['Time fee', fare.timeFee],
        ].map(([label, val]) => (
          <div key={String(label)} className="flex justify-between text-sm text-slate-300">
            <span>{String(label)}</span>
            <span>{fmt(val as number, currency)}</span>
          </div>
        ))}
        {fare.surgeMultiplier > 1 && (
          <div className="flex justify-between text-sm text-orange-400">
            <span>Surge ×{fare.surgeMultiplier}</span>
            <span>+{fmt(fare.total - fare.subtotal, currency)}</span>
          </div>
        )}
      </div>

      <div className="border-t border-slate-600 pt-2 flex justify-between font-bold text-lg">
        <span>Total</span>
        <span className="text-white">{fmt(fare.total, currency)}</span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs text-slate-400">
        <div className="bg-slate-700/50 rounded p-2">
          <div className="text-slate-500">ALGO</div>
          <div className="font-mono">{algoFare.total.toFixed(4)}</div>
        </div>
        <div className="bg-slate-700/50 rounded p-2">
          <div className="text-slate-500">USDC</div>
          <div className="font-mono">${usdcFare.total.toFixed(4)}</div>
        </div>
      </div>

      <p className="text-xs text-slate-500">
        * ~0.002 ALGO network fee paid to Algorand (not included in fare split)
      </p>
    </div>
  );
}
