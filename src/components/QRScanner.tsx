import { useEffect, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';

interface Props {
  onScan: (result: string) => void;
  onError?: (err: string) => void;
}

export function QRScanner({ onScan, onError }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const scanner = new Html5QrcodeScanner(
      'qr-scanner-container',
      { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 },
      false
    );
    scannerRef.current = scanner;
    scanner.render(
      (decodedText) => { onScan(decodedText); scanner.clear().catch(() => {}); },
      (errMsg) => { onError?.(errMsg); }
    );
    return () => { scanner.clear().catch(() => {}); };
  }, [onScan, onError]);

  return (
    <div className="bg-slate-800 rounded-xl overflow-hidden p-2">
      <div id="qr-scanner-container" ref={containerRef} />
      <p className="text-center text-xs text-slate-400 mt-2">
        Point camera at the QR code shown on the driver's screen
      </p>
    </div>
  );
}
