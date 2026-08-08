"use client";

import { useEffect } from "react";
import { Icon } from "./icons";

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  dark = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  dark?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative z-10 w-full max-w-md rounded-t-2xl sm:rounded-2xl p-6 shadow-xl ${
          dark ? "border border-slate-800 bg-slate-900 text-white" : "bg-white"
        }`}
      >
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2 className={`text-lg font-bold ${dark ? "text-white" : "text-slate-900"}`}>{title}</h2>
            {description && (
              <p className={`mt-0.5 text-sm ${dark ? "text-slate-400" : "text-slate-500"}`}>{description}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className={`rounded-lg p-1.5 ${dark ? "text-slate-400 hover:bg-slate-800" : "text-slate-400 hover:bg-slate-100"}`}
            aria-label="Close"
          >
            <Icon.X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const TONES: Record<string, string> = {
  green: "bg-emerald-100 text-emerald-700",
  yellow: "bg-amber-100 text-amber-700",
  red: "bg-red-100 text-red-700",
  blue: "bg-blue-100 text-blue-700",
  gray: "bg-slate-100 text-slate-600",
  indigo: "bg-brand-100 text-brand-700",
};

const DARK_TONES: Record<string, string> = {
  green: "bg-emerald-500/15 text-emerald-400",
  yellow: "bg-amber-500/15 text-amber-400",
  red: "bg-red-500/15 text-red-400",
  blue: "bg-blue-500/15 text-blue-400",
  gray: "bg-slate-500/15 text-slate-400",
  indigo: "bg-brand-500/15 text-brand-300",
};

export function StatusBadge({
  children,
  tone = "gray",
  dark = false,
}: {
  children: React.ReactNode;
  tone?: keyof typeof TONES;
  dark?: boolean;
}) {
  const map = dark ? DARK_TONES : TONES;
  return <span className={`badge ${map[tone]}`}>{children}</span>;
}

export function Sparkline({ data, color = "#4f46e5", height = 40 }: { data: number[]; color?: string; height?: number }) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const width = 120;
  const points = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((v - min) / range) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden>
      <polyline points={points} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EmptyState({ icon, title, hint }: { icon?: React.ReactNode; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/50 py-14 text-center">
      {icon && <div className="mb-3 text-slate-300">{icon}</div>}
      <p className="font-medium text-slate-600">{title}</p>
      {hint && <p className="mt-1 text-sm text-slate-400">{hint}</p>}
    </div>
  );
}

export function Toast({ message, tone = "green" }: { message: string; tone?: "green" | "red" }) {
  return (
    <div
      className={`fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-xl px-5 py-3 text-sm font-medium text-white shadow-lg ${
        tone === "green" ? "bg-emerald-600" : "bg-red-600"
      }`}
      role="status"
    >
      {message}
    </div>
  );
}
