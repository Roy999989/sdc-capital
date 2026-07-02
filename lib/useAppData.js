import { useEffect, useState, useCallback } from "react";
import { subscribeStructure, subscribeTransactions, subscribeRencana, ensureStructureExists } from "./firestore";

const TIMEOUT_MS = 12000;

export function useAppData() {
  const [structure, setStructure] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [rencana, setRencana] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryKey, setRetryKey] = useState(0);

  const retry = useCallback(() => {
    setError(null);
    setLoading(true);
    setRetryKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let loaded = { structure: false, transactions: false, rencana: false };

    const checkDone = () => {
      if (!cancelled && loaded.structure && loaded.transactions && loaded.rencana) {
        setLoading(false);
      }
    };

    const handleError = (source) => (err) => {
      if (cancelled) return;
      console.error(`Gagal memuat ${source}:`, err);
      setError(
        err?.code === "permission-denied"
          ? "Akses ditolak oleh aturan keamanan database. Coba login ulang."
          : "Koneksi ke database terputus atau lambat. Periksa jaringan internet Anda."
      );
      setLoading(false);
    };

    ensureStructureExists();

    const timeoutId = setTimeout(() => {
      if (!cancelled) {
        setLoading((currentlyLoading) => {
          if (currentlyLoading) {
            setError("Memuat data terlalu lama — kemungkinan jaringan lambat atau terblokir. Coba jaringan lain atau tekan Coba Lagi.");
          }
          return false;
        });
      }
    }, TIMEOUT_MS);

    const unsub1 = subscribeStructure((data) => {
      setStructure(data);
      loaded.structure = true;
      checkDone();
    }, handleError("struktur"));

    const unsub2 = subscribeTransactions((data) => {
      setTransactions(data);
      loaded.transactions = true;
      checkDone();
    }, handleError("transaksi"));

    const unsub3 = subscribeRencana((data) => {
      setRencana(data);
      loaded.rencana = true;
      checkDone();
    }, handleError("rencana"));

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
      unsub1();
      unsub2();
      unsub3();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retryKey]);

  return { structure, transactions, rencana, loading, error, retry };
}
