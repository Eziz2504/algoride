import { useState, useCallback, useRef } from 'react';
import { RideProvider, useRide } from './context/RideContext';
import { usePeraWallet } from './hooks/usePeraWallet';
import { useDriverSimulation } from './hooks/useDriverSimulation';
import { useRideHistory } from './hooks/useRideHistory';
import { useRatings } from './hooks/useRatings';
import { getLocationById, getRouteInfo } from './utils/routeCalc';
import { calculateFare } from './utils/fareCalc';
import { buildRatingNote, encodeRatingNote } from './utils/ratingNote';
import { buildRatingTransaction, getAlgodClient } from './utils/algorandPayment';
import { Header } from './components/Header';
import { RiderView } from './components/RiderView';
import { DriverView } from './components/DriverView';
import { AdminView } from './components/AdminView';
import { RideHistory } from './components/RideHistory';
import { RatingModal } from './components/RatingModal';
import type { AppRole, RideRecord, PathPoint } from './types';
import { v4 as uuidv4 } from 'uuid';

function AppInner() {
  const [role, setRole] = useState<AppRole>('rider');
  const { state, dispatch } = useRide();

  const riderWallet = usePeraWallet();
  const driverWallet = usePeraWallet();

  const { records, addRecord, updateRecord, clearHistory } = useRideHistory();
  const { ratings, addRating, getDriverRatings } = useRatings();

  const [showRatingModal, setShowRatingModal] = useState(false);
  const [completedRideId, setCompletedRideId] = useState<string | null>(null);
  const driverPathRef = useRef<PathPoint[]>([]);

  const handlePathPoint = useCallback((pt: PathPoint) => {
    driverPathRef.current.push(pt);
    dispatch({ type: 'RECORD_PATH_POINT', point: pt });
  }, [dispatch]);

  const handleArrivalCountdown = useCallback((s: number) => {
    dispatch({ type: 'SET_COUNTDOWN', seconds: s });
  }, [dispatch]);

  const handleProgressPercent = useCallback((p: number) => {
    dispatch({ type: 'SET_PROGRESS', percent: p });
  }, [dispatch]);

  const pickupLoc = state.pickupId ? getLocationById(state.pickupId) : null;
  const destLoc = state.destinationId ? getLocationById(state.destinationId) : null;
  const route = state.pickupId && state.destinationId ? getRouteInfo(state.pickupId, state.destinationId) : null;

  const arrivalDurationSec = route ? Math.max(route.durationMin * 0.3, 5) : 10;
  const rideDurationSec = route ? route.durationMin * 2 : 30;

  const { drivers, markDriverUnavailable, markDriverAvailable } = useDriverSimulation(
    state.assignedDriverId,
    pickupLoc?.lat ?? null,
    pickupLoc?.lng ?? null,
    destLoc?.lat ?? null,
    destLoc?.lng ?? null,
    state.status,
    arrivalDurationSec,
    rideDurationSec,
    handleArrivalCountdown,
    handleProgressPercent,
    handlePathPoint
  );

  const handleAcceptRide = useCallback((driverAddress: string, driverId: string) => {
    markDriverUnavailable(driverId);
    dispatch({ type: 'DRIVER_ACCEPT', driverAddress, assignedDriverId: driverId });
  }, [dispatch, markDriverUnavailable]);

  const handleRideComplete = useCallback((txnId: string | null) => {
    if (!state.fareBreakdown || !pickupLoc || !destLoc || !route) return;
    const algoFare = calculateFare(route.distanceKm, route.durationMin, state.surgeMultiplier, 'ALGO');
    const usdcFare = calculateFare(route.distanceKm, route.durationMin, state.surgeMultiplier, 'USDC');

    const record: RideRecord = {
      id: state.rideId ?? uuidv4(),
      timestamp: Date.now(),
      pickupId: state.pickupId!,
      destinationId: state.destinationId!,
      pickupName: pickupLoc.name,
      destinationName: destLoc.name,
      pickupLat: pickupLoc.lat,
      pickupLng: pickupLoc.lng,
      destinationLat: destLoc.lat,
      destinationLng: destLoc.lng,
      driverPath: [...driverPathRef.current],
      distanceKm: route.distanceKm,
      durationMin: route.durationMin,
      fareAlgo: algoFare.total,
      fareUsdc: usdcFare.total,
      currency: state.fareBreakdown.currency,
      fareTotal: state.fareBreakdown.total,
      surgeMultiplier: state.surgeMultiplier,
      platformFee: state.fareBreakdown.platformFee,
      driverEarnings: state.fareBreakdown.driverEarnings,
      txnId,
      driverWallet: driverWallet.address ?? state.driverAddress ?? '',
      riderWallet: riderWallet.address ?? state.riderAddress ?? '',
      driverRating: null,
      ratingNote: '',
      ratingTxnId: null,
    };

    addRecord(record);
    driverPathRef.current = [];
    if (state.assignedDriverId) markDriverAvailable(state.assignedDriverId);
    setCompletedRideId(record.id);
    setShowRatingModal(true);
  }, [state, pickupLoc, destLoc, route, addRecord, markDriverAvailable, riderWallet.address, driverWallet.address]);

  const handleRatingSubmit = useCallback(async (stars: number, note: string) => {
    if (!completedRideId) return;
    const record = records.find(r => r.id === completedRideId);
    if (!record) return;

    addRating(record.driverWallet, stars, note);
    let ratingTxnId: string | null = null;
    try {
      if (riderWallet.address) {
        const noteData = buildRatingNote({ rideId: record.id, rating: stars, note, driverWallet: record.driverWallet, riderWallet: record.riderWallet });
        const noteBytes = encodeRatingNote(noteData);
        const txns = await buildRatingTransaction(riderWallet.address, noteBytes);
        const signedTxns = await riderWallet.signTransactions(txns);
        const client = getAlgodClient();
        const { txid } = await client.sendRawTransaction(signedTxns).do() as unknown as { txid: string };
        ratingTxnId = txid;
      }
    } catch { /* rating still saved locally */ }

    updateRecord(record.id, { driverRating: stars, ratingNote: note, ratingTxnId });
    setShowRatingModal(false);
  }, [completedRideId, records, addRating, riderWallet, updateRecord]);

  const handleSubmitRatingForHistory = useCallback(async (
    rideId: string, stars: number, note: string, driverWalletAddr: string, riderWalletAddr: string,
  ): Promise<string | null> => {
    addRating(driverWalletAddr, stars, note);
    try {
      if (riderWallet.address) {
        const noteData = buildRatingNote({ rideId, rating: stars, note, driverWallet: driverWalletAddr, riderWallet: riderWalletAddr });
        const noteBytes = encodeRatingNote(noteData);
        const txns = await buildRatingTransaction(riderWallet.address, noteBytes);
        const signedTxns = await riderWallet.signTransactions(txns);
        const client = getAlgodClient();
        const { txid } = await client.sendRawTransaction(signedTxns).do() as unknown as { txid: string };
        return txid;
      }
    } catch { /* swallow */ }
    return null;
  }, [addRating, riderWallet]);

  const handleNetworkToggle = () => {
    const current = import.meta.env.VITE_ALGORAND_NETWORK || 'testnet';
    alert(`To switch networks, update VITE_ALGORAND_NETWORK in .env to "${current === 'testnet' ? 'mainnet' : 'testnet'}" and restart the dev server.`);
  };

  const driverAggregateRatings = driverWallet.address ? getDriverRatings(driverWallet.address) : null;
  const currentWalletForHistory = role === 'driver' ? driverWallet.address : riderWallet.address;

  return (
    <div className="min-h-screen bg-slate-900">
      <Header role={role} onRoleChange={setRole} onNetworkToggle={handleNetworkToggle} />
      <main className="max-w-4xl mx-auto px-4 py-6">
        {role === 'rider' && (
          <RiderView
            walletAddress={riderWallet.address}
            walletConnecting={riderWallet.connecting}
            networkMismatch={riderWallet.networkMismatch}
            onConnect={riderWallet.connect}
            onDisconnect={riderWallet.disconnect}
            signTransactions={riderWallet.signTransactions}
            drivers={drivers}
            assignedDriverId={state.assignedDriverId}
            onRideComplete={handleRideComplete}
            setNetworkMismatch={riderWallet.setNetworkMismatch}
          />
        )}
        {role === 'driver' && (
          <DriverView
            walletAddress={driverWallet.address}
            walletConnecting={driverWallet.connecting}
            networkMismatch={driverWallet.networkMismatch}
            onConnect={driverWallet.connect}
            onDisconnect={driverWallet.disconnect}
            drivers={drivers}
            assignedDriverId={state.assignedDriverId}
            onAcceptRide={handleAcceptRide}
            completedRides={records}
            ratings={driverAggregateRatings}
          />
        )}
        {role === 'admin' && (
          <AdminView records={records} ratings={ratings} currentStatus={state.status} />
        )}
        {role === 'history' && (
          <RideHistory
            records={records}
            currentWallet={currentWalletForHistory}
            onClearAll={clearHistory}
            onUpdateRecord={updateRecord}
            onSubmitRating={handleSubmitRatingForHistory}
          />
        )}
      </main>
      {showRatingModal && state.driverAddress && completedRideId && (
        <RatingModal
          driverWallet={state.driverAddress}
          rideId={completedRideId}
          onSubmit={handleRatingSubmit}
          onSkip={() => setShowRatingModal(false)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <RideProvider>
      <AppInner />
    </RideProvider>
  );
}
