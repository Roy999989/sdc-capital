import { useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import {
  Network, MoreVertical, Check, Building2, Store, Wallet,
  LayoutDashboard, Layers, TrendingUp, Receipt, LogOut,
} from "lucide-react";
import { useAuth } from "../lib/auth";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/alokasi", label: "Alokasi Modal", icon: Layers },
  { href: "/rencana", label: "Rencana vs Realisasi", icon: TrendingUp },
  { href: "/transaksi", label: "Transaksi", icon: Receipt },
  { href: "/struktur", label: "Struktur", icon: Building2 },
];

export default function Layout({ structure, scope, setScope, children }) {
  const router = useRouter();
  const { profile, role, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const scopeLabel = (() => {
    if (!structure) return "";
    if (scope.type === "group") return `${structure.holdingName} (Semua)`;
    if (scope.type === "holding") return `${structure.holdingName} (Holding)`;
    if (scope.type === "cv") return structure.cvs.find((c) => c.id === scope.id)?.name || "";
    if (scope.type === "outlet") {
      for (const cv of structure.cvs) {
        const o = cv.outlets.find((o) => o.id === scope.id);
        if (o) return o.name;
      }
    }
    return "";
  })();

  return (
    <div className="min-h-screen bg-cream text-[#1C2321]">
      <header className="border-b border-[#E4DFD1] bg-teal text-cream relative no-print">
        <div className="max-w-6xl mx-auto px-5 py-5 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gold flex items-center justify-center shrink-0">
              <Network size={20} className="text-teal" />
            </div>
            <div>
              <h1 className="font-display text-xl leading-tight">Arus Kas {scopeLabel}</h1>
              <p className="text-xs text-[#CFE3DF]">{profile?.email} · {role === "owner" ? "Owner" : "Finance"}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Pindah tampilan"
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10 transition-colors"
              >
                <MoreVertical size={18} />
              </button>
              {menuOpen && structure && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 top-10 z-20 w-64 bg-white rounded-xl border border-[#E4DFD1] shadow-lg py-2 text-[#1C2321] max-h-96 overflow-y-auto">
                    <div className="px-3 py-1.5 text-[10px] uppercase tracking-wide text-[#6B7280]">Pindah tampilan</div>
                    <ScopeItem active={scope.type === "group"} icon={Network} label={`${structure.holdingName} (Semua)`} onClick={() => { setScope({ type: "group" }); setMenuOpen(false); }} />
                    <ScopeItem active={scope.type === "holding"} icon={Wallet} label={`${structure.holdingName} (Holding saja)`} onClick={() => { setScope({ type: "holding" }); setMenuOpen(false); }} />
                    {structure.cvs.map((cv) => (
                      <div key={cv.id}>
                        <ScopeItem active={scope.type === "cv" && scope.id === cv.id} icon={Building2} label={cv.name} onClick={() => { setScope({ type: "cv", id: cv.id }); setMenuOpen(false); }} />
                        {cv.outlets.map((o) => (
                          <ScopeItem key={o.id} indent active={scope.type === "outlet" && scope.id === o.id} icon={Store} label={o.name} onClick={() => { setScope({ type: "outlet", id: o.id, cvId: cv.id }); setMenuOpen(false); }} />
                        ))}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
            <button onClick={logout} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10 transition-colors" aria-label="Keluar">
              <LogOut size={17} />
            </button>
          </div>
        </div>
        <nav className="max-w-6xl mx-auto px-5 flex gap-1 overflow-x-auto">
          {NAV.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors whitespace-nowrap ${
                router.pathname === it.href ? "bg-cream text-teal" : "text-[#CFE3DF] hover:text-white"
              }`}
            >
              <it.icon size={15} /> {it.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="max-w-6xl mx-auto px-5 py-6">{children}</main>
    </div>
  );
}

function ScopeItem({ active, icon: Icon, label, onClick, indent }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-[#FAF8F3] transition-colors ${indent ? "pl-8" : ""} ${active ? "text-teal font-medium" : "text-[#1C2321]"}`}
    >
      <Icon size={14} className={active ? "text-gold" : "text-[#6B7280]"} />
      <span className="flex-1 truncate">{label}</span>
      {active && <Check size={14} className="text-gold" />}
    </button>
  );
}
