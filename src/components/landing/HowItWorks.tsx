import { Target, Swords, Shield, Award } from "lucide-react";

const STEPS = [
  {
    icon: Target,
    step: "01",
    title: "Commit to a task",
    body: "Name what you're doing, pick a duration and intensity. This is your commitment for the run.",
  },
  {
    icon: Swords,
    step: "02",
    title: "Battle starts",
    body: "Allow your webcam (100% on-device), the shield charges, and the arena locks onto your desk.",
  },
  {
    icon: Shield,
    step: "03",
    title: "Defend your focus",
    body: "Stay present to build a combo. Grab your phone and a monster attacks your shield until you stop.",
  },
  {
    icon: Award,
    step: "04",
    title: "Get ranked",
    body: "End for an S–D rank, a shield timeline marking every breach, and a task-completion check.",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="relative border-y border-white/5 bg-void-800/40">
      <div className="mx-auto max-w-6xl px-5 py-16 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <span className="label-mono">The loop</span>
          <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
            From task to focus battle in seconds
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
