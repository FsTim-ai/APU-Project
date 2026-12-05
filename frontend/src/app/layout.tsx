import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LangProvider } from "@/lib/i18n";
import Header from "@/components/Header";
import Warmup from "@/components/Warmup";

export const metadata: Metadata = {
  title: "kedAI — Tested AI services for Malaysian SMEs",
  description: "Benchmark-verified AI services for Malaysian SMEs. Compare, try, and rent in RM.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#2563eb" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <LangProvider>
          <Warmup />
          <Header />
          <main className="mx-auto w-full max-w-7xl px-4 pb-28 pt-4 sm:px-6 md:pb-12 lg:px-8">{children}</main>
          <footer className="border-t border-border px-4 py-6 text-center text-xs text-muted">
            kedAI hackathon MVP · All payments are <strong>simulated</strong> · LHDN sample codes are an illustrative seed, not legal or tax advice.
          </footer>
        </LangProvider>
      </body>
    </html>
  );
}
