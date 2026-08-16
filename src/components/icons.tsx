import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 20, strokeWidth = 1.75, ...props }: IconProps & { strokeWidth?: number }) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    ...props,
  };
}

export const Icon = {
  Home: (p: IconProps) => (
    <svg {...base(p)}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /></svg>
  ),
  Wallet: (p: IconProps) => (
    <svg {...base(p)}><path d="M3 7a2 2 0 0 1 2-2h12v4" /><path d="M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H5" /><circle cx="17" cy="13" r="1.2" /></svg>
  ),
  Transfer: (p: IconProps) => (
    <svg {...base(p)}><path d="m17 3 4 4-4 4" /><path d="M21 7H7" /><path d="m7 21-4-4 4-4" /><path d="M3 17h14" /></svg>
  ),
  Card: (p: IconProps) => (
    <svg {...base(p)}><rect x="2" y="5" width="20" height="14" rx="2.5" /><path d="M2 10h20" /><path d="M6 15h4" /></svg>
  ),
  Piggy: (p: IconProps) => (
    <svg {...base(p)}><path d="M19 11a7 7 0 1 0-7 7h5a2 2 0 0 0 2-2v-1" /><path d="M15.5 8.5h.01" /><path d="M9 5.5A3 3 0 0 1 13 4" /><path d="M6 18v2" /><path d="M14 18v2" /></svg>
  ),
  Chart: (p: IconProps) => (
    <svg {...base(p)}><path d="M4 20V4" /><path d="M4 20h16" /><path d="m7 15 3-4 3 3 4-6" /></svg>
  ),
  Receipt: (p: IconProps) => (
    <svg {...base(p)}><path d="M5 3v18l2-1 2 1 2-1 2 1 2-1 2 1V3l-2 1-2-1-2 1-2-1-2 1Z" /><path d="M9 8h6" /><path d="M9 12h6" /></svg>
  ),
  Bolt: (p: IconProps) => (
    <svg {...base(p)}><path d="M13 3 4 14h6l-1 7 9-11h-6l1-7Z" /></svg>
  ),
  Shield: (p: IconProps) => (
    <svg {...base(p)}><path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></svg>
  ),
  Users: (p: IconProps) => (
    <svg {...base(p)}><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5" /><path d="M16 5.5a3 3 0 0 1 0 5.5" /><path d="M18 15c2 .6 3 2.2 3 5" /></svg>
  ),
  Alert: (p: IconProps) => (
    <svg {...base(p)}><path d="M12 3 2 20h20L12 3Z" /><path d="M12 9v5" /><path d="M12 17h.01" /></svg>
  ),
  Scale: (p: IconProps) => (
    <svg {...base(p)}><path d="M12 3v18" /><path d="M6 21h12" /><path d="m6 7 -3 6a3 3 0 0 0 6 0Z" /><path d="m18 7 -3 6a3 3 0 0 0 6 0Z" /><path d="M4 7h16" /></svg>
  ),
  Key: (p: IconProps) => (
    <svg {...base(p)}><circle cx="7.5" cy="15.5" r="3.5" /><path d="m10 13 9-9" /><path d="m16 4 3 3" /><path d="m13 7 2.5 2.5" /></svg>
  ),
  List: (p: IconProps) => (
    <svg {...base(p)}><path d="M8 6h13" /><path d="M8 12h13" /><path d="M8 18h13" /><path d="M3 6h.01M3 12h.01M3 18h.01" /></svg>
  ),
  Plus: (p: IconProps) => (
    <svg {...base(p)}><path d="M12 5v14" /><path d="M5 12h14" /></svg>
  ),
  Send: (p: IconProps) => (
    <svg {...base(p)}><path d="m22 2-7 20-4-9-9-4 20-7Z" /><path d="M22 2 11 13" /></svg>
  ),
  Deposit: (p: IconProps) => (
    <svg {...base(p)}><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></svg>
  ),
  Lock: (p: IconProps) => (
    <svg {...base(p)}><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>
  ),
  Check: (p: IconProps) => (
    <svg {...base(p)}><path d="m5 12 5 5L20 6" /></svg>
  ),
  X: (p: IconProps) => (
    <svg {...base(p)}><path d="M6 6l12 12" /><path d="M18 6 6 18" /></svg>
  ),
  Arrow: (p: IconProps) => (
    <svg {...base(p)}><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></svg>
  ),
  Search: (p: IconProps) => (
    <svg {...base(p)}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
  ),
  Bell: (p: IconProps) => (
    <svg {...base(p)}><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>
  ),
  Logout: (p: IconProps) => (
    <svg {...base(p)}><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 12h10" /><path d="m7 8-4 4 4 4" /></svg>
  ),
  Sparkle: (p: IconProps) => (
    <svg {...base(p)}><path d="M12 3v4M12 17v4M3 12h4M17 12h4" /><path d="m6.5 6.5 2 2M15.5 15.5l2 2M17.5 6.5l-2 2M8.5 15.5l-2 2" /></svg>
  ),
  Menu: (p: IconProps) => (
    <svg {...base(p)}><path d="M4 6h16M4 12h16M4 18h16" /></svg>
  ),
};

export type IconName = keyof typeof Icon;
