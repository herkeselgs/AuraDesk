"use client";

import dynamic from "next/dynamic";

// History reads localStorage, so render it client-only to avoid hydration noise.
const HistoryView = dynamic(
  () => import("@/components/history/HistoryView").then((m) => m.HistoryView),
  { ssr: false },
);

export default function HistoryPage() {
  return <HistoryView />;
}
