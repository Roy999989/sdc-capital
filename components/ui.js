import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from "recharts";
import { rupiah, compactRupiah } from "../lib/model";

export function SummaryCard({ icon: Icon, label, value, tone }) {
  const tones = {
    green: "bg-[#EAF5F0] text-[#1F7A5C]",
    red: "bg-[#FBEAEA] text-[#B23A3A]",
    teal: "bg-[#E7F1F0] text-[#0B4F4A]",
    gold: "bg-[#FBF3E3] text-[#8A6414]",
  };
  return (
    <div className="bg-white rounded-xl border border-[#E4DFD1] p-4">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-3 ${tones[tone]}`}>
        <Icon size={16} />
      </div>
      <div className="text-xs text-[#6B7280] mb-1">{label}</div>
      <div className="font-display text-lg tabular">{value}</div>
    </div>
  );
}

export function KategoriPanel({ title, data, tone, empty }) {
  const barColor = tone === "green" ? "#1F7A5C" : "#B23A3A";
  const bgColor = tone === "green" ? "#EAF5F0" : "#FBEAEA";
  return (
    <div className="bg-white rounded-xl border border-[#E4DFD1] p-5">
      <h3 className="font-display text-base text-teal mb-3">{title}</h3>
      {data.length === 0 ? (
        <p className="text-xs text-[#6B7280]">{empty}</p>
      ) : (
        <div className="space-y-3">
          {data.map((row) => (
            <div key={row.kategori}>
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="text-[#1C2321]">{row.kategori}</span>
                <span className="tabular font-medium">{rupiah(row.amount)}</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: bgColor }}>
                <div className="h-full rounded-full" style={{ width: `${row.pct}%`, background: barColor }} />
              </div>
              <div className="text-[10px] text-[#6B7280] mt-0.5">{row.pct.toFixed(1)}% dari total</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TrendChart({ trend }) {
  return (
    <div className="bg-white rounded-xl border border-[#E4DFD1] p-5">
      <h3 className="font-display text-base text-teal mb-4">Tren Bulanan</h3>
      {trend.length === 0 ? (
        <p className="text-xs text-[#6B7280]">Belum cukup data untuk menampilkan tren.</p>
      ) : (
        <div style={{ width: "100%", height: 260 }}>
          <ResponsiveContainer>
            <LineChart data={trend} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD1" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#6B7280" }} />
              <YAxis tick={{ fontSize: 11, fill: "#6B7280" }} tickFormatter={compactRupiah} width={50} />
              <Tooltip formatter={(v) => rupiah(v)} labelStyle={{ color: "#1C2321" }} contentStyle={{ borderRadius: 8, border: "1px solid #E4DFD1", fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="masuk" name="Kas Masuk" stroke="#1F7A5C" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="keluar" name="Kas Keluar" stroke="#B23A3A" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="saldo" name="Saldo Bersih" stroke="#B8892B" strokeWidth={2} strokeDasharray="4 3" dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function FlowNode({ label, value, sub, accent, main }) {
  return (
    <div
      className={`rounded-lg px-4 py-3 text-center w-full max-w-xs border ${
        accent ? "bg-gold text-teal border-gold" :
        main ? "bg-teal text-white border-teal" :
        "bg-[#FAF8F3] text-[#1C2321] border-[#E4DFD1]"
      }`}
    >
      <div className="text-xs font-medium opacity-80">{label}</div>
      <div className="font-display text-lg tabular">{value}</div>
      {sub && <div className="text-[10px] opacity-70 mt-0.5">{sub}</div>}
    </div>
  );
}

export function Field({ label, children }) {
  return (
    <label className="block">
      {label && <span className="block text-xs font-medium text-[#6B7280] mb-1">{label}</span>}
      {children}
    </label>
  );
}
