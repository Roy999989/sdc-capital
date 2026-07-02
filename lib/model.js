// Shared helpers for entity refs, balances, and formatting.
// This mirrors the logic used in the Claude artifact prototype, adapted to work with
// Firestore-backed data instead of window.storage.

export const DEFAULT_STRUCTURE = {
  holdingName: "SDC Group",
  cvs: [
    {
      id: "cv-sss",
      name: "CV Sahabat Sego Sambel",
      outlets: [
        { id: "sss-manahan", name: "Sahabat Sego Sambel Manahan" },
        { id: "sss-honggo", name: "Sahabat Sego Sambel Honggowongso" },
      ],
    },
    {
      id: "cv-skpp",
      name: "CV Sate Kambing Pak PP",
      outlets: [{ id: "skpp-solobaru", name: "Sate Kambing Pak PP Solo Baru" }],
    },
    {
      id: "cv-dcfm",
      name: "CV Sahabat DC Food Merchant",
      outlets: [
        { id: "dcfm-gudang", name: "Central Gudang" },
        { id: "dcfm-susu", name: "Sahabat Susu Segar" },
        { id: "dcfm-soto", name: "Soto Seger Manahan" },
        { id: "dcfm-bakmi", name: "Bakmi & Nasi Goreng Pak PP" },
        { id: "dcfm-ayam", name: "Ayam Bakar Manahan" },
      ],
    },
  ],
};

export const MASUK_PRESET = {
  holding: ["Injeksi Modal Owner", "Pendapatan Lain", "Lainnya"],
  cv: ["Pendapatan Langsung CV", "Lainnya"],
  outlet: ["Pendapatan Penjualan", "Pendapatan Lain", "Lainnya"],
};
export const KELUAR_PRESET = {
  holding: ["Biaya Administrasi Holding", "Biaya Legal/Perizinan", "Lainnya"],
  cv: ["Biaya Administrasi CV", "Lainnya"],
  outlet: ["Belanja Bahan Baku", "Biaya Operasional", "Gaji Karyawan", "Sewa", "Marketing", "Lainnya"],
};
export const ALOKASI_PRESET = ["Ekspansi / Outlet Baru", "Pembenahan / Renovasi", "Modal Kerja", "Restock / Persediaan", "Lainnya"];

export const rupiah = (n) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n || 0);

export const fmtDate = (d) => {
  try {
    return new Date(d).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  } catch {
    return d;
  }
};

export const compactRupiah = (n) => {
  const abs = Math.abs(n);
  if (abs >= 1e9) return `${(n / 1e9).toFixed(1)}M`;
  if (abs >= 1e6) return `${(n / 1e6).toFixed(1)}jt`;
  if (abs >= 1e3) return `${(n / 1e3).toFixed(0)}rb`;
  return `${n}`;
};

const monthLabel = (ym) => {
  const [y, m] = ym.split("-");
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("id-ID", { month: "short", year: "2-digit" });
};

export const ref = (level, id) => ({ level, id });
export const refEq = (a, b) => !!a && !!b && a.level === b.level && a.id === b.id;
export const inSet = (r, set) => !!r && set.some((e) => refEq(e, r));

export function labelForRef(structure, r) {
  if (!r || r.level === "external") return "Eksternal";
  if (r.level === "holding") return structure.holdingName;
  if (r.level === "cv") return structure.cvs.find((c) => c.id === r.id)?.name || r.id;
  if (r.level === "outlet") {
    for (const cv of structure.cvs) {
      const o = cv.outlets.find((o) => o.id === r.id);
      if (o) return o.name;
    }
  }
  return r.id || "-";
}

export function entitySetForScope(structure, scope) {
  if (scope.type === "group") {
    const set = [ref("holding", "holding")];
    structure.cvs.forEach((cv) => {
      set.push(ref("cv", cv.id));
      cv.outlets.forEach((o) => set.push(ref("outlet", o.id)));
    });
    return set;
  }
  if (scope.type === "holding") return [ref("holding", "holding")];
  if (scope.type === "cv") {
    const cv = structure.cvs.find((c) => c.id === scope.id);
    const set = [ref("cv", scope.id)];
    (cv?.outlets || []).forEach((o) => set.push(ref("outlet", o.id)));
    return set;
  }
  if (scope.type === "outlet") return [ref("outlet", scope.id)];
  return [];
}

export function boundaryFlows(transactions, set) {
  const masukTx = [];
  const keluarTx = [];
  transactions.forEach((t) => {
    const fromIn = inSet(t.from, set);
    const toIn = inSet(t.to, set);
    if (toIn && !fromIn) masukTx.push(t);
    else if (fromIn && !toIn) keluarTx.push(t);
  });
  return { masukTx, keluarTx };
}

export function sumAmount(list) {
  return list.reduce((a, t) => a + Number(t.amount || 0), 0);
}

export function byKategori(list) {
  const map = {};
  list.forEach((t) => {
    const key = t.kategori || "Lainnya";
    map[key] = (map[key] || 0) + Number(t.amount || 0);
  });
  const total = Object.values(map).reduce((a, v) => a + v, 0) || 1;
  return Object.entries(map)
    .map(([kategori, amount]) => ({ kategori, amount, pct: (amount / total) * 100 }))
    .sort((a, b) => b.amount - a.amount);
}

export function monthlyTrend(masukTx, keluarTx) {
  const map = {};
  masukTx.forEach((t) => {
    const ym = (t.date || "").slice(0, 7);
    if (!ym) return;
    if (!map[ym]) map[ym] = { masuk: 0, keluar: 0 };
    map[ym].masuk += Number(t.amount || 0);
  });
  keluarTx.forEach((t) => {
    const ym = (t.date || "").slice(0, 7);
    if (!ym) return;
    if (!map[ym]) map[ym] = { masuk: 0, keluar: 0 };
    map[ym].keluar += Number(t.amount || 0);
  });
  return Object.entries(map)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([ym, v]) => ({ ym, label: monthLabel(ym), masuk: v.masuk, keluar: v.keluar, saldo: v.masuk - v.keluar }));
}

export function addMonths(dateStr, n) {
  const d = new Date(dateStr);
  d.setMonth(d.getMonth() + n);
  return d.toISOString().slice(0, 10);
}

// Group-level calc used by the Dashboard page
export function computeCalc(transactions, structure) {
  const holdingSet = entitySetForScope(structure, { type: "holding" });
  const { masukTx: hMasuk, keluarTx: hKeluar } = boundaryFlows(transactions, holdingSet);
  const holdingMasuk = sumAmount(hMasuk);
  const holdingKeluar = sumAmount(hKeluar);
  const holdingSaldo = holdingMasuk - holdingKeluar;

  const cvStats = structure.cvs.map((cv) => {
    const { masukTx: cvM, keluarTx: cvK } = boundaryFlows(transactions, [ref("cv", cv.id)]);
    const cvMasuk = sumAmount(cvM);
    const cvKeluar = sumAmount(cvK);
    const cvSaldo = cvMasuk - cvKeluar;

    const outletStats = cv.outlets.map((o) => {
      const { masukTx: oM, keluarTx: oK } = boundaryFlows(transactions, [ref("outlet", o.id)]);
      const oMasuk = sumAmount(oM);
      const oKeluar = sumAmount(oK);
      return { ...o, masuk: oMasuk, keluar: oKeluar, saldo: oMasuk - oKeluar };
    });
    const outletTotalMasuk = outletStats.reduce((a, o) => a + o.masuk, 0);
    const outletTotalKeluar = outletStats.reduce((a, o) => a + o.keluar, 0);

    return {
      ...cv,
      cvMasuk, cvKeluar, cvSaldo,
      outletStats,
      outletTotalMasuk, outletTotalKeluar,
      totalGabungan: cvSaldo + (outletTotalMasuk - outletTotalKeluar),
    };
  });

  const groupTotalKas = holdingSaldo + cvStats.reduce((a, c) => a + c.totalGabungan, 0);

  const groupSet = entitySetForScope(structure, { type: "group" });
  const { masukTx: gMasuk, keluarTx: gKeluar } = boundaryFlows(transactions, groupSet);
  const kategoriMasuk = byKategori(gMasuk);
  const kategoriKeluar = byKategori(gKeluar);
  const trend = monthlyTrend(gMasuk, gKeluar);

  const alokasiList = transactions
    .filter((t) => t.type === "alokasi")
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  return {
    holdingMasuk, holdingKeluar, holdingSaldo, cvStats, groupTotalKas,
    kategoriMasuk, kategoriKeluar, trend, alokasiList,
  };
}

export function computeScopeInfo(structure, scope, transactions) {
  const set = entitySetForScope(structure, scope);
  const label = scope.type === "group" ? structure.holdingName : labelForRef(structure, set[0]);
  const { masukTx, keluarTx } = boundaryFlows(transactions, set);
  const scopedAll = transactions.filter((t) => inSet(t.from, set) || inSet(t.to, set));
  const scopedAlokasi = scopedAll.filter((t) => t.type === "alokasi").sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  return {
    label, set, masukTx, keluarTx,
    masuk: sumAmount(masukTx), keluar: sumAmount(keluarTx),
    saldo: sumAmount(masukTx) - sumAmount(keluarTx),
    kategoriMasuk: byKategori(masukTx), kategoriKeluar: byKategori(keluarTx),
    trend: monthlyTrend(masukTx, keluarTx),
    allTransactions: scopedAll,
    alokasiList: scopedAlokasi,
  };
}
