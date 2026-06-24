import { useState } from 'react';

interface Props {
  driverWallet: string;
  rideId: string;
  onSubmit: (stars: number, note: string) => Promise<void>;
  onSkip: () => void;
}

export function RatingModal({ driverWallet, onSubmit, onSkip }: Props) {
  const [stars, setStars] = useState(0);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [hover, setHover] = useState(0);

  const handleSubmit = async () => {
    if (!stars) return;
    setSubmitting(true);
    await onSubmit(stars, note);
    setSubmitting(false);
  };

  const truncAddr = (a: string) => `${a.slice(0, 8)}…${a.slice(-6)}`;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-2xl w-full max-w-sm p-6 space-y-5 border border-slate-600">
        <div className="text-center">
          <div className="text-3xl mb-1">⭐</div>
          <h2 className="text-lg font-bold text-white">Rate Your Driver</h2>
          <p className="text-xs text-slate-400 mt-1 font-mono">{truncAddr(driverWallet)}</p>
        </div>

        {/* Star selector */}
        <div className="flex justify-center gap-2">
          {[1, 2, 3, 4, 5].map(s => (
            <button
              key={s}
              onClick={() => setStars(s)}
              onMouseEnter={() => setHover(s)}
              onMouseLeave={() => setHover(0)}
              className="text-3xl transition-transform hover:scale-110"
            >
              <span className={(hover || stars) >= s ? 'text-amber-400' : 'text-slate-600'}>★</span>
            </button>
          ))}
        </div>

        {stars > 0 && (
          <p className="text-center text-sm text-slate-300">
            {['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent!'][stars]}
          </p>
        )}

        <textarea
          value={note}
          onChange={e => setNote(e.target.value.slice(0, 80))}
          placeholder="Leave a note (optional)"
          rows={2}
          className="w-full bg-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm resize-none border border-slate-600 focus:border-blue-500 outline-none"
        />
        <div className="text-right text-xs text-slate-500">{note.length}/80</div>

        <button
          onClick={handleSubmit}
          disabled={!stars || submitting}
          className="w-full py-3 bg-amber-500 hover:bg-amber-400 disabled:bg-slate-600 text-black font-bold rounded-xl transition-colors"
        >
          {submitting ? 'Submitting…' : 'Submit Rating'}
        </button>

        <button onClick={onSkip} className="w-full text-center text-xs text-slate-500 hover:text-slate-300 transition-colors">
          Skip
        </button>
      </div>
    </div>
  );
}
