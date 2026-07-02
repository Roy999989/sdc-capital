import { useState, useMemo } from "react";
import { Pencil } from "lucide-react";
import EntityFields from "./EntityFields";
import { Field } from "./ui";
import {
  ref, refEq, boundaryFlows, sumAmount, addMonths, labelForRef, rupiah,
  MASUK_PRESET, KELUAR_PRESET, ALOKASI_PRESET,
} from "../lib/model";

export default function TransactionForm({ structure, onSubmit, initial, submitLabel, onCancel, defaultType, allTransactions }) {
  const isEdit = !!initial;
  const txList = allTransactions || [];
  const [type, setType] = useState(initial?.type || defaultType || "masuk");
  const [date, setDate] = useState(initial?.date || new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState(initial?.amount ?? "");
  const [kategori, setKategori] = useState(initial?.kategori || "");
  const [tujuan, setTujuan] = useState(initial?.tujuan || "");
  const [keterangan, setKeterangan] = useState(initial?.keterangan || "");
  const [status, setStatus] = useState(initial?.status || "Selesai");
  const [recurring, setRecurring] = useState(false);
  const [repeatMonths, setRepeatMonths] = useState(3);

  const singleInit = () => {
    if (initial && initial.type !== "alokasi") {
      return initial.type === "masuk" ? initial.to : initial.from;
    }
    return ref("outlet", structure.cvs[0]?.outlets[0]?.id);
  };
  const si = singleInit();
  const [level, setLevel] = useState(si?.level || "outlet");
  const [cvId, setCvId] = useState(() => {
    if (si?.level === "cv") return si.id;
    if (si?.level === "outlet") return structure.cvs.find((c) => c.outlets.some((o) => o.id === si.id))?.id || structure.cvs[0]?.id;
    return structure.cvs[0]?.id;
  });
  const [entityId, setEntityId] = useState(si?.level === "outlet" ? si.id : "holding");

  const fromInit = initial?.type === "alokasi" ? initial.from : ref("holding", "holding");
  const toInit = initial?.type === "alokasi" ? initial.to : ref("cv", structure.cvs[0]?.id);
  const [fromLevel, setFromLevel] = useState(fromInit?.level || "holding");
  const [fromCvId, setFromCvId] = useState(fromInit?.level === "cv" ? fromInit.id : structure.cvs.find((c) => c.outlets.some((o) => o.id === fromInit?.id))?.id || structure.cvs[0]?.id);
  const [fromEntityId, setFromEntityId] = useState(fromInit?.level === "outlet" ? fromInit.id : "holding");
  const [toLevel, setToLevel] = useState(toInit?.level || "cv");
  const [toCvId, setToCvId] = useState(toInit?.level === "cv" ? toInit.id : structure.cvs.find((c) => c.outlets.some((o) => o.id === toInit?.id))?.id || structure.cvs[0]?.id);
  const [toEntityId, setToEntityId] = useState(toInit?.level === "outlet" ? toInit.id : (structure.cvs[0]?.id || "holding"));

  const resolveEntityId = (lvl, cv, ent) => (lvl === "holding" ? "holding" : lvl === "cv" ? cv : ent);

  const sourceRef = useMemo(() => {
    if (type === "alokasi") return ref(fromLevel, resolveEntityId(fromLevel, fromCvId, fromEntityId));
    if (type === "keluar") return ref(level, resolveEntityId(level, cvId, entityId));
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, fromLevel, fromCvId, fromEntityId, level, cvId, entityId]);

  const sourceSaldo = useMemo(() => {
    if (!sourceRef) return null;
    const { masukTx, keluarTx } = boundaryFlows(txList, [sourceRef]);
    return sumAmount(masukTx) - sumAmount(keluarTx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceRef, txList]);

  const amountExceedsSaldo = sourceSaldo !== null && Number(amount) > sourceSaldo;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) return;

    let base;
    if (type === "alokasi") {
      const fromRef = ref(fromLevel, resolveEntityId(fromLevel, fromCvId, fromEntityId));
      const toRef = ref(toLevel, resolveEntityId(toLevel, toCvId, toEntityId));
      if (refEq(fromRef, toRef)) return;
      base = { type, from: fromRef, to: toRef, kategori: kategori || ALOKASI_PRESET[0], tujuan, status, keterangan, amount: Number(amount) };
    } else {
      const entRef = ref(level, resolveEntityId(level, cvId, entityId));
      const preset = (type === "masuk" ? MASUK_PRESET : KELUAR_PRESET)[level];
      base = type === "masuk"
        ? { type, from: ref("external", null), to: entRef, kategori: kategori || preset[0], tujuan: "", keterangan, amount: Number(amount) }
        : { type, from: entRef, to: ref("external", null), kategori: kategori || preset[0], tujuan: "", keterangan, amount: Number(amount) };
    }

    if (isEdit) {
      onSubmit({ ...base, date });
      return;
    }
    if (recurring && repeatMonths > 1) {
      onSubmit(Array.from({ length: repeatMonths }, (_, i) => ({ ...base, date: addMonths(date, i) })));
    } else {
      onSubmit([{ ...base, date }]);
    }
  };

  const kategoriOptions = type === "alokasi" ? ALOKASI_PRESET : (type === "masuk" ? MASUK_PRESET : KELUAR_PRESET)[level];

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[#E4DFD1] p-5 space-y-4">
      {submitLabel && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#8A6414]">
          <Pencil size={14} /> Mengedit transaksi
        </div>
      )}

      <div className="grid sm:grid-cols-3 gap-3">
        <Field label="Jenis">
          <select value={type} onChange={(e) => setType(e.target.value)} className="input">
            <option value="masuk">Kas Masuk (dari luar)</option>
            <option value="keluar">Kas Keluar (ke luar)</option>
            <option value="alokasi">Alokasi / Transfer Modal (antar entitas)</option>
          </select>
        </Field>
        <Field label="Tanggal">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" />
        </Field>
        <Field label="Jumlah (Rp)">
          <input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" className="input" required />
        </Field>
      </div>

      {sourceRef && amount > 0 && (
        <div className={`text-xs rounded-lg px-3 py-2 ${amountExceedsSaldo ? "bg-[#FBEAEA] text-[#B23A3A]" : "bg-[#EAF5F0] text-[#1F7A5C]"}`}>
          Saldo {labelForRef(structure, sourceRef)} saat ini: <span className="font-medium">{rupiah(sourceSaldo)}</span>
          {amountExceedsSaldo && " — jumlah ini melebihi saldo tersedia. Tetap bisa disimpan, tapi periksa kembali."}
        </div>
      )}

      {type === "alokasi" ? (
        <div className="grid sm:grid-cols-2 gap-4 p-3 bg-[#FAF8F3] rounded-lg border border-[#E4DFD1]">
          <div className="space-y-3">
            <div className="text-xs font-semibold text-teal">Dari</div>
            <EntityFields structure={structure} level={fromLevel} setLevel={setFromLevel} cvId={fromCvId} setCvId={setFromCvId} entityId={fromEntityId} setEntityId={setFromEntityId} prefix="Dari —" />
          </div>
          <div className="space-y-3">
            <div className="text-xs font-semibold text-teal">Ke</div>
            <EntityFields structure={structure} level={toLevel} setLevel={setToLevel} cvId={toCvId} setCvId={setToCvId} entityId={toEntityId} setEntityId={setToEntityId} prefix="Ke —" />
          </div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-3 gap-3">
          <EntityFields structure={structure} level={level} setLevel={setLevel} cvId={cvId} setCvId={setCvId} entityId={entityId} setEntityId={setEntityId} prefix="" />
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-3">
        <Field label={type === "alokasi" ? "Kategori Alokasi" : "Kategori"}>
          <input list="kategori-list" value={kategori} onChange={(e) => setKategori(e.target.value)} placeholder={kategoriOptions[0]} className="input" />
          <datalist id="kategori-list">
            {kategoriOptions.map((k) => <option key={k} value={k} />)}
          </datalist>
        </Field>
        {type === "alokasi" ? (
          <Field label="Tujuan / Proyek (mis. Project Outlet Baru, Pembenahan)">
            <input value={tujuan} onChange={(e) => setTujuan(e.target.value)} placeholder="Contoh: Project outlet baru Solo Baru" className="input" required />
          </Field>
        ) : (
          <Field label="Keterangan (opsional)">
            <input value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Catatan tambahan" className="input" />
          </Field>
        )}
      </div>

      {type === "alokasi" && (
        <Field label="Keterangan tambahan (opsional)">
          <input value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Catatan tambahan" className="input" />
        </Field>
      )}

      {type === "alokasi" && (
        <Field label="Status Proyek">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="input">
            <option value="Direncanakan">Direncanakan</option>
            <option value="Berjalan">Berjalan</option>
            <option value="Selesai">Selesai</option>
          </select>
        </Field>
      )}

      {!isEdit && (
        <div className="flex items-center gap-3 bg-[#FAF8F3] rounded-lg px-3 py-2.5 border border-[#E4DFD1] flex-wrap">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={recurring} onChange={(e) => setRecurring(e.target.checked)} />
            Jadikan berulang tiap bulan
          </label>
          {recurring && (
            <label className="flex items-center gap-2 text-sm text-[#6B7280]">
              selama
              <input type="number" min="2" max="24" value={repeatMonths} onChange={(e) => setRepeatMonths(Number(e.target.value))} className="w-16 border border-[#E4DFD1] rounded-lg px-2 py-1" />
              bulan
            </label>
          )}
        </div>
      )}

      <div className="flex items-center gap-2">
        <button type="submit" className="bg-teal text-white text-sm font-medium px-5 py-2.5 rounded-lg hover:bg-[#093f3b] transition-colors">
          {submitLabel || (recurring && repeatMonths > 1 ? `Simpan ${repeatMonths} transaksi` : "Simpan transaksi")}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="text-sm text-[#6B7280] px-3 py-2.5">Batal</button>
        )}
      </div>
    </form>
  );
}
