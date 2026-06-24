import { useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { LOCATIONS } from '../locations';
import { useRide } from '../context/RideContext';
import { useFareCalculator } from '../hooks/useFareCalculator';
import { useSurge } from '../hooks/useSurge';
import { toMicroUnits } from '../utils/fareCalc';
import { getLocationById } from '../utils/routeCalc';
import { buildRideNoteBase64 } from '../utils/qrGenerator';
import { checkUsdcOptIn, checkAlgoBalance, checkUsdcBalance, buildPaymentTransactions, pollForConfirmation, getAlgodClient } from '../utils/algorandPayment';
import { WalletConnect } from './WalletConnect';
import { FareCalculator } from './FareCalculator';
import { SurgeBadge } from './SurgeBadge';
import { LeafletMap } from './LeafletMap';
import { QRScanner } from './QRScanner';
import { Receipt } from './Receipt';
import { RideStateIndicator } from './RideStateIndicator';
import type { Currency, SimulatedDriver } from '../types';

const FEE_WALLET = import.meta.env.VITE_FEE_WALLET_ADDRESS as string;

interface Props {
  walletAddress: string | null;
  walletConnecting: boolean;
  networkMismatch: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  signTransactions: (txns: import('algosdk').Transaction[]) => Promise<Uint8Array[]>;
  drivers: SimulatedDriver[];
  assignedDriverId: string | null;
  onRideComplete: (txnId: string | null) => void;
  setNetworkMismatch: (v: boolean) => void;
}

export function RiderView({
  walletAddress,
  walletConnecting,
  networkMismatch,
  onConnect,
  onDisconnect,
  signTransactions,
  drivers,
  assignedDriverId,
  onRideComplete,
  setNetworkMismatch,
}: Props) {
  const { state, dispatch } = useRide();
  const surge = useSurge();
  const [guardError, setGuardError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);

  const { fare: algoFare } = useFareCalculator(state.pickupId, state.destinationId, surge.multiplier, 'ALGO');
  const { fare: usdcFare } = useFareCalculator(state.pickupId, state.destinationId, surge.multiplier, 'USDC');
  const { fare, distanceKm, durationMin } = useFareCalculator(state.pickupId, state.destinationId, surge.multiplier, state.currency);

  const handleRequestRide = useCallback(async () => {
    if (!walletAddress || !fare || !state.pickupId || !state.destinationId) return;
    setGuardError(null);
    setChecking(true);

    // Payment guards
    const microUnits = toMicroUnits(fare.total);
    if (fare.currency === 'USDC') {
      const optedIn = await checkUsdcOptIn(walletAddress);
      if (!optedIn) {
        const assetId = import.meta.env.VITE_USDC_ASSET_ID_TESTNET || '10458941';
        setGuardError(`Your wallet has not opted into USDC (ASA ${assetId}). Open Pera Wallet → Assets → Add USDC, then try again.`);
        setChecking(false);
        return;
      }
      const bal = await checkUsdcBalance(walletAddress, microUnits);
      if (!bal.ok) {
        const have = (bal.balance / 1_000_000).toFixed(4);
        const need = (bal.required / 1_000_000).toFixed(4);
        setGuardError(`Insufficient USDC. You have ${have} USDC but need ${need} USDC.`);
        setChecking(false);
        return;
      }
    } else {
      const bal = await checkAlgoBalance(walletAddress, microUnits);
      if (!bal.ok) {
        const have = (bal.balance / 1_000_000).toFixed(4);
        const need = (bal.required / 1_000_000).toFixed(4);
        setGuardError(`Insufficient ALGO. You have ${have} ALGO spendable but need ${need} ALGO (fare + 0.002 network fee). Top up via the Testnet Faucet.`);
        setChecking(false);
        return;
      }
    }

    setChecking(false);
    const rideId = uuidv4();
    dispatch({ type: 'SET_FARE', fare });
    dispatch({ type: 'SET_SURGE', multiplier: surge.multiplier });
    dispatch({ type: 'REQUEST_RIDE', rideId, riderAddress: walletAddress });
  }, [walletAddress, fare, state.pickupId, state.destinationId, surge.multiplier, dispatch]);

  const handleQRScan = useCallback(async (result: string) => {
    if (!walletAddress || !fare || !state.rideId || !state.driverAddress) return;
    setPaying(true);
    setPaymentError(null);
    try {
      const microUnits = toMicroUnits(fare.total);
      const noteBase64 = buildRideNoteBase64({
        rideId: state.rideId,
        riderId: walletAddress,
        driverId: state.driverAddress,
        fareAmount: fare.total,
        currency: fare.currency,
        surgeMultiplier: fare.surgeMultiplier,
        pickup: state.pickupId ?? '',
        destination: state.destinationId ?? '',
      });
      const txns = await buildPaymentTransactions({
        riderAddress: walletAddress,
        driverAddress: state.driverAddress,
        feeWalletAddress: FEE_WALLET,
        totalAmountMicroUnits: microUnits,
        platformFeeAmountMicroUnits: toMicroUnits(fare.platformFee),
        currency: fare.currency,
        rideNote: noteBase64,
      });
      let signedTxns: Uint8Array[];
      try {
        signedTxns = await signTransactions(txns);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        if (msg.includes('chain') || msg.includes('network')) setNetworkMismatch(true);
        throw e;
      }
      const client = getAlgodClient();
      const { txid } = await client.sendRawTransaction(signedTxns).do() as unknown as { txid: string };
      const confirmed = await pollForConfirmation(txid, 60);
      if (confirmed) {
        dispatch({ type: 'COMPLETE_RIDE', txnId: txid });
        onRideComplete(txid);
        setShowReceipt(true);
      } else {
        setPaymentError('Transaction timed out. Check the explorer for confirmation.');
        dispatch({ type: 'COMPLETE_RIDE', txnId: txid });
        onRideComplete(txid);
      }
    } catch (err: unknown) {
      setPaymentError(err instanceof Error ? err.message : 'Payment failed');
    } finally {
      setPaying(false);
    }
    void result;
  }, [walletAddress, fare, state, signTransactions, dispatch, onRideComplete, setNetworkMismatch]);

  const assignedDriver = drivers.find(d => d.id === assignedDriverId);

  const pickupLoc = state.pickupId ? getLocationById(state.pickupId) : null;
  const destLoc = state.destinationId ? getLocationById(state.destinationId) : null;

  const canRequest = !!(walletAddress && fare && state.pickupId && state.destinationId && state.status === 'IDLE');

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <RideStateIndicator status={state.status} />
          <SurgeBadge surge={surge} />
        </div>
        <WalletConnect
          address={walletAddress}
          connecting={walletConnecting}
          networkMismatch={networkMismatch}
          onConnect={onConnect}
          onDisconnect={onDisconnect}
          label="Connect Rider Wallet"
        />
      </div>

      {/* Location selectors */}
      {state.status === 'IDLE' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Pickup location</label>
            <select
              value={state.pickupId ?? ''}
              onChange={e => dispatch({ type: 'SET_PICKUP', pickupId: e.target.value })}
              className="w-full bg-slate-700 border border-slate-600 text-slate-200 rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Select pickup...</option>
              {LOCATIONS.filter(l => l.id !== state.destinationId).map(l => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Destination</label>
            <select
              value={state.destinationId ?? ''}
              onChange={e => dispatch({ type: 'SET_DESTINATION', destinationId: e.target.value })}
              className="w-full bg-slate-700 border border-slate-600 text-slate-200 rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Select destination...</option>
              {LOCATIONS.filter(l => l.id !== state.pickupId).map(l => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Route info */}
      {pickupLoc && destLoc && (
        <div className="flex gap-4 text-sm text-slate-300 bg-slate-800/50 rounded-lg px-4 py-2">
          <span>📍 {pickupLoc.name}</span>
          <span className="text-slate-500">→</span>
          <span>🏁 {destLoc.name}</span>
        </div>
      )}

      {/* Fare card */}
      {fare && algoFare && usdcFare && (
        <FareCalculator
          fare={fare}
          algoFare={algoFare}
          usdcFare={usdcFare}
          currency={state.currency}
          onCurrencyChange={(c: Currency) => dispatch({ type: 'SET_CURRENCY', currency: c })}
          distanceKm={distanceKm}
          durationMin={durationMin}
        />
      )}

      {/* Guard error */}
      {guardError && (
        <div className="bg-red-900/40 border border-red-700 rounded-xl p-3 text-sm text-red-300">
          {guardError}
        </div>
      )}

      {/* Request ride button */}
      {state.status === 'IDLE' && (
        <button
          onClick={handleRequestRide}
          disabled={!canRequest || checking}
          className="w-full py-4 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-bold rounded-xl transition-colors text-lg"
        >
          {checking ? 'Checking balance...' : !walletAddress ? 'Connect wallet to request' : 'Request Ride'}
        </button>
      )}

      {/* Driver ETA */}
      {state.status === 'DRIVER_ACCEPTED' && (
        <div className="bg-blue-900/30 border border-blue-700 rounded-xl p-4 text-center">
          <div className="text-sm text-blue-300">Driver is on the way</div>
          {state.arrivalCountdown > 0 && (
            <div className="text-2xl font-bold text-white mt-1">
              Arriving in {state.arrivalCountdown}s
            </div>
          )}
          {assignedDriver && (
            <div className="text-xs text-slate-400 mt-1 font-mono">
              Driver: {state.driverAddress?.slice(0, 8)}...
            </div>
          )}
        </div>
      )}

      {/* Ride in progress */}
      {state.status === 'IN_PROGRESS' && (
        <div className="space-y-3">
          <div className="bg-green-900/30 border border-green-700 rounded-xl p-4">
            <div className="flex justify-between text-sm text-green-300 mb-2">
              <span>Ride in progress</span>
              <span>{state.progressPercent}%</span>
            </div>
            <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 rounded-full transition-all"
                style={{ width: `${state.progressPercent}%` }}
              />
            </div>
          </div>

          <div className="bg-slate-800 rounded-xl p-4 space-y-2 border border-slate-700">
            <p className="text-sm text-slate-300 text-center">
              Scan the QR code shown on the driver's screen to pay
            </p>
            {paying && (
              <div className="text-center text-blue-400 animate-pulse">Processing payment...</div>
            )}
            {paymentError && (
              <div className="text-red-400 text-sm text-center">{paymentError}</div>
            )}
            {!paying && <QRScanner onScan={handleQRScan} />}
          </div>
        </div>
      )}

      {/* Cancel button */}
      {(state.status === 'REQUESTED' || state.status === 'DRIVER_ACCEPTED') && (
        <button
          onClick={() => dispatch({ type: 'CANCEL_RIDE' })}
          className="w-full py-2.5 bg-red-900/40 hover:bg-red-800/60 border border-red-800 text-red-400 font-semibold rounded-xl transition-colors text-sm"
        >
          Cancel Ride
          {state.status === 'DRIVER_ACCEPTED' && fare && (
            <span className="ml-1 text-xs">
              ({state.currency === 'ALGO' ? '0.2 ALGO' : '$0.04 USDC'} cancellation fee)
            </span>
          )}
        </button>
      )}

      {/* Map */}
      <LeafletMap
        pickupId={state.pickupId}
        destinationId={state.destinationId}
        drivers={drivers}
        assignedDriverId={assignedDriverId}
        height={400}
      />

      {/* Receipt modal */}
      {showReceipt && state.fareBreakdown && (
        <Receipt
          txnId={state.txnId}
          fare={state.fareBreakdown}
          pickup={pickupLoc?.name ?? state.pickupId ?? ''}
          destination={destLoc?.name ?? state.destinationId ?? ''}
          onClose={() => setShowReceipt(false)}
        />
      )}
    </div>
  );
}
