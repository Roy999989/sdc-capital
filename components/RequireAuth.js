import { useRouter } from "next/router";
import { useEffect } from "react";
import { useAuth } from "../lib/auth";
import { Loader2 } from "lucide-react";

export default function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream">
        <div className="flex flex-col items-center gap-3 text-teal">
          <Loader2 className="animate-spin" size={28} />
          <span className="text-sm">Memuat...</span>
        </div>
      </div>
    );
  }

  return children;
}
