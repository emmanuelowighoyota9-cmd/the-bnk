"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type {
  Account,
  AccountType,
  AppState,
  Card,
  Frequency,
  Payee,
  SavingsGoal,
  Transaction,
} from "@/lib/mock/types";
import { createAppState, createDemoState, DEMO_USER, makeUser, uid } from "@/lib/mock/seed";

const STATE_KEY = "bnk_state_v2";
const USER_KEY = "bnk_user_v2";

type ActionResult = { ok: boolean; error?: string };

interface AppContextValue {
  ready: boolean;
  authed: boolean;
  state: AppState | null;
  login: (email: string, password: string) => ActionResult;
  register: (data: { firstName: string; lastName: string; email: string }) => ActionResult;
  logout: () => void;
  transfer: (fromId: string, toId: string, amount: number, memo?: string) => ActionResult;
  sendMoney: (fromId: string, recipient: string, amount: number, memo?: string) => ActionResult;
  deposit: (accountId: string, amount: number) => ActionResult;
  openAccount: (type: AccountType, name: string) => ActionResult;
  setCardStatus: (cardId: string, status: Card["status"]) => void;
  toggleCardControl: (cardId: string, key: keyof Card["controls"]) => void;
  setCardLimit: (cardId: string, limit: number) => void;
  addVirtualCard: (accountId: string, limit: number) => ActionResult;
  createGoal: (goal: Omit<SavingsGoal, "id" | "currentAmount"> & { currentAmount?: number }) => void;
  contributeToGoal: (goalId: string, amount: number, fromAccountId: string) => ActionResult;
  addPayee: (payee: Omit<Payee, "id">) => Payee;
  schedulePayment: (input: { payeeId: string; fromAccountId: string; amount: number; frequency: Frequency; nextRunAt: string; memo?: string; payNow?: boolean }) => ActionResult;
  cancelScheduledPayment: (id: string) => void;
  placeOrder: (ticker: string, side: "buy" | "sell", shares: number) => ActionResult;
  resetDemo: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function setSessionCookie(on: boolean) {
  if (typeof document === "undefined") return;
  document.cookie = on
    ? `bnk_session=1; path=/; max-age=${60 * 60 * 24 * 7}; samesite=lax`
    : "bnk_session=; path=/; max-age=0";
}

function isAsset(a: Account) {
  return a.accountType === "checking" || a.accountType === "savings" || a.accountType === "investment";
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const [authed, setAuthed] = useState(false);
  const [ready, setReady] = useState(false);
  const persistRef = useRef(false);

  useEffect(() => {
    try {
      const rawUser = localStorage.getItem(USER_KEY);
      const rawState = localStorage.getItem(STATE_KEY);
      if (rawUser && rawState) {
        setState(JSON.parse(rawState));
        setAuthed(true);
        setSessionCookie(true);
      }
    } catch {
      // ignore corrupt storage
    }
    setReady(true);
  }, []);

  const persist = useCallback((next: AppState | null) => {
    setState(next);
    try {
      if (next) localStorage.setItem(STATE_KEY, JSON.stringify(next));
      else localStorage.removeItem(STATE_KEY);
    } catch {
      // ignore quota errors
    }
  }, []);

  // Keep storage in sync whenever state changes after the first load.
  useEffect(() => {
    if (!persistRef.current) {
      persistRef.current = true;
      return;
    }
    try {
      if (state) localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const login = useCallback<AppContextValue["login"]>((email, password) => {
    if (!email || !password) return { ok: false, error: "Email and password are required." };
    // Mock auth: demo account gets the seeded data; any other email gets a fresh populated account.
    const isDemo = email.trim().toLowerCase() === DEMO_USER.email;
    const next = isDemo ? createDemoState() : createAppState(makeUser({ firstName: "Alex", lastName: "Morgan", email: email.trim() }), { rich: true });
    localStorage.setItem(USER_KEY, JSON.stringify(next.user));
    persist(next);
    setAuthed(true);
    setSessionCookie(true);
    return { ok: true };
  }, [persist]);

  const register = useCallback<AppContextValue["register"]>((data) => {
    if (!data.email || !data.firstName || !data.lastName) return { ok: false, error: "All fields are required." };
    const next = createAppState(makeUser(data), { rich: true });
    localStorage.setItem(USER_KEY, JSON.stringify(next.user));
    persist(next);
    setAuthed(true);
    setSessionCookie(true);
    return { ok: true };
  }, [persist]);

  const logout = useCallback(() => {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(STATE_KEY);
    setSessionCookie(false);
    setAuthed(false);
    setState(null);
  }, []);

  const resetDemo = useCallback(() => {
    const next = createDemoState();
    localStorage.setItem(USER_KEY, JSON.stringify(next.user));
    persist(next);
    setAuthed(true);
    setSessionCookie(true);
  }, [persist]);

  // ---- mutations ----

  const applyTx = useCallback((prev: AppState, accountId: string, delta: number, tx: Omit<Transaction, "id" | "accountId" | "currency" | "status" | "runningBalance" | "createdAt"> & Partial<Pick<Transaction, "status" | "createdAt">>): AppState => {
    const accounts = prev.accounts.map((a) => {
      if (a.id !== accountId) return a;
      const balance = Math.round((a.balance + delta) * 100) / 100;
      const available = isAsset(a) ? balance : a.availableBalance - delta;
      return { ...a, balance, availableBalance: Math.round(available * 100) / 100 };
    });
    const acct = accounts.find((a) => a.id === accountId)!;
    const newTx: Transaction = {
      id: uid("tx"),
      accountId,
      currency: "USD",
      status: tx.status ?? "posted",
      runningBalance: isAsset(acct) ? acct.balance : undefined,
      createdAt: tx.createdAt ?? new Date().toISOString(),
      ...tx,
    };
    return { ...prev, accounts, transactions: [newTx, ...prev.transactions] };
  }, []);

  const transfer = useCallback<AppContextValue["transfer"]>((fromId, toId, amount, memo) => {
    if (!state) return { ok: false, error: "Not ready." };
    if (fromId === toId) return { ok: false, error: "Choose two different accounts." };
    if (!(amount > 0)) return { ok: false, error: "Enter an amount greater than zero." };
    const from = state.accounts.find((a) => a.id === fromId);
    const to = state.accounts.find((a) => a.id === toId);
    if (!from || !to) return { ok: false, error: "Account not found." };
    if (isAsset(from) && from.availableBalance < amount) return { ok: false, error: "Insufficient available balance." };
    setState((prev) => {
      if (!prev) return prev;
      let next = applyTx(prev, fromId, -amount, { txType: "transfer", amount: -amount, description: `Transfer to ${to.accountName}`, category: "Transfer" });
      next = applyTx(next, toId, amount, { txType: "transfer", amount, description: `Transfer from ${from.accountName}${memo ? ` — ${memo}` : ""}`, category: "Transfer" });
      return next;
    });
    return { ok: true };
  }, [state, applyTx]);

  const sendMoney = useCallback<AppContextValue["sendMoney"]>((fromId, recipient, amount, memo) => {
    if (!state) return { ok: false, error: "Not ready." };
    if (!(amount > 0)) return { ok: false, error: "Enter an amount greater than zero." };
    const from = state.accounts.find((a) => a.id === fromId);
    if (!from) return { ok: false, error: "Account not found." };
    if (from.availableBalance < amount) return { ok: false, error: "Insufficient available balance." };
    setState((prev) => (prev ? applyTx(prev, fromId, -amount, { txType: "payment", amount: -amount, description: `Sent to ${recipient}${memo ? ` — ${memo}` : ""}`, merchantName: recipient, category: "Send" }) : prev));
    return { ok: true };
  }, [state, applyTx]);

  const deposit = useCallback<AppContextValue["deposit"]>((accountId, amount) => {
    if (!state) return { ok: false, error: "Not ready." };
    if (!(amount > 0)) return { ok: false, error: "Enter an amount greater than zero." };
    setState((prev) => (prev ? applyTx(prev, accountId, amount, { txType: "deposit", amount, description: "Mobile check deposit", category: "Deposit", status: "pending" }) : prev));
    return { ok: true };
  }, [state, applyTx]);

  const openAccount = useCallback<AppContextValue["openAccount"]>((type, name) => {
    if (!state) return { ok: false, error: "Not ready." };
    const prefix = type === "checking" ? "4021" : type === "savings" ? "4022" : type === "investment" ? "4090" : "4470";
    const account: Account = {
      id: uid("acct"),
      accountType: type,
      accountName: name || `New ${type}`,
      accountNumber: prefix + Math.floor(1000000 + Math.random() * 8999999),
      routingNumber: "021000021",
      balance: 0,
      availableBalance: 0,
      currency: "USD",
      status: "active",
      interestRate: type === "savings" ? 0.0425 : undefined,
      openedAt: new Date().toISOString(),
    };
    setState((prev) => (prev ? { ...prev, accounts: [...prev.accounts, account] } : prev));
    return { ok: true };
  }, [state]);

  const setCardStatus = useCallback<AppContextValue["setCardStatus"]>((cardId, status) => {
    setState((prev) => (prev ? { ...prev, cards: prev.cards.map((c) => (c.id === cardId ? { ...c, status } : c)) } : prev));
  }, []);

  const toggleCardControl = useCallback<AppContextValue["toggleCardControl"]>((cardId, key) => {
    setState((prev) => (prev ? { ...prev, cards: prev.cards.map((c) => (c.id === cardId ? { ...c, controls: { ...c.controls, [key]: !c.controls[key] } } : c)) } : prev));
  }, []);

  const setCardLimit = useCallback<AppContextValue["setCardLimit"]>((cardId, limit) => {
    setState((prev) => (prev ? { ...prev, cards: prev.cards.map((c) => (c.id === cardId ? { ...c, spendingLimitMonthly: limit } : c)) } : prev));
  }, []);

  const addVirtualCard = useCallback<AppContextValue["addVirtualCard"]>((accountId, limit) => {
    if (!state) return { ok: false, error: "Not ready." };
    const card: Card = {
      id: uid("card"),
      accountId,
      cardType: "debit",
      cardNetwork: "visa",
      nameOnCard: `${state.user.firstName} ${state.user.lastName}`.toUpperCase(),
      lastFour: String(Math.floor(1000 + Math.random() * 8999)),
      expiryMonth: ((new Date().getMonth() + 1) % 12) + 1,
      expiryYear: new Date().getFullYear() + 4,
      status: "active",
      isVirtual: true,
      spendingLimitMonthly: limit,
      spentThisMonth: 0,
      cashbackRate: 1,
      gradient: "linear-gradient(135deg, #0891b2 0%, #4f46e5 100%)",
      controls: { internationalEnabled: false, onlineEnabled: true, atmEnabled: false, contactlessEnabled: false },
    };
    setState((prev) => (prev ? { ...prev, cards: [...prev.cards, card] } : prev));
    return { ok: true };
  }, [state]);

  const createGoal = useCallback<AppContextValue["createGoal"]>((goal) => {
    const newGoal: SavingsGoal = { id: uid("goal"), currentAmount: goal.currentAmount ?? 0, ...goal };
    setState((prev) => (prev ? { ...prev, savingsGoals: [...prev.savingsGoals, newGoal] } : prev));
  }, []);

  const contributeToGoal = useCallback<AppContextValue["contributeToGoal"]>((goalId, amount, fromAccountId) => {
    if (!state) return { ok: false, error: "Not ready." };
    if (!(amount > 0)) return { ok: false, error: "Enter an amount greater than zero." };
    const from = state.accounts.find((a) => a.id === fromAccountId);
    const goal = state.savingsGoals.find((g) => g.id === goalId);
    if (!from || !goal) return { ok: false, error: "Not found." };
    if (from.availableBalance < amount) return { ok: false, error: "Insufficient available balance." };
    setState((prev) => {
      if (!prev) return prev;
      const next = applyTx(prev, fromAccountId, -amount, { txType: "transfer", amount: -amount, description: `Contribution to ${goal.name}`, category: "Savings" });
      return { ...next, savingsGoals: next.savingsGoals.map((g) => (g.id === goalId ? { ...g, currentAmount: Math.round((g.currentAmount + amount) * 100) / 100 } : g)) };
    });
    return { ok: true };
  }, [state, applyTx]);

  const addPayee = useCallback<AppContextValue["addPayee"]>((payee) => {
    const newPayee: Payee = { id: uid("payee"), ...payee };
    setState((prev) => (prev ? { ...prev, payees: [...prev.payees, newPayee] } : prev));
    return newPayee;
  }, []);

  const schedulePayment = useCallback<AppContextValue["schedulePayment"]>((input) => {
    if (!state) return { ok: false, error: "Not ready." };
    if (!(input.amount > 0)) return { ok: false, error: "Enter an amount greater than zero." };
    const from = state.accounts.find((a) => a.id === input.fromAccountId);
    const payee = state.payees.find((p) => p.id === input.payeeId);
    if (!from || !payee) return { ok: false, error: "Not found." };
    if (input.payNow) {
      if (from.availableBalance < input.amount) return { ok: false, error: "Insufficient available balance." };
      setState((prev) => (prev ? applyTx(prev, input.fromAccountId, -input.amount, { txType: "payment", amount: -input.amount, description: `Bill payment — ${payee.name}`, merchantName: payee.name, category: "Bills" }) : prev));
      return { ok: true };
    }
    setState((prev) => (prev ? {
      ...prev,
      scheduledPayments: [
        { id: uid("pay"), payeeId: input.payeeId, fromAccountId: input.fromAccountId, amount: input.amount, frequency: input.frequency, nextRunAt: input.nextRunAt, memo: input.memo, status: "scheduled" },
        ...prev.scheduledPayments,
      ],
    } : prev));
    return { ok: true };
  }, [state, applyTx]);

  const cancelScheduledPayment = useCallback<AppContextValue["cancelScheduledPayment"]>((id) => {
    setState((prev) => (prev ? { ...prev, scheduledPayments: prev.scheduledPayments.map((p) => (p.id === id ? { ...p, status: "canceled" } : p)) } : prev));
  }, []);

  const placeOrder = useCallback<AppContextValue["placeOrder"]>((ticker, side, shares) => {
    if (!state) return { ok: false, error: "Not ready." };
    if (!(shares > 0)) return { ok: false, error: "Enter a share amount greater than zero." };
    const holding = state.portfolio.holdings.find((h) => h.ticker === ticker);
    if (!holding) return { ok: false, error: "Ticker not held." };
    const cost = Math.round(holding.currentPrice * shares * 100) / 100;
    if (side === "buy" && state.portfolio.cash < cost) return { ok: false, error: "Not enough cash in portfolio." };
    if (side === "sell" && holding.shares < shares) return { ok: false, error: "Not enough shares to sell." };
    setState((prev) => {
      if (!prev) return prev;
      const holdings = prev.portfolio.holdings.map((h) => {
        if (h.ticker !== ticker) return h;
        const newShares = side === "buy" ? h.shares + shares : h.shares - shares;
        const avgCost = side === "buy" ? (h.avgCost * h.shares + holding.currentPrice * shares) / newShares : h.avgCost;
        return { ...h, shares: Math.round(newShares * 1e8) / 1e8, avgCost: Math.round(avgCost * 10000) / 10000 };
      });
      const cash = Math.round((prev.portfolio.cash + (side === "buy" ? -cost : cost)) * 100) / 100;
      return { ...prev, portfolio: { ...prev.portfolio, holdings, cash } };
    });
    return { ok: true };
  }, [state]);

  const value = useMemo<AppContextValue>(() => ({
    ready, authed, state,
    login, register, logout, transfer, sendMoney, deposit, openAccount,
    setCardStatus, toggleCardControl, setCardLimit, addVirtualCard,
    createGoal, contributeToGoal, addPayee, schedulePayment, cancelScheduledPayment,
    placeOrder, resetDemo,
  }), [ready, authed, state, login, register, logout, transfer, sendMoney, deposit, openAccount, setCardStatus, toggleCardControl, setCardLimit, addVirtualCard, createGoal, contributeToGoal, addPayee, schedulePayment, cancelScheduledPayment, placeOrder, resetDemo]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
