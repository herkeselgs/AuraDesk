import { Camera, ScanEye, Gamepad2, Award } from "lucide-react";

const STEPS = [
  {
    icon: Camera,
    step: "01",
    title: "Grant camera access",
    body: "Click start and allow your webcam. Everything runs locally — no account, no upload.",
  },
  {
    icon: ScanEye,
    step: "02",
    title: "The HUD locks on",
    body: "On-device vision models calibrate and a cyberpunk overlay snaps onto your real desk.",
  },
  {
    icon: Gamepad2,
    step: "03",
    title: "Focus to play",
    body: "Stay locked in to charge your companion and build streaks. Distractions trigger live events.",
  },
  {
    icon: Award,
    step: "04",
    title: "Get your recap",
    body: "End the run for a ranked results screen with a focus timeline, XP, and achievements.",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="relative border-y border-white/5 bg-void-800/40">
      <div className="mx-auto max-w-6xl px-5 py-16 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <span className="label-mono">The loop</span>
          <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
            From webcam to focus game in seconds
          </h2>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-4">
          {STEPS.map((s, i) => (
            <div key={s.step} className="relative">
              <div className="glass h-full p-5">
                <div className="flex items-center justify-between">
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-aura-300/15 text-aura-300">
                    <s.icon size={20} />
                  </div>
                  <span className="font-display text-3xl font-black text-white/10">{s.step}</span>
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-white">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{s.body}</p>
              </div>
              {i < STEPS.length - 1 && (
                <div className="absolute -right-2 top-1/2 hidden h-px w-4 -translate-y-1/2 bg-aura-300/30 md:block" />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
