export interface RatingNoteData {
  type: 'ride_rating';
  rideId: string;
  rating: number;
  note: string;
  driverWallet: string;
  riderWallet: string;
  timestamp: number;
}

export function encodeRatingNote(data: RatingNoteData): Uint8Array {
  const json = JSON.stringify(data);
  if (json.length > 1024) throw new Error('Rating note exceeds 1024 bytes');
  return new TextEncoder().encode(json);
}

export function buildRatingNote(params: Omit<RatingNoteData, 'type' | 'timestamp'>): RatingNoteData {
  return { type: 'ride_rating', timestamp: Date.now(), ...params };
}
