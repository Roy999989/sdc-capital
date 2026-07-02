import { useState } from "react";
import { Plus, Building2, Store, Network } from "lucide-react";
import RequireAuth from "../components/RequireAuth";
import Layout from "../components/Layout";
import DataStatus from "../components/DataStatus";
import { useAppData } from "../lib/useAppData";
import { useAuth } from "../lib/auth";
import { addOutlet } from "../lib/firestore";

export default function StrukturPage() {
  return (
    <RequireAuth>
      <StrukturInner />
    </RequireAuth>
  );
}

function StrukturInner() {
  const { structure, loading, error, retry } = useAppData();
  const { isOwner } = useAuth();
  const [scope, setScope] = useState({ type: "group" });
  const [addingFor, setAddingFor] = useState(null);
  const [outletName, setOutletName] = useState("");

  if (loading || error || !structure) {
    return <DataStatus loading={loading} error={error} retry={retry} />;
  }

  const submit = async (cvId) => {
    if (!outletName.trim()) return;
    await addOutlet(structure, cvId, outletName.trim());
    setOutletName("");
    setAddingFor(null);
  };

  return (
    <Layout structure={structure} scope={scope} setScope={setScope}>
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-[#E4DFD1] p-5">
          <div className="flex items-center gap-2 mb-1">
            <Network size={16} className="text-teal" />
            <h2 className="font-display text-lg text-teal">{structure.holdingName}</h2>
          </div>
          <p className="text-xs text-[#6B7280]">
            Struktur holding dan brand di bawahnya.
            {isOwner ? " Tambahkan outlet baru per CV di bawah." : " Hanya akun Owner yang bisa menambah outlet baru."}
          </p>
        </div>

        {structure.cvs.map((cv) => (
          <div key={cv.id} className="bg-white rounded-xl border border-[#E4DFD1] overflow-hidden">
            <div className="px-5 py-3.5 bg-[#FAF8F3] border-b border-[#E4DFD1] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 size={16} className="text-teal" />
                <span className="font-medium text-sm">{cv.name}</span>
                <span className="text-xs text-[#6B7280]">({cv.outlets.length} outlet)</span>
              </div>
            </div>
            <div className="p-4 space-y-2">
              {cv.outlets.map((o) => (
                <div key={o.id} className="flex items-center gap-2 text-sm px-3 py-2 rounded-lg bg-[#FAF8F3]">
                  <Store size={13} className="text-gold" /> {o.name}
                </div>
              ))}
              {isOwner && (
                addingFor === cv.id ? (
                  <div className="flex gap-2 pt-1">
                    <input
                      autoFocus value={outletName} onChange={(e) => setOutletName(e.target.value)}
                      placeholder="Nama outlet baru"
                      onKeyDown={(e) => e.key === "Enter" && submit(cv.id)}
                      className="flex-1 text-sm border border-[#E4DFD1] rounded-lg px-3 py-2"
                    />
                    <button onClick={() => submit(cv.id)} className="bg-teal text-white text-sm px-3 py-2 rounded-lg">Simpan</button>
                    <button onClick={() => { setAddingFor(null); setOutletName(""); }} className="text-[#6B7280] text-sm px-2">Batal</button>
                  </div>
                ) : (
                  <button onClick={() => setAddingFor(cv.id)} className="flex items-center gap-1.5 text-sm text-teal font-medium pt-1 hover:underline">
                    <Plus size={14} /> Tambah outlet baru
                  </button>
                )
              )}
            </div>
          </div>
        ))}
      </div>
    </Layout>
  );
}
