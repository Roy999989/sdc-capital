import { useState, useMemo } from "react";
import { Plus, X, TrendingUp, Wallet, TrendingDown, Trash2 } from "lucide-react";
import RequireAuth from "../components/RequireAuth";
import Layout from "../components/Layout";
import DataStatus from "../components/DataStatus";
import { SummaryCard, Field } from "../components/ui";
import { useAppData } from "../lib/useAppData";
import { useAuth } from "../lib/auth";
import { addRencana, deleteRencana } from "../lib/firestore";
import { ref, refEq, rupiah, labelForRef, ALOKASI_PRESET } from "../lib/model";

export default function RencanaPage() {
  return (
    <RequireAuth>
      <RencanaInner />
    </RequireAuth>
  );
}

function RencanaInner() {
  const { structure, transactions, rencana, loading, error, retry } = useAppData();
  const { user, isOwner } = useAuth();
  const [scope, setScope] = useState({ type: "group" });
  const [showForm, setShowForm] = useState(false);
  const [toLevel, setToLevel] = useState("cv");
  const [toCvId, setToCvId] = useState("");
  const [toEntityId, setToEntityId] = useState("");
  const [kategori, setKategori] = useState(ALOKASI_PRESET[0]);
  const [label, setLabel] = useState("");
  const [targetAmount, setTargetAmount] = useState("");

  if (loading || error || !structure) {
    return <DataStatus loading={loading} error={error} retry={retry} />;
  }

  const cvId0 = toCvId || structure.cvs[0]?.id;
  const currentCv = structure.cvs.find((c) => c.id === cvId0) || structure.cvs[0];
  const outlets = currentCv?.outlets || [];

  const rows = rencana.map((r) => {
    const realisasi = transactions
      .filter((t) => t.type === "alokasi" && refEq(t.to, r.to) && (!r.kategori || t.kategori === r.kategori))
      .reduce((a, t) => a + Number(t.amount || 0), 0);
    const pct = r.targetAmount > 0 ? Math.min(100, (realisasi / r.targetAmount) * 100) : 0;
    return { ...r, realisasi, pct, sisa: r.targetAmount - realisasi };
  });

  const totalTarget = rows.reduce((a, r) => a + Number(r.targetAmount || 0), 0);
  const totalRealisasi = rows.reduce((a, r) => a + r.realisasi, 0);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!targetAmount || Number(targetAmount) <= 0 || !label.trim()) return;
    const toRef = toLevel === "holding" ? ref("holding", "holding") : toLevel === "cv" ? ref("cv", cvId0) : ref("outlet", toEntityId || outlets[0]?.id);
    await addRencana({ to: toRef, kategori, label: label.trim(), targetAmount: Number(targetAmount) }, user);
    setLabel(""); setTargetAmount(""); setShowForm(false);
  };

  return (
    <Layout structure={structure} scope={scope} setScope={setScope}>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="font-display text-xl text-teal">Rencana vs Realisasi</h2>
            <p className="text-xs text-[#6B7280]">Bandingkan target alokasi modal (mis. capital allocation plan) dengan yang sudah benar-benar disalurkan.</p>
          </div>
          <button onClick={() => setShowForm((s) => !s)} className="flex items-center gap-1.5 bg-teal text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-[#093f3b] transition-colors shrink-0">
            {showForm ? <X size={15} /> : <Plus size={15} />} {showForm ? "Tutup form" : "Tambah rencana"}
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleAdd} className="bg-white rounded-xl border border-[#E4DFD1] p-5 space-y-4">
            <div className="grid sm:grid-cols-3 gap-3">
              <Field label="Untuk (level)">
                <select value={toLevel} onChange={(e) => setToLevel(e.target.value)} className="input">
                  <option value="holding">Holding</option>
                  <option value="cv">CV</option>
                  <option value="outlet">Outlet</option>
                </select>
              </Field>
              {toLevel !== "holding" && (
                <Field label="CV / Brand">
                  <select value={cvId0} onChange={(e) => { setToCvId(e.target.value); setToEntityId(""); }} className="input">
                    {structure.cvs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </Field>
              )}
              {toLevel === "outlet" && (
                <Field label="Outlet">
                  <select value={toEntityId || outlets[0]?.id || ""} onChange={(e) => setToEntityId(e.target.value)} className="input">
                    {outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                </Field>
              )}
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <Field label="Kategori (untuk pencocokan realisasi)">
                <input list="rencana-kategori" value={kategori} onChange={(e) => setKategori(e.target.value)} className="input" />
                <datalist id="rencana-kategori">
                  {ALOKASI_PRESET.map((k) => <option key={k} value={k} />)}
                </datalist>
              </Field>
              <Field label="Nama Rencana / Proyek">
                <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Contoh: Ekspansi 2026" className="input" required />
              </Field>
              <Field label="Target Anggaran (Rp)">
                <input type="number" min="0" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} placeholder="0" className="input" required />
              </Field>
            </div>
            <button type="submit" className="bg-teal text-white text-sm font-medium px-5 py-2.5 rounded-lg hover:bg-[#093f3b] transition-colors">Simpan rencana</button>
          </form>
        )}

        <div className="grid sm:grid-cols-3 gap-3">
          <SummaryCard icon={TrendingUp} label="Total Rencana Anggaran" value={rupiah(totalTarget)} tone="gold" />
          <SummaryCard icon={Wallet} label="Total Sudah Direalisasikan" value={rupiah(totalRealisasi)} tone="green" />
          <SummaryCard icon={TrendingDown} label="Sisa Anggaran" value={rupiah(totalTarget - totalRealisasi)} tone="teal" />
        </div>

        <div className="bg-white rounded-xl border border-[#E4DFD1] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E4DFD1] bg-[#FAF8F3]">
            <h3 className="font-display text-lg text-teal">Daftar Rencana</h3>
          </div>
          {rows.length === 0 ? (
            <p className="px-5 py-6 text-sm text-[#6B7280]">Belum ada rencana anggaran.</p>
          ) : (
            <div className="divide-y divide-[#E4DFD1]">
              {rows.map((r) => (
                <div key={r.id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <div className="font-medium text-sm">{r.label}</div>
                      <div className="text-xs text-[#6B7280]">{labelForRef(structure, r.to)} · {r.kategori}</div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm tabular font-medium">{rupiah(r.realisasi)} / {rupiah(r.targetAmount)}</span>
                      {isOwner && (
                        <button onClick={() => deleteRencana(r.id)} className="text-[#6B7280] hover:text-[#B23A3A] transition-colors">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="h-2.5 rounded-full overflow-hidden bg-[#E4DFD1]">
                    <div className="h-full rounded-full" style={{ width: `${r.pct}%`, background: r.realisasi > r.targetAmount ? "#B23A3A" : "#1F7A5C" }} />
                  </div>
                  <div className="text-[10px] text-[#6B7280] mt-1">
                    {r.pct.toFixed(1)}% tercapai{r.sisa >= 0 ? ` · sisa ${rupiah(r.sisa)}` : ` · melebihi target ${rupiah(-r.sisa)}`}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
