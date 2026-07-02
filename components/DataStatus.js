import { Loader2, AlertTriangle, RefreshCw } from "lucide-react";

export default function DataStatus({ loading, error, retry }) {
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream px-4">
        <div className="max-w-sm text-center">
          <div className="w-12 h-12 rounded-full bg-[#FBEAEA] flex items-center justify-center mx-auto mb-4">
            <AlertTriangle size={22} className="text-[#B23A3A]" />
          </div>
          <h2 className="font-display text-lg text-teal mb-2">Gagal memuat data</h2>
          <p className="text-sm text-[#6B7280] mb-5">{error}</p>
          <button
            onClick={retry}
            className="inline-flex items-center gap-2 bg-teal text-white text-sm font-medium px-5 py-2.5 rounded-lg hover:bg-[#093f3b] transition-colors"
          >
            <RefreshCw size={15} /> Coba Lagi
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="min-h-screen flex items-center justify-center bg-cream">
      <div className="flex flex-col items-center gap-3 text-teal">
        <Loader2 className="animate-spin" size={28} />
        <span className="text-sm">Memuat data...</span>
      </div>
    </div>
  );
}
