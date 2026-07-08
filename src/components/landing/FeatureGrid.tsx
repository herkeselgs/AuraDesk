import {
  Eye,
  Smartphone,
  Armchair,
  Bot,
  Droplets,
  Trophy,
  ScanFace,
  Gauge,
} from "lucide-react";

const FEATURES = [
  {
    icon: ScanFace,
    title: "Presence & gaze tracking",
    body: "Face-mesh optics know when you're at the desk, centered, and actually looking at your work.",
    color: "#38ffce",
  },
  {
    icon: Smartphone,
    title: "Distraction attacks",
    body: "Pull out your phone and the HUD flares red — a distraction enemy strikes your shield.",
    color: "#ff4d6d",
  },
  {
    icon: Bot,
    title: "Evolving AI companion",
    body: "A living energy core that charges as you focus, panics when you drift, and evolves as you level up.",
    color: "#7ce9ff",
  },
  {
    icon: Armchair,
    title: "Posture coaching",
    body: "A pose skeleton watches your shoulders and neck, nudging you when you start to slouch.",
    color: "#a78bfa",
  },
  {
    icon: Droplets,
    title: "Hydration bonuses",
    body: "Reach for your bottle and earn a hydration boost. Your desk habits become game mechanics.",
    color: "#38d8ff",
  },
  {
    icon: Gauge,
    title: "Live focus score",
    body: "A smoothed, real-time focus meter, streaks, and XP — tuned with hysteresis so it never flickers.",
    color: "#ffcc33",
  },
  {
    icon: Trophy,
    title: "Game-style recaps",
    body: "Every run ends with a ranked results screen: S–D grade, timeline chart, and achievements.",
    color: "#ff9e3f",
  },
  {
    icon: Eye,
    title: "Runs in your browser",
    body: "All computer vision executes on-device with MediaPipe. Your camera feed never leaves your machine.",
    color: "#38ffce",
  },
];

export function FeatureGrid() {
  return (
    <section id="features" className="mx-auto max-w-6xl px-5 py-16 lg:py-24">
      <div className="mx-auto max-w-2xl text-center">
        <span className="label-mono">The systems</span>
        <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
          Real signals. Real game.
        </h2>
        <p className="mt-3 text-slate-400">
          Eight interlocking systems turn ordinary desk behavior into a playable focus experience.
        </p>
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f) => (
          <div
            key={f.title}
            className="glass group relative overflow-hidden p-5 transition-transform duration-300 hover:-translate-y-1"
          >
            <div
              className="grid h-11 w-11 place-items-center rounded-xl transition-transform group-hover:scale-110"
              style={{ background: `${f.color}18`, color: f.color }}
            >
              <f.icon size={20} />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-white">{f.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{f.body}</p>
            <div
              className="pointer-events-none absolute -bottom-8 -right-8 h-24 w-24 rounded-full opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-40"
              style={{ background: f.color }}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
