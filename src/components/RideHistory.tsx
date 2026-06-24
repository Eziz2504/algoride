import { useState } from 'react';
import type { RideRecord, Currency } from '../types';
import { ReplayModal } from './ReplayModal';
import { RatingModal } from './RatingModal';
import { getExplorerUrl, getNetwork } from '../utils/algorandPayment';

interface Props {
  records: RideRecord[];
  currentWallet: string | null;
  onClearAll: () => void;
  onUpdateRecord: (id: string, patch: Partial<RideRecord>) => void;
  onSubmitRating: (rideId: string, stars: number, note: string, driverWallet: string, riderWallet: string) => Promise<string | null>;
}

type SortOption = 'newest' | 'oldest' | 'highest';
type RoleFilter = 'all' | 'rider' | 'driver';
type CurrencyFilter = 'all' | Currency;

function Stars({ n }: { n: number }) {
  return (
    <span className="text-amber-400">
      {Array.from({ length: 5 }, (_, i) => i < n ? '★' : '☆').join('')}
    </span>
  );
}

function truncTxn(txnId: string) {
  return txnId.slice(0, 8) + '...' + txnId.slice(-6);
}

export function RideHistory({ records, currentWallet, onClearAll, onUpdateRecord, onSubmitRating }: Props) {
  const [sort, setSort] = useState<SortOption>('newest');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [currencyFilter, setCurrencyFilter] = useState<CurrencyFilter>('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const [replayRecord, setReplayRecord] = useState<RideRecord | null>(null);
  const [ratingRecord, setRatingRecord] = useState<RideRecord | null>(null);
  const net = getNetwork();

  let filtered = [...records];
  if (roleFilter === 'rider' && currentWallet) filtered = filtered.filter(r => r.riderWallet === currentWallet);
  if (roleFilter === 'driver' && currentWallet) filtered = filtered.filter(r => r.driverWallet === currentWallet);
  if (currencyFilter !== 'all') filtered = filtered.filter(r => r.currency === currencyFilter);
  if (sort === 'newest') filtered.sort((a, b) => b.timestamp - a.timestamp);
  else if (sort === 'oldest') filtered.sort((a, b) => a.timestamp - b.timestamp);
  else filtered.sort((a, b) => b.fareTotal - a.fareTotal);

  const handleRatingSubmit = async (stars: number, note: string) => {
    if (!ratingRecord) return;
    const txnId = await onSubmitRating(ratingRecord.id, stars, note, ratingRecord.driverWallet, ratingRecord.riderWallet);
    onUpdateRecord(ratingRecord.id, { driverRating: stars, ratingNote: note, ratingTxnId: txnId });
    setRatingRecord(null);
  };

  const explorerHref = (txnId: string) =>
    (net === 'testnet' || net === 'mainnet') ? getExplorerUrl(txnId) : '#';

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">Ride History</h2>
        {confirmClear ? (
          <div className="flex gap-2">
            <button
              onClick={() => { onClearAll(); setConfirmClear(false); }}
              className="text-xs px-3 py-1.5 bg-red-600 text-white rounded-lg"
            >
              Confirm Clear
            </button>
            <button
              onClick={() => setConfirmClear(false)}
              className="text-xs px-3 py-1.5 bg-slate-700 text-slate-300 rounded-lg"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmClear(true)}
            className="text-xs px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg transition-colors"
          >
            Clear All
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="flex rounded-lg overflow-hidden border border-slate-700">
          {(['all', 'rider', 'driver'] as RoleFilter[]).map(r => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 text-xs capitalize transition-colors ${
                roleFilter === r ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
              }`}
            >
              {r === 'all' ? 'All' : 'As ' + r}
            </button>
          ))}
        </div>
        <div className="flex rounded-lg overflow-hidden border border-slate-700">
          {(['all', 'ALGO', 'USDC'] as CurrencyFilter[]).map(c => (
            <button
              key={c}
              onClick={() => setCurrencyFilter(c)}
              className={`px-3 py-1.5 text-xs transition-colors ${
                currencyFilter === c ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <select
          value={sort}
          onChange={e => setSort(e.target.value as SortOption)}
          className="px-3 py-1.5 text-xs bg-slate-800 border border-slate-700 text-slate-300 rounded-lg"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="highest">Highest fare</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <div className="text-5xl mb-4">🛺</div>
          <div className="font-semibold text-slate-400">No completed rides yet.</div>
          <div className="text-sm mt-1">Request your first ride!</div>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(record => (
            <div key={record.id} className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-white text-sm">
                    {record.pickupName} → {record.destinationName}
                  </div>
                  <div className="text-xs text-slate-400">
                    {new Date(record.timestamp).toLocaleString()}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-bold text-white text-sm">
                    {record.currency === 'ALGO'
                      ? record.fareTotal.toFixed(4) + ' ALGO'
                      : '$' + record.fareTotal.toFixed(4)}
                  </div>
                  {record.surgeMultiplier > 1 && (
                    <span className="text-xs text-orange-400">x{record.surgeMultiplier} surge</span>
                  )}
                </div>
              </div>

              <div className="flex gap-3 text-xs text-slate-400">
                <span>{record.distanceKm.toFixed(2)} km</span>
                <span>{record.durationMin.toFixed(0)} min</span>
                <span>{record.currency}</span>
              </div>

              {record.driverRating != null && (
                <div className="flex items-center gap-2">
                  <Stars n={record.driverRating} />
                  {record.ratingNote && (
                    <span className="text-xs text-slate-400">"{record.ratingNote}"</span>
                  )}
                </div>
              )}

              {record.driverRating == null && currentWallet === record.riderWallet && (
                <button
                  onClick={() => setRatingRecord(record)}
                  className="text-xs text-amber-400 hover:text-amber-300 transition-colors"
                >
                  Rate this ride
                </button>
              )}

              <div className="flex items-center gap-3 flex-wrap">
                {record.txnId && (
                  <a
                    href={explorerHref(record.txnId)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-blue-400 hover:underline font-mono"
                  >
                    {truncTxn(record.txnId)}
                  </a>
                )}
                {record.driverPath.length > 1 && (
                  <button
                    onClick={() => setReplayRecord(record)}
                    className="text-xs px-2.5 py-1 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg transition-colors"
                  >
                    Replay route
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {replayRecord && (
        <ReplayModal record={replayRecord} onClose={() => setReplayRecord(null)} />
      )}
      {ratingRecord && (
        <RatingModal
          driverWallet={ratingRecord.driverWallet}
          rideId={ratingRecord.id}
          onSubmit={handleRatingSubmit}
          onSkip={() => setRatingRecord(null)}
        />
      )}
    </div>
  );
}
