"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { AdminState, Dispute, FraudAlert, KycCase } from "@/lib/mock/types";
import { createAdminState } from "@/lib/mock/admin-seed";
import { uid } from "@/lib/mock/seed";

const STATE_KEY = "bnk_admin_state_v2";
const SESSION_KEY = "bnk_admin_user_v2";

interface AdminMetrics {
  totalUsers: number;
  activeUsers: number;
  totalBalance: number;
  totalAccounts: number;
  pendingKyc: number;
  openDisputes: number;
  openFraud: number;
  suspended: number;
}

interface AdminContextValue {
  ready: boolean;
  authed: boolean;
  admin: { email: string; name: string } | null;
  state: AdminState | null;
  metrics: AdminMetrics | null;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  reviewKyc: (id: string, decision: "approved" | "rejected") => void;
  setUserStatus: (id: string, status: "active" | "suspended") => void;
  setFraudStatus: (id: string, status: FraudAlert["status"]) => void;
  setDisputeStatus: (id: string, status: Dispute["status"], provisionalCredit?: boolean) => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

function setAdminCookie(on: boolean) {
  if (typeof document === "undefined") return;
  document.cookie = on
    ? `bnk_admin=1; path=/; max-age=${60 * 60 * 24 * 7}; samesite=lax`
    : "bnk_admin=; path=/; max-age=0";
}

function logAction(state: AdminState, actor: string, action: string, entityType: string, entityId: string): AdminState {
  return {
    ...state,
    auditLog: [
      { id: uid("audit"), actor, actorType: "admin", action, entityType, entityId, createdAt: new Date().toISOString() },
      ...state.auditLog,
    ],
  };
}

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AdminState | null>(null);
  const [admin, setAdmin] = useState<{ email: string; name: string } | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const rawSession = localStorage.getItem(SESSION_KEY);
      const rawState = localStorage.getItem(STATE_KEY);
      if (rawSession) {
        setAdmin(JSON.parse(rawSession));
        setState(rawState ? JSON.parse(rawState) : createAdminState());
        setAdminCookie(true);
      }
    } catch {
      // ignore
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (state) {
      try {
        localStorage.setItem(STATE_KEY, JSON.stringify(state));
      } catch {
        // ignore
      }
    }
  }, [state]);

  const login = useCallback<AdminContextValue["login"]>((email, password) => {
    if (!email || !password) return { ok: false, error: "Email and password are required." };
    const session = { email: email.trim(), name: "Sarah Ops" };
    const fresh = createAdminState();
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    setAdmin(session);
    setState(fresh);
    setAdminCookie(true);
    return { ok: true };
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(STATE_KEY);
    setAdminCookie(false);
    setAdmin(null);
    setState(null);
  }, []);

  const actor = admin?.email ?? "admin@thebnk.com";

  const reviewKyc = useCallback<AdminContextValue["reviewKyc"]>((id, decision) => {
    setState((prev) => {
      if (!prev) return prev;
      let kycCase: KycCase | undefined;
      const kycCases = prev.kycCases.map((k) => {
        if (k.id !== id) return k;
        kycCase = k;
        return { ...k, status: decision };
      });
      const users = prev.users.map((u) =>
        kycCase && u.id === kycCase.userId
          ? { ...u, kycStatus: decision === "approved" ? "verified" as const : "rejected" as const, kycTier: decision === "approved" ? 2 : 0 }
          : u,
      );
      let next: AdminState = { ...prev, kycCases, users };
      next = logAction(next, actor, decision === "approved" ? "approved_kyc" : "rejected_kyc", "KYCDocument", id);
      return next;
    });
  }, [actor]);

  const setUserStatus = useCallback<AdminContextValue["setUserStatus"]>((id, status) => {
    setState((prev) => {
      if (!prev) return prev;
      let next: AdminState = { ...prev, users: prev.users.map((u) => (u.id === id ? { ...u, status } : u)) };
      next = logAction(next, actor, status === "suspended" ? "suspended_account" : "reactivated_account", "User", id);
      return next;
    });
  }, [actor]);

  const setFraudStatus = useCallback<AdminContextValue["setFraudStatus"]>((id, status) => {
    setState((prev) => {
      if (!prev) return prev;
      let next: AdminState = { ...prev, fraudAlerts: prev.fraudAlerts.map((f) => (f.id === id ? { ...f, status } : f)) };
      next = logAction(next, actor, `fraud_${status}`, "FraudAlert", id);
      return next;
    });
  }, [actor]);

  const setDisputeStatus = useCallback<AdminContextValue["setDisputeStatus"]>((id, status, provisionalCredit) => {
    setState((prev) => {
      if (!prev) return prev;
      let next: AdminState = {
        ...prev,
        disputes: prev.disputes.map((d) => (d.id === id ? { ...d, status, provisionalCredit: provisionalCredit ?? d.provisionalCredit } : d)),
      };
      next = logAction(next, actor, `dispute_${status}`, "Dispute", id);
      return next;
    });
  }, [actor]);

  const metrics = useMemo<AdminMetrics | null>(() => {
    if (!state) return null;
    return {
      totalUsers: state.users.length,
      activeUsers: state.users.filter((u) => u.status === "active").length,
      totalBalance: Math.round(state.users.reduce((s, u) => s + u.totalBalance, 0) * 100) / 100,
      totalAccounts: state.users.reduce((s, u) => s + u.accountsCount, 0),
      pendingKyc: state.kycCases.filter((k) => k.status === "pending").length,
      openDisputes: state.disputes.filter((d) => d.status === "open" || d.status === "reviewing").length,
      openFraud: state.fraudAlerts.filter((f) => f.status === "open" || f.status === "reviewing").length,
      suspended: state.users.filter((u) => u.status === "suspended").length,
    };
  }, [state]);

  const value = useMemo<AdminContextValue>(() => ({
    ready, authed: !!admin, admin, state, metrics,
    login, logout, reviewKyc, setUserStatus, setFraudStatus, setDisputeStatus,
  }), [ready, admin, state, metrics, login, logout, reviewKyc, setUserStatus, setFraudStatus, setDisputeStatus]);

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used within AdminProvider");
  return ctx;
}
