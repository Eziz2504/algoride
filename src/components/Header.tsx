import type { AppRole } from '../types';
import { getNetwork } from '../utils/algorandPayment';

interface Props {
  role: AppRole;
  onRoleChange: (r: AppRole) => void;
  onNetworkToggle: () => void;
}

const TABS: { id: AppRole; label: string }[] = [
  { id: 'rider', label: 'Rider' },
  { id: 'driver', label: 'Driver' },
  { id: 'admin', label: 'Admin' },
  { id: 'history', label: 'History' },
];

export function Header({ role, onRoleChange, onNetworkToggle }: Props) {
  const network = getNetwork();

  return (
    <header className="bg-slate-900 border-b border-slate-700 px-4 py-3">
      <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-xl font-black text-white tracking-tight">
            Algo<span className="text-blue-400">Ride</span>
          </span>
          <span className="text-xs text-slate-500 hidden sm:block">Taichung, Taiwan</span>
        </div>

        <nav className="flex rounded-xl overflow-hidden border border-slate-700 bg-slate-800">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => onRoleChange(tab.id)}
              className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                role === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <button
          onClick={onNetworkToggle}
          className={`text-xs px-3 py-1.5 rounded-lg font-semibold border transition-colors ${
            network === 'mainnet'
              ? 'bg-green-900/40 border-green-700 text-green-400 hover:bg-green-800/40'
              : 'bg-slate-700 border-slate-600 text-slate-400 hover:bg-slate-600'
          }`}
        >
          {network === 'mainnet' ? 'Mainnet' : 'Testnet'}
        </button>
      </div>
    </header>
  );
}
