import algosdk from 'algosdk';
import type { Currency } from '../types';

const NETWORKS = {
  testnet: {
    algodServer: 'https://testnet-api.algonode.cloud',
    indexerServer: 'https://testnet-idx.algonode.cloud',
    port: '',
    token: '',
  },
  mainnet: {
    algodServer: 'https://mainnet-api.algonode.cloud',
    indexerServer: 'https://mainnet-idx.algonode.cloud',
    port: '',
    token: '',
  },
};

export type Network = 'testnet' | 'mainnet';

export function getNetwork(): Network {
  return (import.meta.env.VITE_ALGORAND_NETWORK as Network) || 'testnet';
}

export function getAlgodClient() {
  const net = getNetwork();
  const cfg = NETWORKS[net];
  return new algosdk.Algodv2(cfg.token, cfg.algodServer, cfg.port);
}

export function getIndexerClient() {
  const net = getNetwork();
  const cfg = NETWORKS[net];
  return new algosdk.Indexer(cfg.token, cfg.indexerServer, cfg.port);
}

export function getUsdcAssetId(): number {
  const net = getNetwork();
  return net === 'mainnet'
    ? parseInt(import.meta.env.VITE_USDC_ASSET_ID_MAINNET || '31566704')
    : parseInt(import.meta.env.VITE_USDC_ASSET_ID_TESTNET || '10458941');
}

export function getExplorerUrl(txId: string): string {
  const net = getNetwork();
  return net === 'mainnet'
    ? `https://explorer.perawallet.app/tx/${txId}`
    : `https://testnet.explorer.perawallet.app/tx/${txId}`;
}

export interface AccountInfo {
  amount: bigint | number;
  assets: Array<{ assetId?: bigint | number; 'asset-id'?: bigint | number; amount: bigint | number }>;
  'min-balance'?: bigint | number;
  minBalance?: bigint | number;
}

function toNumber(v: bigint | number | undefined): number {
  if (v === undefined) return 0;
  return typeof v === 'bigint' ? Number(v) : v;
}

function assetIdOf(a: AccountInfo['assets'][number]): number {
  return toNumber(a.assetId ?? a['asset-id']);
}

export async function fetchAccountInfo(address: string): Promise<AccountInfo> {
  const client = getAlgodClient();
  return await client.accountInformation(address).do() as unknown as AccountInfo;
}

export async function checkUsdcOptIn(address: string): Promise<boolean> {
  try {
    const info = await fetchAccountInfo(address);
    const assetId = getUsdcAssetId();
    return (info.assets || []).some(a => assetIdOf(a) === assetId);
  } catch {
    return false;
  }
}

export async function checkAlgoBalance(address: string, requiredMicroAlgos: number): Promise<{ ok: boolean; balance: number; required: number }> {
  try {
    const info = await fetchAccountInfo(address);
    const minBalance = toNumber(info['min-balance'] ?? info.minBalance) || 100000;
    const spendable = toNumber(info.amount) - minBalance;
    const totalRequired = requiredMicroAlgos + 2000; // 2 txns × 1000 microAlgo fee each
    return { ok: spendable >= totalRequired, balance: spendable, required: totalRequired };
  } catch {
    return { ok: false, balance: 0, required: requiredMicroAlgos };
  }
}

export async function checkUsdcBalance(address: string, requiredMicroUsdc: number): Promise<{ ok: boolean; balance: number; required: number }> {
  try {
    const info = await fetchAccountInfo(address);
    const assetId = getUsdcAssetId();
    const asset = (info.assets || []).find(a => assetIdOf(a) === assetId);
    const balance = toNumber(asset?.amount) || 0;
    return { ok: balance >= requiredMicroUsdc, balance, required: requiredMicroUsdc };
  } catch {
    return { ok: false, balance: 0, required: requiredMicroUsdc };
  }
}

// Returns expected chain ID for the configured network
export function getExpectedChainId(): number {
  return getNetwork() === 'mainnet' ? 416001 : 416002;
}

export interface RidePaymentParams {
  riderAddress: string;
  driverAddress: string;
  feeWalletAddress: string;
  totalAmountMicroUnits: number;
  platformFeeAmountMicroUnits: number;
  currency: Currency;
  rideNote: string;
}

export async function buildPaymentTransactions(params: RidePaymentParams): Promise<algosdk.Transaction[]> {
  const client = getAlgodClient();
  const suggestedParams = await client.getTransactionParams().do();
  const noteBytes = new TextEncoder().encode(params.rideNote);
  const feeAmount = params.platformFeeAmountMicroUnits;
  const driverAmount = params.totalAmountMicroUnits - feeAmount;

  let txn1: algosdk.Transaction;
  let txn2: algosdk.Transaction;

  if (params.currency === 'ALGO') {
    txn1 = algosdk.makePaymentTxnWithSuggestedParamsFromObject({
      sender: params.riderAddress,
      receiver: params.driverAddress,
      amount: driverAmount,
      suggestedParams,
      note: noteBytes,
    });
    txn2 = algosdk.makePaymentTxnWithSuggestedParamsFromObject({
      sender: params.riderAddress,
      receiver: params.feeWalletAddress,
      amount: feeAmount,
      suggestedParams,
    });
  } else {
    const assetId = getUsdcAssetId();
    txn1 = algosdk.makeAssetTransferTxnWithSuggestedParamsFromObject({
      sender: params.riderAddress,
      receiver: params.driverAddress,
      assetIndex: assetId,
      amount: driverAmount,
      suggestedParams,
      note: noteBytes,
    });
    txn2 = algosdk.makeAssetTransferTxnWithSuggestedParamsFromObject({
      sender: params.riderAddress,
      receiver: params.feeWalletAddress,
      assetIndex: assetId,
      amount: feeAmount,
      suggestedParams,
    });
  }

  return algosdk.assignGroupID([txn1, txn2]);
}

export async function buildRatingTransaction(
  raterAddress: string,
  noteBytes: Uint8Array
): Promise<algosdk.Transaction[]> {
  const client = getAlgodClient();
  const suggestedParams = await client.getTransactionParams().do();
  const txn = algosdk.makePaymentTxnWithSuggestedParamsFromObject({
    sender: raterAddress,
    receiver: raterAddress,
    amount: 0,
    suggestedParams,
    note: noteBytes,
  });
  return [txn];
}

export async function pollForConfirmation(txId: string, timeoutSeconds = 60): Promise<boolean> {
  const client = getAlgodClient();
  const start = Date.now();
  while (Date.now() - start < timeoutSeconds * 1000) {
    try {
      const result = await client.pendingTransactionInformation(txId).do() as unknown as { confirmedRound?: bigint | number; 'confirmed-round'?: bigint | number };
      const round = result.confirmedRound ?? result['confirmed-round'];
      if (round && Number(round) > 0) return true;
    } catch { /* still pending */ }
    await new Promise(r => setTimeout(r, 3000));
  }
  return false;
}
