interface Props {
  address: string | null;
  connecting: boolean;
  networkMismatch: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  label?: string;
}

export function WalletConnect({ address, connecting, networkMismatch, onConnect, onDisconnect, label = 'Connect Wallet' }: Props) {
  const network = import.meta.env.VITE_ALGORAND_NETWORK || 'testnet';

  return (
    <div className="flex flex-col items-end gap-1">
      {networkMismatch && (
        <div className="text-xs text-red-400 bg-red-900/40 border border-red-700 rounded px-2 py-1">
          Network mismatch — switch Pera Wallet to {network}
        </div>
      )}
      {address ? (
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-mono">
            {address.slice(0, 6)}…{address.slice(-4)}
          </span>
          <button
            onClick={onDisconnect}
            className="text-xs px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded-lg text-slate-200 transition-colors"
          >
            Disconnect
          </button>
        </div>
      ) : (
        <button
          onClick={onConnect}
          disabled={connecting}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-600 rounded-lg text-sm font-semibold text-white transition-colors"
        >
          {connecting ? 'Connecting…' : label}
        </button>
      )}
    </div>
  );
}
