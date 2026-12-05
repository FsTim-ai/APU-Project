"use client";
import { useEffect } from "react";
import { API_URL } from "@/lib/api";
/** Non-blocking ping so a cold Render container is warm by Step 4 (NFR-2). */
export default function Warmup() {
  useEffect(() => { fetch(`${API_URL}/v1/health/warmup`).catch(() => {}); }, []);
  return null;
}
