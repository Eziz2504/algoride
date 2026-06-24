import { useCallback, useState } from 'react';
import algosdk from 'algosdk';
import {
  buildPaymentTransactions,
  buildRatingTransaction,
  pollForConfirmation,
  checkAlgoBalance,
  checkUsdcBalance,
  checkUsdcOptIn,
  getExplorerUrl,
  getNetwork,
} from '../utils/algorandPayment';
import { toMicroUnits } from '../utils/fareCalc';
import { buildRideNoteBase64 } from '../utils/qrGenerator';
import { encodeRatingNote, buildRatingNote } from '../utils/ratingNote';
import type { Currency, FareBreakdown } from '../types';

const FEE_WALLET = import.meta.env.VITE_FEE_WALLET_ADDRESS as string;

export interface PaymentGuardResult {
  ok: boolean;
  error?: string;
}

export function useAlgorand(signTransactions: (txns: algosdk.Transaction[]) => Promise<Uint8Array[]>) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runPaymentGuards = useCallback(async (
    riderAddress: string,
    fare: FareBreakdown,
  ): Promise<PaymentGuardResult> => {
    const microUnits = toMicroUnits(fare.total);
    if (fare.currency === 'USDC') {
      const optedIn = await checkUsdcOptIn(riderAddress);
      if (!optedIn) {
        return { ok: false, error: 'Your wallet has not opted into USDC (ASA ' + (getNetwork() === 'mainnet' ? '31566704' : '10458941') + '). Open Pera Wallet → Assets → Add USDC, then try again.' };
      }
      const bal = await checkUsdcBalance(riderAddress, microUnits);
      if (!bal.ok) {
        const have = (bal.balance / 1_000_000).toFixed(4);
        const need = (bal.required / 1_000_000).toFixed(4);
        return { ok: false, error: `Insufficient USDC. You have ${have} USDC but need ${need} USDC. Top up your wallet and try again.` };
      }
    } else {
      const bal = await checkAlgoBalance(riderAddress, microUnits);
      if (!bal.ok) {
        const have = (bal.balance / 1_000_000).toFixed(4);
        const need = (bal.required / 1_000_000).toFixed(4);
        return { ok: false, error: `Insufficient ALGO. You have ${have} ALGO spendable but need ${need} ALGO (fare + 0.002 network fee). Top up via the Testnet Faucet and try again.` };
      }
    }
    return { ok: true };
  }, []);

  const submitPayment = useCallback(async (params: {
    rideId: string;
    riderAddress: string;
    driverAddress: string;
    fare: FareBreakdown;
    pickup: string;
    destination: string;
    surgeMultiplier: number;
  }): Promise<{ txnId: string | null; error?: string }> => {
    setSubmitting(true);
    setError(null);
    try {
      const microUnits = toMicroUnits(params.fare.total);
      const noteBase64 = buildRideNoteBase64({
        rideId: params.rideId,
        riderId: params.riderAddress,
        driverId: params.driverAddress,
        fareAmount: params.fare.total,
        currency: params.fare.currency,
        surgeMultiplier: params.surgeMultiplier,
        pickup: params.pickup,
        destination: params.destination,
      });

      const txns = await buildPaymentTransactions({
        riderAddress: params.riderAddress,
        driverAddress: params.driverAddress,
        feeWalletAddress: FEE_WALLET,
        totalAmountMicroUnits: microUnits,
        platformFeeAmountMicroUnits: toMicroUnits(params.fare.platformFee),
        currency: params.fare.currency,
        rideNote: noteBase64,
      });

      const signedTxns = await signTransactions(txns);
      const client = (await import('../utils/algorandPayment')).getAlgodClient();
      const { txid } = await client.sendRawTransaction(signedTxns).do() as unknown as { txid: string };
      const confirmed = await pollForConfirmation(txid);
      if (!confirmed) return { txnId: txid, error: 'Transaction timed out waiting for confirmation' };
      return { txnId: txid };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Transaction failed';
      setError(msg);
      return { txnId: null, error: msg };
    } finally {
      setSubmitting(false);
    }
  }, [signTransactions]);

  const submitRating = useCallback(async (params: {
    rideId: string;
    rating: number;
    note: string;
    driverWallet: string;
    riderWallet: string;
  }): Promise<{ txnId: string | null; error?: string }> => {
    setSubmitting(true);
    try {
      const noteData = buildRatingNote(params);
      const noteBytes = encodeRatingNote(noteData);
      const txns = await buildRatingTransaction(params.riderWallet, noteBytes);
      const signedTxns = await signTransactions(txns);
      const client = (await import('../utils/algorandPayment')).getAlgodClient();
      const { txid } = await client.sendRawTransaction(signedTxns).do() as unknown as { txid: string };
      return { txnId: txid };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Rating submission failed';
      return { txnId: null, error: msg };
    } finally {
      setSubmitting(false);
    }
  }, [signTransactions]);

  return { submitting, error, runPaymentGuards, submitPayment, submitRating, getExplorerUrl };
}

export type { Currency };
