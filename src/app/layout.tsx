import type { Metadata, Viewport } from "next";
import { Orbitron, Rajdhani, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const display = Orbitron({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
  variable: "--font-display",
  display: "swap",
});

const sans = Rajdhani({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AuraDesk — Turn your desk into a focus game",
  description:
    "AuraDesk is a camera-based focus game. Your webcam becomes a cyberpunk HUD, an AI companion reacts to your focus in real time, and every session ends with a game-style recap.",
  keywords: ["focus", "productivity", "computer vision", "webcam", "game", "AI companion"],
  authors: [{ name: "AuraDesk" }],
  openGraph: {
    title: "AuraDesk — Turn your desk into a focus game",
    description:
      "A cyberpunk AR layer over your real desk. Focus to level up your AI companion.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#03040a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
