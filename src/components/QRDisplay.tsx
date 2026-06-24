interface Props {
  dataUrl: string | null;
  loading?: boolean;
}

export function QRDisplay({ dataUrl, loading }: Props) {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-48 bg-slate-700/50 rounded-xl">
        <div className="animate-spin text-3xl">⏳</div>
      </div>
    );
  }
  if (!dataUrl) return null;
  return (
    <div className="flex flex-col items-center gap-3 p-4 bg-white rounded-xl">
      <img src={dataUrl} alt="Payment QR Code" className="w-full max-w-[300px] h-auto" />
      <p className="text-slate-700 text-xs text-center">Ask rider to scan with Pera Wallet</p>
    </div>
  );
}
