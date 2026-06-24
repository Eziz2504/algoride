import { useState, useEffect } from 'react';
import { useRide } from '../context/RideContext';
import { getLocationById } from '../utils/routeCalc';
import { buildAlgorandURI, generateQRDataURL, buildRideNoteBase64 } from '../utils/qrGenerator';
import { toMicroUnits } from '../utils/fareCalc';
import { WalletConnect } from './WalletConnect';
import { QRDisplay } from './QRDisplay';
import { LeafletMap } from './LeafletMap';
import { RideStateIndicator } from './RideStateIndicator';
import { DriverRatings } from './DriverRatings';
import type { SimulatedDriver, RideRecord, RatingAggregate } from '../types';

interface Props {
  walletAddress: string | null;
  walletConnecting: boolean;
  networkMismatch: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  drivers: SimulatedDriver[];
  assignedDriverId: string | null;
  onAcceptRide: (driverAddress: string, driverId: string) => void;
  completedRides: RideRecord[];
  ratings: RatingAggregate | null;
}

export function DriverView({
  walletAddress,
  walletConnecting,
  networkMismatch,
  onConnect,
  onDisconnect,
  drivers,
  assignedDriverId,
  onAcceptRide,
  completedRides,
  ratings,
}: Props) {
  const { state, dispatch } = useRide();
  const [generatingQR, setGeneratingQR] = useState(false);

  const pickupLoc = state.pickupId ? getLocationById(state.pickupId) : null;
  const destLoc = state.destinationId ? getLocationById(state.destinationId) : null;

  // Earnings summary
  const todayRides = completedRides.filter(r => {
    const today = new Date();
    const rideDate = new Date(r.timestamp);
    return rideDate.toDateString() === today.toDateString() && r.driverWallet === walletAddress;
  });
  const algoEarned = todayRides.filter(r => r.currency === 'ALGO').reduce((s, r) => s + r.driverEarnings, 0);
  const usdcEarned = todayRides.filter(r => r.currency === 'USDC').reduce((s, r) => s + r.driverEarnings, 0);

  // Auto-generate QR when entering IN_PROGRESS
  useEffect(() => {
    if (state.status !== 'IN_PROGRESS' || !walletAddress || !state.fareBreakdown || !state.rideId || !state.riderAddress) return;
    if (state.qrDataUrl) return;
    const generate = async () => {
      setGeneratingQR(true);
      const fare = state.fareBreakdown!;
      const microUnits = toMicroUnits(fare.total);
      const noteBase64 = buildRideNoteBase64({
        rideId: state.rideId!,
        riderId: state.riderAddress!,
        driverId: walletAddress,
        fareAmount: fare.total,
        currency: fare.currency,
        surgeMultiplier: fare.surgeMultiplier,
        pickup: state.pickupId ?? '',
        destination: state.destinationId ?? '',
      });
      const uri = buildAlgorandURI({
        driverWallet: walletAddress,
        amountMicroAlgo: microUnits,
        noteBase64,
        currency: fare.currency,
        assetAmountMicro: fare.currency === 'USDC' ? microUnits : undefined,
      });
      const dataUrl = await generateQRDataURL(uri);
      dispatch({ type: 'SET_QR', dataUrl });
      setGeneratingQR(false);
    };
    generate();
  }, [state.status, walletAddress, state.fareBreakdown, state.rideId, state.riderAddress, state.qrDataUrl, dispatch, state.pickupId, state.destinationId]);

  const handleAccept = () => {
    if (!walletAddress) return;
    const nearestDriverId = drivers.find(d => d.available)?.id ?? 'driver_1';
    onAcceptRide(walletAddress, nearestDriverId);
    dispatch({ type: 'DRIVER_ACCEPT', driverAddress: walletAddress, assignedDriverId: nearestDriverId });
  };

  const handleStartRide = () => {
    dispatch({ type: 'START_RIDE' });
  };

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <RideStateIndicator status={state.status} />
        <WalletConnect
          address={walletAddress}
          connecting={walletConnecting}
          networkMismatch={networkMismatch}
          onConnect={onConnect}
          onDisconnect={onDisconnect}
          label="Connect Driver Wallet"
        />
      </div>

      {/* Incoming ride request */}
      {state.status === 'REQUESTED' && (
        <div className="bg-yellow-900/30 border border-yellow-600 rounded-xl p-5 space-y-4">
          <div className="text-yellow-300 font-semibold text-lg">New Ride Request</div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-slate-800/60 rounded-lg p-3">
              <div className="text-slate-500 text-xs">Pickup</div>
              <div className="text-white font-semibold">{pickupLoc?.name ?? 'Unknown'}</div>
              <div className="text-slate-400 text-xs">{pickupLoc?.description}</div>
            </div>
            <div className="bg-slate-800/60 rounded-lg p-3">
              <div className="text-slate-500 text-xs">Destination</div>
              <div className="text-white font-semibold">{destLoc?.name ?? 'Unknown'}</div>
              <div className="text-slate-400 text-xs">{destLoc?.description}</div>
            </div>
          </div>
          {state.fareBreakdown && (
            <div className="flex justify-between items-center text-sm text-slate-300">
              <span>Estimated fare</span>
              <span className="font-bold text-white text-base">
                {state.fareBreakdown.currency === 'ALGO'
                  ? state.fareBreakdown.total.toFixed(4) + ' ALGO'
                  : '$' + state.fareBreakdown.total.toFixed(4) + ' USDC'}
              </span>
            </div>
          )}
          <button
            onClick={handleAccept}
            disabled={!walletAddress}
            className="w-full py-3 bg-green-600 hover:bg-green-500 disabled:bg-slate-700 text-white font-bold rounded-xl transition-colors"
          >
            {walletAddress ? 'Accept Ride' : 'Connect wallet to accept'}
          </button>
        </div>
      )}

      {/* Driver accepted - waiting to start */}
      {state.status === 'DRIVER_ACCEPTED' && (
        <div className="bg-blue-900/30 border border-blue-700 rounded-xl p-5 space-y-3 text-center">
          <div className="text-blue-300 font-semibold">Heading to pickup</div>
          <div className="text-sm text-slate-300">
            {pickupLoc?.name} — {state.arrivalCountdown > 0 ? `Arriving in ${state.arrivalCountdown}s` : 'Arrived'}
          </div>
          <button
            onClick={handleStartRide}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-colors"
          >
            Start Ride
          </button>
        </div>
      )}

      {/* In progress - show QR */}
      {state.status === 'IN_PROGRESS' && (
        <div className="space-y-3">
          <div className="bg-green-900/30 border border-green-700 rounded-xl p-4">
            <div className="flex justify-between text-sm text-green-300 mb-2">
              <span>Ride in progress — {destLoc?.name}</span>
              <span>{state.progressPercent}%</span>
            </div>
            <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 rounded-full transition-all"
                style={{ width: `${state.progressPercent}%` }}
              />
            </div>
          </div>

          <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
            <h3 className="font-semibold text-slate-200 text-center">Payment QR Code</h3>
            <p className="text-xs text-slate-400 text-center">
              Show this to the rider to receive payment
            </p>
            <QRDisplay dataUrl={state.qrDataUrl} loading={generatingQR} />
            {state.fareBreakdown && (
              <div className="text-center text-sm text-slate-300">
                <span className="font-bold text-white">
                  {state.fareBreakdown.currency === 'ALGO'
                    ? state.fareBreakdown.total.toFixed(4) + ' ALGO'
                    : '$' + state.fareBreakdown.total.toFixed(4) + ' USDC'}
                </span>
                <span className="text-slate-500 text-xs ml-2">
                  (you receive {state.fareBreakdown.driverEarnings.toFixed(4)})
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Completed */}
      {state.status === 'COMPLETED' && (
        <div className="bg-emerald-900/30 border border-emerald-700 rounded-xl p-5 text-center space-y-2">
          <div className="text-3xl">✅</div>
          <div className="text-emerald-300 font-bold text-lg">Ride Complete</div>
          {state.fareBreakdown && (
            <div className="text-slate-300 text-sm">
              You earned{' '}
              <span className="text-white font-semibold">
                {state.fareBreakdown.driverEarnings.toFixed(4)} {state.fareBreakdown.currency}
              </span>
            </div>
          )}
          <button
            onClick={() => dispatch({ type: 'RESET' })}
            className="mt-2 px-6 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-sm transition-colors"
          >
            Ready for next ride
          </button>
        </div>
      )}

      {/* Map */}
      <LeafletMap
        pickupId={state.pickupId}
        destinationId={state.destinationId}
        drivers={drivers}
        assignedDriverId={assignedDriverId}
        height={350}
      />

      {/* Earnings summary */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
        <h3 className="font-semibold text-slate-200 text-sm">Today's Earnings</h3>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="bg-slate-700/50 rounded-lg p-3">
            <div className="text-2xl font-bold text-white">{todayRides.length}</div>
            <div className="text-xs text-slate-400">Rides</div>
          </div>
          <div className="bg-slate-700/50 rounded-lg p-3">
            <div className="text-lg font-bold text-white">{algoEarned.toFixed(3)}</div>
            <div className="text-xs text-slate-400">ALGO</div>
          </div>
          <div className="bg-slate-700/50 rounded-lg p-3">
            <div className="text-lg font-bold text-white">${usdcEarned.toFixed(3)}</div>
            <div className="text-xs text-slate-400">USDC</div>
          </div>
        </div>
      </div>

      {/* Ratings */}
      {walletAddress && (
        <DriverRatings aggregate={ratings} driverWallet={walletAddress} />
      )}
    </div>
  );
}
