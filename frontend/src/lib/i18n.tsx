"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

const DICT = {
  en: {
    tagline: "Tested AI for Malaysian SMEs", devStudio: "Developer Studio", workspace: "My Workspace", home: "Home",
    heroTitle: "AI services for Malaysian SMEs — tested on Malaysian data before you rent",
    heroSub: "Compare verified AI services side by side, try them on real samples, and pay in RM.",
    describe: "Describe your business task in BM, English, 中文 or Manglish", match: "Find Right AI", matching: "Matching…",
    budget: "Budget", anyBudget: "Any budget", browse: "Or browse verified task categories", compareScorecards: "Compare Scorecards",
    testedServices: "tested services", fromPrice: "From", perRun: "/run", perMonth: "/mo",
    s1: "Select Task", s2: "Compare", s3: "Seller", s4: "Try Sample", s5: "Running", s6: "Results", s7: "Rent (Sim)",
    quality: "Quality", sources: "Sources", privacy: "Privacy (PDPA)", pricing: "Pricing", compareSel: "Compare in Sandbox",
    selectUpTo: "Select 2–3 services", sortBy: "Sort by", runCompare: "Run Live Comparison (Free)", running: "Running…",
    rent: "Rent This AI", simBanner: "SIMULATION — NO REAL MONEY CHARGED", back: "Back", viewSeller: "View seller",
    evidence: "Scorecard evidence", close: "Close", piiMask: "Auto-mask MyKad & +60/+65 phone numbers", customInput: "Or paste your own text (max 2,000 chars)",
    sampleInput: "Sample input", yourPlan: "Choose plan", payMethod: "Payment method (simulated)", pay: "Simulate Instant Payment",
    chargeFree: "RM 0.00 charged if a run fails or times out.", langBm: "BM", langEn: "EN",
  },
  bm: {
    tagline: "AI teruji untuk PKS Malaysia", devStudio: "Studio Pembangun", workspace: "Ruang Kerja Saya", home: "Utama",
    heroTitle: "Perkhidmatan AI untuk PKS Malaysia — diuji dengan data Malaysia sebelum anda sewa",
    heroSub: "Bandingkan AI yang disahkan, cuba dengan sampel sebenar, dan bayar dalam RM.",
    describe: "Terangkan tugas perniagaan anda dalam BM, English, 中文 atau Manglish", match: "Cari AI Sesuai", matching: "Memadankan…",
    budget: "Bajet", anyBudget: "Mana-mana bajet", browse: "Atau layari kategori tugas yang disahkan", compareScorecards: "Bandingkan Kad Skor",
    testedServices: "perkhidmatan diuji", fromPrice: "Bermula", perRun: "/larian", perMonth: "/bln",
    s1: "Pilih Tugas", s2: "Banding", s3: "Penjual", s4: "Cuba Sampel", s5: "Berjalan", s6: "Hasil", s7: "Sewa (Sim)",
    quality: "Kualiti", sources: "Sumber", privacy: "Privasi (PDPA)", pricing: "Harga", compareSel: "Banding dalam Sandbox",
    selectUpTo: "Pilih 2–3 perkhidmatan", sortBy: "Isih", runCompare: "Jalankan Perbandingan (Percuma)", running: "Sedang berjalan…",
    rent: "Sewa AI Ini", simBanner: "SIMULASI — TIADA WANG SEBENAR DIKENAKAN", back: "Kembali", viewSeller: "Lihat penjual",
    evidence: "Bukti kad skor", close: "Tutup", piiMask: "Auto-sembunyi MyKad & nombor telefon +60/+65", customInput: "Atau tampal teks sendiri (maks 2,000 aksara)",
    sampleInput: "Input sampel", yourPlan: "Pilih pelan", payMethod: "Kaedah bayaran (simulasi)", pay: "Simulasi Bayaran Segera",
    chargeFree: "RM 0.00 dikenakan jika larian gagal atau tamat masa.", langBm: "BM", langEn: "EN",
  },
} as const;

type Lang = "en" | "bm";
type Key = keyof typeof DICT.en;
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string }>({ lang: "en", setLang: () => {}, t: (k) => DICT.en[k] });

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => { const s = localStorage.getItem("kedai-lang"); if (s === "bm" || s === "en") setLangState(s); }, []);
  const setLang = useCallback((l: Lang) => { setLangState(l); localStorage.setItem("kedai-lang", l); document.documentElement.lang = l === "bm" ? "ms" : "en"; }, []);
  const t = useCallback((k: Key) => DICT[lang][k] ?? DICT.en[k], [lang]);
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
