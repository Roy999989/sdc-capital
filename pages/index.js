import { useState } from "react";
import * as XLSX from "xlsx";
import {
  TrendingUp, TrendingDown, Wallet, Building2, Store, ArrowDown,
  ChevronDown, ChevronRight, Download, Receipt,
} from "lucide-react";
import RequireAuth from "../components/RequireAuth";
import Layout from "../components/Layout";
import { SummaryCard, KategoriPanel, TrendChart, FlowNode } from "../components/ui";
import { useAppData } from "../lib/useAppData";
import { computeCalc, computeScopeInfo, rupiah, labelForRef } from "../lib/model";

function exportExcel(list, structure, label) {
  const rows = list.map((t) => ({
    Tanggal: t.date,
    Jenis: t.type === "masuk" ? "Kas Masuk" : t.type === "keluar" ? "Kas Keluar" : "Alokasi/Transfer",
    Dari: labelForRef(structure, t.from),
    Ke: labelForRef(structure, t.to),
    Kategori: t.kategori,
    "Tujuan/Proyek": t.tujuan || "",
    Keterangan: t.keterangan || "",
    Jumlah: Number(t.amount || 0),
  }));
  const masuk = list.filter((t) => t.type === "masuk").reduce((a, t) => a + Number(t.amount || 0), 0);
  const keluar = list.filter((t) => t.type === "keluar").reduce((a, t) => a + Number(t.amount || 0), 0);
  const alokasi = list.filter((t) => t.type === "alokasi").reduce((a, t) => a + Number(t.amount || 0), 0);
  const summaryRows = [
    { Ringkasan: "Total Kas Masuk", Jumlah: masuk },
    { Ringkasan: "Total Kas Keluar", Jumlah: keluar },
    { Ringkasan: "Total Alokasi/Transfer Internal", Jumlah: alokasi },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Transaksi");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), "Ringkasan");
  XLSX.writeFile(wb, `Laporan-Arus-Kas-${label.replace(/[^a-zA-Z0-9]+/g, "-")}-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export default function DashboardPage() {
  return (
    <RequireAuth>
      <DashboardInner />
    </RequireAuth>
  );
}

function DashboardInner() {
  const { structure, transactions, loading } = useAppData();
  const [scope, setScope] = useState({ type: "group" });
  const [expandedCv, setExpandedCv] = useState({});

  if (loading || !structure) {
    return (
      <Layout structure={structure} scope={scope} setScope={setScope}>
        <p className="text-sm text-[#6B7280]">Memuat data...</p>
      </Layout>
    );
  }

  const calc = computeCalc(transactions, structure);
  const scopeInfo = computeScopeInfo(structure, scope, transactions);
  const toggle = (id) => setExpandedCv((p) => ({ ...p, [id]: !p[id] }));

  const exportBtn = (
    <div className="flex items-center gap-2 no-print">
      <button onClick={() => exportExcel(scopeInfo.allTransactions, structure, scopeInfo.label)} className="flex items-center gap-1.5 text-sm font-medium text-teal border border-teal px-3 py-1.5 rounded-lg hover:bg-teal hover:text-white transition-colors">
        <Download size={14} /> Export Excel
      </button>
      <button onClick={() => window.print()} className="flex items-center gap-1.5 text-sm font-medium text-[#8A6414] border border-gold px-3 py-1.5 rounded-lg hover:bg-gold hover:text-white transition-colors">
        <Receipt size={14} /> Cetak / PDF
      </button>
    </div>
  );

  return (
    <Layout structure={structure} scope={scope} setScope={setScope}>
      {scope.type !== "group" ? (
        <div className="space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="font-display text-xl text-teal">{scopeInfo.label}</h2>
            {exportBtn}
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <SummaryCard icon={TrendingUp} label="Kas Masuk (termasuk alokasi diterima)" value={rupiah(scopeInfo.masuk)} tone="green" />
            <SummaryCard icon={TrendingDown} label="Kas Keluar (termasuk alokasi dikirim)" value={rupiah(scopeInfo.keluar)} tone="red" />
            <SummaryCard icon={Wallet} label="Saldo" value={rupiah(scopeInfo.saldo)} tone="teal" />
          </div>
          <TrendChart trend={scopeInfo.trend} />
          <div className="grid md:grid-cols-2 gap-4">
            <KategoriPanel title="Kas Masuk — dari mana saja" data={scopeInfo.kategoriMasuk} tone="green" empty="Belum ada kas masuk tercatat." />
            <KategoriPanel title="Kas Keluar — untuk apa saja" data={scopeInfo.kategoriKeluar} tone="red" empty="Belum ada kas keluar tercatat." />
          </div>
          {scope.type === "cv" && (() => {
            const cv = calc.cvStats.find((c) => c.id === scope.id);
            if (!cv) return null;
            return (
              <div className="bg-white rounded-xl border border-[#E4DFD1] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E4DFD1] bg-[#FAF8F3]">
                  <h2 className="font-display text-lg text-teal">Rincian per Outlet</h2>
                </div>
                <div className="p-5 space-y-2">
                  {cv.outletStats.length === 0 && <p className="text-xs text-[#6B7280]">Belum ada outlet.</p>}
                  {cv.outletStats.map((o) => (
                    <div key={o.id} className="flex items-center justify-between text-sm py-1.5">
                      <span className="flex items-center gap-1.5"><Store size={13} className="text-gold" /> {o.name}</span>
                      <div className="flex items-center gap-4 tabular text-xs">
                        <span className="text-[#1F7A5C]">↑{rupiah(o.masuk)}</span>
                        <span className="text-[#B23A3A]">↓{rupiah(o.keluar)}</span>
                        <span className="font-semibold w-28 text-right text-sm">{rupiah(o.saldo)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-[#E4DFD1] p-6">
            <div className="flex flex-col items-center gap-2">
              <FlowNode label="Owner (Injeksi Modal)" value={rupiah(calc.holdingMasuk)} accent />
              <ArrowDown size={18} className="text-gold" />
              <FlowNode label={structure.holdingName} value={rupiah(calc.holdingSaldo)} sub="Saldo kas di holding" main />
              <ArrowDown size={18} className="text-gold" />
              <div className="w-full grid sm:grid-cols-3 gap-3 mt-1">
                {calc.cvStats.map((cv) => (
                  <FlowNode key={cv.id} label={cv.name} value={rupiah(cv.totalGabungan)} sub={`${cv.outlets.length} outlet`} />
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end">{exportBtn}</div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <SummaryCard icon={TrendingUp} label="Total Injeksi Owner" value={rupiah(calc.holdingMasuk)} tone="green" />
            <SummaryCard icon={TrendingDown} label="Total Keluar Holding (non-transfer)" value={rupiah(calc.holdingKeluar)} tone="red" />
            <SummaryCard icon={Wallet} label="Saldo Kas di Holding" value={rupiah(calc.holdingSaldo)} tone="teal" />
            <SummaryCard icon={Building2} label="Total Kas Group (semua level)" value={rupiah(calc.groupTotalKas)} tone="gold" />
          </div>

          <TrendChart trend={calc.trend} />

          <div className="grid md:grid-cols-2 gap-4">
            <KategoriPanel title="Kas Masuk — dari mana saja" data={calc.kategoriMasuk} tone="green" empty="Belum ada kas masuk tercatat." />
            <KategoriPanel title="Kas Keluar — untuk apa saja" data={calc.kategoriKeluar} tone="red" empty="Belum ada kas keluar tercatat." />
          </div>

          <div className="bg-white rounded-xl border border-[#E4DFD1] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E4DFD1] bg-[#FAF8F3]">
              <h2 className="font-display text-lg text-teal">Rincian per Brand (CV)</h2>
            </div>
            <div className="divide-y divide-[#E4DFD1]">
              {calc.cvStats.map((cv) => (
                <div key={cv.id}>
                  <button onClick={() => toggle(cv.id)} className="w-full flex items-center justify-between px-5 py-4 hover:bg-[#FAF8F3] transition-colors text-left">
                    <div className="flex items-center gap-2.5">
                      {expandedCv[cv.id] ? <ChevronDown size={16} className="text-[#6B7280]" /> : <ChevronRight size={16} className="text-[#6B7280]" />}
                      <Building2 size={16} className="text-teal" />
                      <span className="font-medium text-sm">{cv.name}</span>
                    </div>
                    <div className="flex items-center gap-5 text-sm tabular">
                      <span className="text-[#1F7A5C]">↑ {rupiah(cv.cvMasuk + cv.outletTotalMasuk)}</span>
                      <span className="text-[#B23A3A]">↓ {rupiah(cv.cvKeluar + cv.outletTotalKeluar)}</span>
                      <span className="font-semibold w-32 text-right">{rupiah(cv.totalGabungan)}</span>
                    </div>
                  </button>
                  {expandedCv[cv.id] && (
                    <div className="bg-[#FAF8F3] px-5 py-3">
                      <div className="pl-6 space-y-2">
                        <div className="flex items-center justify-between text-xs text-[#6B7280] pb-1 border-b border-[#E4DFD1]">
                          <span>Kas langsung di level CV (di luar outlet)</span>
                          <span className="tabular font-medium text-[#1C2321]">{rupiah(cv.cvSaldo)}</span>
                        </div>
                        {cv.outletStats.length === 0 && <p className="text-xs text-[#6B7280] py-2">Belum ada outlet.</p>}
                        {cv.outletStats.map((o) => (
                          <div key={o.id} className="flex items-center justify-between text-sm py-1.5">
                            <span className="flex items-center gap-1.5 text-[#1C2321]"><Store size={13} className="text-gold" /> {o.name}</span>
                            <div className="flex items-center gap-4 tabular text-xs">
                              <span className="text-[#1F7A5C]">↑{rupiah(o.masuk)}</span>
                              <span className="text-[#B23A3A]">↓{rupiah(o.keluar)}</span>
                              <span className="font-semibold w-28 text-right text-sm">{rupiah(o.saldo)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
