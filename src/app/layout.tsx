import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "The Bnk — Digital Banking Ecosystem",
  description:
    "Next-generation digital banking — banking, wealth, smart cards, and AI insights on one intelligent platform.",
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} bg-[color:var(--page)]`}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
