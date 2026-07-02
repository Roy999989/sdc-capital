import { useState, useMemo } from "react";
import { Plus, X, Layers, Receipt, Building2, Store, ArrowRight } from "lucide-react";
import RequireAuth from "../components/RequireAuth";
import Layout from "../components/Layout";
import DataStatus from "../components/DataStatus";
import TransactionForm from "../components/TransactionForm";
import { SummaryCard } from "../components/ui";
import { useAppData } from "../lib/useAppData";
import { useAuth } from "../lib/auth";
import { addTransactions } from "../lib/firestore";
import { computeCalc, computeScopeInfo, rupiah, fmtDate, labelForRef, sumAmount } from "../lib/model";

const STATUS_STYLE = {
  Direncanakan: "bg-[#E7F1F0] text-[#0B4F4A]",
  Berjalan: "bg-[#FBF3E3] text-[#8A6414]",
  Selesai: "bg-[#EAF5F0] text-[#1F7A5C]",
};

export default function AlokasiPage() {
  return (
    <RequireAuth>
      <AlokasiInner />
    </RequireAuth>
  );
}

function AlokasiInner() {
  const { structure, transactions, loading, error, retry } = useAppData();
  const { user } = useAuth();
  const [scope, setScope] = useState({ type: "group" });
  const [showForm, setShowForm] = useState(false);

  if (loading || error || !structure) {
    return <DataStatus loading={loading} error={error} retry={retry} />;
  }

  const calc = computeCalc(transactions, structure);
  const scopeInfo = computeScopeInfo(structure, scope, transactions);
  const list = scope.type === "group" ? calc.alokasiList : scopeInfo.alokasiList;
  const totalAlokasi = sumAmount(list);

  const grouped = (() => {
    const map = {};
    list.forEach((t) => {
      const key = `${t.to.level}:${t.to.id}`;
      if (!map[key]) map[key] = { to: t.to, items: [], total: 0 };
      map[key].items.push(t);
      map[key].total += Number(t.amount || 0);
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  })();

  return (
    <Layout structure={structure} scope={scope} setScope={setScope}>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="font-display text-xl text-teal">Pelacak Alokasi Modal</h2>
            <p className="text-xs text-[#6B7280]">Riwayat penyaluran modal antar entitas — dari holding ke CV, atau CV ke outlet — lengkap dengan tujuan/proyeknya.</p>
          </div>
          <button onClick={() => setShowForm((s) => !s)} className="flex items-center gap-1.5 bg-teal text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-[#093f3b] transition-colors shrink-0">
            {showForm ? <X size={15} /> : <Plus size={15} />} {showForm ? "Tutup form" : "Catat alokasi baru"}
          </button>
        </div>

        {showForm && (
          <TransactionForm
            structure={structure}
            defaultType="alokasi"
            allTransactions={transactions}
            onSubmit={async (txArray) => { await addTransactions(txArray, user); setShowForm(false); }}
          />
        )}

        <div className="grid sm:grid-cols-2 gap-3">
          <SummaryCard icon={Layers} label="Total Dialokasikan" value={rupiah(totalAlokasi)} tone="gold" />
          <SummaryCard icon={Receipt} label="Jumlah Transaksi Alokasi" value={`${list.length} transaksi`} tone="teal" />
        </div>

        <div className="bg-white rounded-xl border border-[#E4DFD1] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E4DFD1] bg-[#FAF8F3]">
            <h3 className="font-display text-lg text-teal">Rekap per Tujuan Penerima</h3>
          </div>
          {grouped.length === 0 ? (
            <p className="px-5 py-6 text-sm text-[#6B7280]">Belum ada alokasi modal tercatat.</p>
          ) : (
            <div className="divide-y divide-[#E4DFD1]">
              {grouped.map((g) => (
                <div key={`${g.to.level}:${g.to.id}`} className="px-5 py-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-sm flex items-center gap-1.5">
                      {g.to.level === "outlet" ? <Store size={14} className="text-gold" /> : <Building2 size={14} className="text-teal" />}
                      {labelForRef(structure, g.to)}
                    </span>
                    <span className="font-semibold tabular text-sm">{rupiah(g.total)}</span>
                  </div>
                  <div className="space-y-1.5 pl-5">
                    {g.items.map((t) => (
                      <div key={t.id} className="flex items-center justify-between text-xs text-[#6B7280]">
                        <span>{fmtDate(t.date)} · dari {labelForRef(structure, t.from)} · <span className="text-[#1C2321] font-medium">{t.tujuan || t.kategori}</span></span>
                        <span className="tabular">{rupiah(t.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-[#E4DFD1] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E4DFD1] bg-[#FAF8F3]">
            <h3 className="font-display text-lg text-teal">Linimasa Alokasi</h3>
          </div>
          {list.length === 0 ? (
            <p className="px-5 py-6 text-sm text-[#6B7280]">Belum ada alokasi modal tercatat.</p>
          ) : (
            <div className="divide-y divide-[#E4DFD1]">
              {list.map((t) => (
                <div key={t.id} className="px-5 py-4 flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <span>{labelForRef(structure, t.from)}</span>
                      <ArrowRight size={14} className="text-gold" />
                      <span>{labelForRef(structure, t.to)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#6B7280] mt-1">
                      <span>{fmtDate(t.date)} · {t.kategori}</span>
                      {t.status && <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${STATUS_STYLE[t.status] || ""}`}>{t.status}</span>}
                    </div>
                    {t.tujuan && <div className="text-xs text-[#8A6414] mt-1 font-medium">Tujuan: {t.tujuan}</div>}
                    {t.keterangan && <div className="text-xs text-[#6B7280] mt-0.5">{t.keterangan}</div>}
                    {t.createdBy && <div className="text-[10px] text-[#9CA3AF] mt-1">Diinput oleh {t.createdBy}</div>}
                  </div>
                  <span className="font-semibold tabular text-sm shrink-0">{rupiah(t.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
