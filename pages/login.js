import { useState } from "react";
import { useRouter } from "next/router";
import { useAuth } from "../lib/auth";
import { Network, Loader2 } from "lucide-react";

export default function Login() {
  const { login, user } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) {
    router.replace("/");
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email, password);
      router.push("/");
    } catch (err) {
      setError("Email atau password salah. Hubungi admin jika akun belum dibuat.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-cream px-4">
      <div className="w-full max-w-sm bg-white rounded-xl border border-[#E4DFD1] p-8">
        <div className="flex flex-col items-center mb-6">
          <div className="w-12 h-12 rounded-lg bg-gold flex items-center justify-center mb-3">
            <Network size={22} className="text-teal" />
          </div>
          <h1 className="font-display text-xl text-teal">Arus Kas SDC Group</h1>
          <p className="text-xs text-[#6B7280] mt-1">Masuk untuk melanjutkan</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="email" required placeholder="Email"
            value={email} onChange={(e) => setEmail(e.target.value)}
            className="input"
          />
          <input
            type="password" required placeholder="Password"
            value={password} onChange={(e) => setPassword(e.target.value)}
            className="input"
          />
          {error && <p className="text-xs text-[#B23A3A]">{error}</p>}
          <button
            type="submit" disabled={busy}
            className="w-full bg-teal text-white text-sm font-medium py-2.5 rounded-lg hover:bg-[#093f3b] transition-colors flex items-center justify-center gap-2"
          >
            {busy && <Loader2 size={14} className="animate-spin" />}
            Masuk
          </button>
        </form>
        <p className="text-[11px] text-[#6B7280] mt-4 text-center">
          Akun dibuat oleh admin lewat Firebase Console. Hubungi Roy jika belum punya akses.
        </p>
      </div>
    </div>
  );
}
