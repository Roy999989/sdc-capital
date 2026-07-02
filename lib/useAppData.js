import { useEffect, useState } from "react";
import { subscribeStructure, subscribeTransactions, subscribeRencana, ensureStructureExists } from "./firestore";

export function useAppData() {
  const [structure, setStructure] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [rencana, setRencana] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let loaded = { structure: false, transactions: false, rencana: false };
    const checkDone = () => {
      if (loaded.structure && loaded.transactions && loaded.rencana) setLoading(false);
    };

    ensureStructureExists();

    const unsub1 = subscribeStructure((data) => {
      setStructure(data);
      loaded.structure = true;
      checkDone();
    });
    const unsub2 = subscribeTransactions((data) => {
      setTransactions(data);
      loaded.transactions = true;
      checkDone();
    });
    const unsub3 = subscribeRencana((data) => {
      setRencana(data);
      loaded.rencana = true;
      checkDone();
    });

    return () => {
      unsub1();
      unsub2();
      unsub3();
    };
  }, []);

  return { structure, transactions, rencana, loading };
}
