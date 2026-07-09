import {
  Smartphone,
  Target,
  Zap,
  ScanFace,
  Shield,
  Trophy,
  MonitorSmartphone,
  EyeOff,
} from "lucide-react";

const FEATURES = [
  {
    icon: Smartphone,
    title: "Distraction breaches",
    body: "Pick up your phone and a monster erupts over your feed, draining your shield until you put it down. Impossible to ignore.",
    color: "#ff4d6d",
  },
  {
    icon: Target,
    title: "Commit to a task",
    body: "Name what you're working on before you start. The battle becomes a commitment — and the recap holds you to it.",
    color: "#7ce9ff",
  },
  {
    icon: Zap,
    title: "Combo you protect",
    body: "Every focused second builds a combo multiplier toward a higher rank. One breach and it's gone. Don't break the chain.",
    color: "#38ffce",
  },
  {
    icon: Shield,
    title: "A shield to defend",
    body: "Your attention is the only thing keeping your shield alive. Drift, leave, or grab your phone and it takes real damage.",
    color: "#a78bfa",
  },
  {
    icon: ScanFace,
    title: "Real gaze & presence",
    body: "On-device face-mesh tracking knows when you're present, looking at your work, or drifting away.",
    color: "#38d8ff",
  },
  {
    icon: EyeOff,
    title: "Honest tracking",
    body: "Hide the tab and the run auto-pauses and is marked unverified — no fake background focus. Compact mode keeps a mini-HUD in view.",
    color: "#ffcc33",
  },
  {
    icon: Trophy,
    title: "Ranked recaps",
    body: "Every battle ends with an S–D rank, a shield timeline marking each breach, XP, and a task-completion check.",
    color: "#ff9e3f",
  },
  {
    icon: MonitorSmartphone,
    title: "Runs in your browser",
    body: "All computer vision executes locally with MediaPipe. Your camera feed never leaves your machine.",
    color: "#38ffce",
  },
];

export function FeatureGrid() {
  return (
    <section id="features" className="mx-auto max-w-6xl px-5 py-16 lg:py-24">
      <div className="mx-auto max-w-2xl text-center">
        <span className="label-mono">The systems</span>
        <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
          Distraction, made visible and costly.
        </h2>
        <p className="mt-3 text-slate-400">
          Eight interlocking systems turn "don't touch your phone" into a game you can actually lose.
        </p>
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f) => (
          <div key={f.title} className="glass group relative overflow-hidden p-5 transition-transform duration-300 hover:-translate-y-1">
            <div className="grid h-11 w-11 place-items-center rounded-xl transition-transform group-hover:scale-110" style={{ background: `${f.color}18`, color: f.color }}>
              <f.icon size={20} />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-white">{f.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{f.body}</p>
            <div className="pointer-events-none absolute -bottom-8 -right-8 h-24 w-24 rounded-full opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-40" style={{ background: f.color }} />
          </div>
        ))}
      </div>
    </section>
  );
}
