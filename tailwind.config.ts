import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Core surface tones — deep space blues, not pure black.
        void: {
          900: "#03040a",
          800: "#060810",
          700: "#0a0e1c",
          600: "#0f1528",
          500: "#151d38",
        },
        // Primary accent — electric cyan.
        aura: {
          50: "#e6fbff",
          100: "#b8f4ff",
          200: "#7ce9ff",
          300: "#38d8ff",
          400: "#06c2f0",
          500: "#00a3d9",
          600: "#0082b3",
        },
        // Secondary accent — magenta / plasma.
        plasma: {
          300: "#ff7ce0",
          400: "#ff3fc4",
          500: "#e619a6",
          600: "#b3007e",
        },
        // Signal colors.
        focus: "#38ffce",
        warn: "#ffcc33",
        danger: "#ff4d6d",
        xp: "#a78bfa",
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 0 20px -2px rgba(56, 216, 255, 0.45)",
        "glow-lg": "0 0 45px -5px rgba(56, 216, 255, 0.55)",
        "glow-plasma": "0 0 30px -4px rgba(255, 63, 196, 0.5)",
        "glow-danger": "0 0 30px -4px rgba(255, 77, 109, 0.55)",
        panel: "inset 0 1px 0 0 rgba(255,255,255,0.06), 0 20px 50px -20px rgba(0,0,0,0.8)",
      },
      backgroundImage: {
        "grid-fade":
          "linear-gradient(rgba(56,216,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(56,216,255,0.06) 1px, transparent 1px)",
        "radial-aura":
          "radial-gradient(1200px 600px at 50% -10%, rgba(56,216,255,0.18), transparent 60%)",
      },
      keyframes: {
        "pulse-ring": {
          "0%": { transform: "scale(0.9)", opacity: "0.7" },
          "100%": { transform: "scale(1.6)", opacity: "0" },
        },
        scan: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100%)" },
        },
        flicker: {
          "0%, 100%": { opacity: "1" },
          "45%": { opacity: "0.85" },
          "50%": { opacity: "0.4" },
          "55%": { opacity: "0.9" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
        "spin-slow": {
          to: { transform: "rotate(360deg)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        "pulse-ring": "pulse-ring 2.4s cubic-bezier(0.4,0,0.6,1) infinite",
        scan: "scan 4s linear infinite",
        flicker: "flicker 3s linear infinite",
        float: "float 5s ease-in-out infinite",
        "spin-slow": "spin-slow 14s linear infinite",
        shimmer: "shimmer 2.5s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
