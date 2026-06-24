import { useState, useEffect, useRef, useCallback } from 'react';
import { PeraWalletConnect } from '@perawallet/connect';
import { getExpectedChainId } from '../utils/algorandPayment';
import type { Transaction } from 'algosdk';

interface SignerTransaction { txn: Transaction; signers?: string[]; }

const pera = new PeraWalletConnect({ shouldShowSignTxnToast: true });

export interface WalletState {
  address: string | null;
  connecting: boolean;
  error: string | null;
  networkMismatch: boolean;
}

export function usePeraWallet() {
  const [state, setState] = useState<WalletState>({
    address: null,
    connecting: false,
    error: null,
    networkMismatch: false,
  });
  const peraRef = useRef(pera);

  // Try to reconnect existing session on mount
  useEffect(() => {
    peraRef.current.reconnectSession().then(accounts => {
      if (accounts.length > 0) {
        setState(s => ({ ...s, address: accounts[0] }));
        checkNetwork();
      }
    }).catch(() => { /* no previous session */ });

    peraRef.current.connector?.on('disconnect', () => {
      setState(s => ({ ...s, address: null, networkMismatch: false }));
    });
  }, []);

  const checkNetwork = useCallback(async () => {
    // Pera Wallet v1.x doesn't expose chain ID directly after connect,
    // so we probe by checking if the account exists on our configured network.
    // A simpler heuristic: warn if testnet/mainnet env doesn't match.
    // Real mismatch detection happens when txn submission fails.
    const expected = getExpectedChainId();
    // Chain 416002 = testnet, 416001 = mainnet
    // We can't read the wallet's current chain without a transaction attempt,
    // so we rely on the env var and warn the user via a banner instead.
    // This flag will be set true if a transaction fails due to network mismatch.
    void expected;
  }, []);

  const connect = useCallback(async (): Promise<string | null> => {
    setState(s => ({ ...s, connecting: true, error: null }));
    try {
      const accounts = await peraRef.current.connect();
      const addr = accounts[0] ?? null;
      setState(s => ({ ...s, address: addr, connecting: false }));
      return addr;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Connection failed';
      setState(s => ({ ...s, connecting: false, error: msg }));
      return null;
    }
  }, []);

  const disconnect = useCallback(async () => {
    await peraRef.current.disconnect();
    setState({ address: null, connecting: false, error: null, networkMismatch: false });
  }, []);

  const signTransactions = useCallback(async (txns: Transaction[]): Promise<Uint8Array[]> => {
    const signerTxns: SignerTransaction[] = txns.map(txn => ({ txn }));
    return peraRef.current.signTransaction([signerTxns]);
  }, []);

  const setNetworkMismatch = useCallback((val: boolean) => {
    setState(s => ({ ...s, networkMismatch: val }));
  }, []);

  return { ...state, connect, disconnect, signTransactions, setNetworkMismatch };
}
