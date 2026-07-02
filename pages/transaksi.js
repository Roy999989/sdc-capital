import { useState } from "react";
import * as XLSX from "xlsx";
import { Plus, X, Download, Pencil, Trash2 } from "lucide-react";
import RequireAuth from "../components/RequireAuth";
import Layout from "../components/Layout";
import DataStatus from "../components/DataStatus";
import TransactionForm from "../components/TransactionForm";
import { useAppData } from "../lib/useAppData";
import { useAuth } from "../lib/auth";
import { addTransactions, updateTransaction, deleteTransaction } from "../lib/firestore";
import { computeScopeInfo, rupiah, fmtDate, labelForRef } from "../lib/model";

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
    "Diinput oleh": t.createdBy || "",
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Transaksi");
  XLSX.writeFile(wb, `Transaksi-${label.replace(/[^a-zA-Z0-9]+/g, "-")}-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export default function TransaksiPage() {
  return (
    <RequireAuth>
      <TransaksiInner />
    </RequireAuth>
  );
}

function TransaksiInner() {
  const { structure, transactions, loading, error, retry } = useAppData();
  const { user, isOwner } = useAuth();
  const [scope, setScope] = useState({ type: "group" });
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [filterJenis, setFilterJenis] = useState("semua");
  const [search, setSearch] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);

  if (loading || error || !structure) {
    return <DataStatus loading={loading} error={error} retry={retry} />;
  }

  const scopeInfo = computeScopeInfo(structure, scope, transactions);
  const sorted = [...scopeInfo.allTransactions].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const filtered = sorted.filter((t) => {
    if (filterJenis !== "semua" && t.type !== filterJenis) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = [t.kategori, t.tujuan, t.keterangan, labelForRef(structure, t.from), labelForRef(structure, t.to)].filter(Boolean).join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const editingTx = editingId ? transactions.find((t) => t.id === editingId) : null;

  const jenisBadge = (type) => {
    if (type === "masuk") return <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#EAF5F0] text-[#1F7A5C]">Masuk</span>;
    if (type === "keluar") return <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#FBEAEA] text-[#B23A3A]">Keluar</span>;
    return <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#FBF3E3] text-[#8A6414]">Alokasi</span>;
  };

  return (
    <Layout structure={structure} scope={scope} setScope={setScope}>
      <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex gap-2 flex-wrap">
            <select value={filterJenis} onChange={(e) => setFilterJenis(e.target.value)} className="text-sm border border-[#E4DFD1] rounded-lg px-3 py-2 bg-white">
              <option value="semua">Semua jenis</option>
              <option value="masuk">Kas masuk</option>
              <option value="keluar">Kas keluar</option>
              <option value="alokasi">Alokasi/Transfer</option>
            </select>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari kategori, tujuan, keterangan..." className="text-sm border border-[#E4DFD1] rounded-lg px-3 py-2 bg-white w-56" />
          </div>
          <div className="flex gap-2">
            <button onClick={() => exportExcel(filtered, structure, scopeInfo.label)} className="flex items-center gap-1.5 text-sm font-medium text-teal border border-teal px-4 py-2 rounded-lg hover:bg-teal hover:text-white transition-colors">
              <Download size={15} /> Export Excel
            </button>
            <button onClick={() => { setShowForm((s) => !s); setEditingId(null); }} className="flex items-center gap-1.5 bg-teal text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-[#093f3b] transition-colors">
              {showForm ? <X size={15} /> : <Plus size={15} />} {showForm ? "Tutup form" : "Tambah transaksi"}
            </button>
          </div>
        </div>

        {showForm && (
          <TransactionForm structure={structure} allTransactions={transactions} onSubmit={async (txArray) => { await addTransactions(txArray, user); setShowForm(false); }} />
        )}

        {editingTx && (
          <TransactionForm
            structure={structure}
            allTransactions={transactions}
            initial={editingTx}
            submitLabel="Simpan perubahan"
            onSubmit={async (tx) => { await updateTransaction(editingId, tx, user); setEditingId(null); }}
            onCancel={() => setEditingId(null)}
          />
        )}

        <div className="bg-white rounded-xl border border-[#E4DFD1] overflow-hidden overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#FAF8F3] border-b border-[#E4DFD1] text-left text-xs text-[#6B7280]">
                <th className="px-4 py-2.5 font-medium">Tanggal</th>
                <th className="px-4 py-2.5 font-medium">Jenis</th>
                <th className="px-4 py-2.5 font-medium">Dari</th>
                <th className="px-4 py-2.5 font-medium">Ke</th>
                <th className="px-4 py-2.5 font-medium">Kategori / Tujuan</th>
                <th className="px-4 py-2.5 font-medium">Diinput oleh</th>
                <th className="px-4 py-2.5 font-medium text-right">Jumlah</th>
                <th className="px-4 py-2.5"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DFD1]">
              {filtered.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-[#6B7280] text-sm">Belum ada transaksi.</td></tr>
              )}
              {filtered.map((t) => (
                <tr key={t.id} className={`hover:bg-[#FAF8F3] ${editingId === t.id ? "bg-[#FBF3E3]" : ""}`}>
                  <td className="px-4 py-2.5 whitespace-nowrap text-[#6B7280]">{fmtDate(t.date)}</td>
                  <td className="px-4 py-2.5">{jenisBadge(t.type)}</td>
                  <td className="px-4 py-2.5 text-[#6B7280]">{labelForRef(structure, t.from)}</td>
                  <td className="px-4 py-2.5 font-medium">{labelForRef(structure, t.to)}</td>
                  <td className="px-4 py-2.5 text-[#6B7280] max-w-xs truncate">{t.tujuan ? <span className="text-[#1C2321]">{t.tujuan}</span> : t.kategori}</td>
                  <td className="px-4 py-2.5 text-[10px] text-[#9CA3AF]">{t.createdBy || "-"}</td>
                  <td className={`px-4 py-2.5 text-right tabular font-medium ${t.type === "masuk" ? "text-[#1F7A5C]" : t.type === "keluar" ? "text-[#B23A3A]" : "text-[#8A6414]"}`}>{rupiah(t.amount)}</td>
                  <td className="px-4 py-2.5 text-right">
                    {confirmDelete === t.id ? (
                      <span className="flex items-center gap-1.5 justify-end">
                        <button onClick={async () => { await deleteTransaction(t.id); setConfirmDelete(null); }} className="text-xs bg-[#B23A3A] text-white px-2 py-1 rounded">Hapus</button>
                        <button onClick={() => setConfirmDelete(null)} className="text-xs text-[#6B7280] px-2 py-1">Batal</button>
                      </span>
                    ) : (
                      <span className="flex items-center gap-2.5 justify-end">
                        <button onClick={() => { setEditingId(t.id); setShowForm(false); }} className="text-[#6B7280] hover:text-teal transition-colors">
                          <Pencil size={14} />
                        </button>
                        {isOwner && (
                          <button onClick={() => setConfirmDelete(t.id)} className="text-[#6B7280] hover:text-[#B23A3A] transition-colors">
                            <Trash2 size={14} />
                          </button>
                        )}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!isOwner && (
          <p className="text-xs text-[#6B7280]">Akun Finance bisa menambah dan mengedit transaksi. Hanya akun Owner yang bisa menghapus.</p>
        )}
      </div>
    </Layout>
  );
}
