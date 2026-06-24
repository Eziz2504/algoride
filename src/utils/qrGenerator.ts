import QRCode from 'qrcode';
import type { Currency } from '../types';
import { getUsdcAssetId } from './algorandPayment';

export interface AlgorandQRParams {
  driverWallet: string;
  amountMicroAlgo: number;
  noteBase64: string;
  currency: Currency;
  assetAmountMicro?: number;
}

export function buildAlgorandURI(params: AlgorandQRParams): string {
  const encodedNote = encodeURIComponent(params.noteBase64);
  if (params.currency === 'USDC' && params.assetAmountMicro !== undefined) {
    const assetId = getUsdcAssetId();
    return `algorand://${params.driverWallet}?asset=${assetId}&amount=${params.assetAmountMicro}&note=${encodedNote}&fee=1000`;
  }
  return `algorand://${params.driverWallet}?amount=${params.amountMicroAlgo}&note=${encodedNote}&fee=1000`;
}

export async function generateQRDataURL(uri: string): Promise<string> {
  return QRCode.toDataURL(uri, {
    width: 300,
    margin: 2,
    color: { dark: '#000000', light: '#ffffff' },
  });
}

export function buildRideNoteBase64(params: {
  rideId: string;
  riderId: string;
  driverId: string;
  fareAmount: number;
  currency: Currency;
  surgeMultiplier: number;
  pickup: string;
  destination: string;
}): string {
  const note = JSON.stringify({ ...params, timestamp: Date.now() });
  return btoa(unescape(encodeURIComponent(note)));
}
