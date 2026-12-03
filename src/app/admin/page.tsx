"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminDashboard, AdminLogin } from "@/components/admin/AdminDashboard";
import { apiRequest } from "@/lib/client";

interface Session {
  authenticated: boolean;
  defaultPasscode: boolean;
}

export default function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);

  const load = useCallback(() => {
    apiRequest<Session>("/api/admin/session")
      .then(setSession)
      .catch(() => setSession({ authenticated: false, defaultPasscode: false }));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const logout = async () => {
    await apiRequest("/api/admin/session", { method: "DELETE" });
    load();
  };

  if (!session) {
    return (
      <div className="flex flex-1 items-center justify-center pt-24">
        <p className="animate-pulse text-sm tracking-widest text-cream/60">載入中…</p>
      </div>
    );
  }
  if (!session.authenticated) {
    return <AdminLogin defaultPasscode={session.defaultPasscode} onSuccess={load} />;
  }
  return <AdminDashboard onLogout={() => void logout()} />;
}
