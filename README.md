# AuraDesk

**Make distraction a monster you can beat.**

AuraDesk is a camera-based **Focus Battle**. You commit to one task for a set
time, and your real attention is the only thing keeping your shield alive. The
moment you pick up your phone, a monster erupts over your camera feed and drains
your shield — and it won't leave until you put the phone down. Stay present to
build a combo toward a higher rank.

All computer vision runs **on-device** in your browser. Your camera feed never
leaves your machine.

![AuraDesk](docs/preview.png)

---

## Why would I use this instead of just working?

Because "don't touch your phone" is easy to say and hard to do. AuraDesk makes
distraction **visible, costly, and satisfying to defeat**:

- **A commitment.** You name the task before you start. The run — and the recap —
  hold you to it.
- **Loss aversion, not just points.** You're defending a shield and a combo you
  don't want to lose, which is a far stronger pull than passively earning XP.
- **An unmissable consequence.** A phone spawns a full-screen monster and a
  draining shield. It feels like *"damn, I got caught,"* not *"a chip changed."*
- **A clear reward loop.** Commit → charge → build combo → repel breaches →
  finish → rank + recap tied to your task.

## The game loop

```
Commit to a task  →  Battle starts (shield charges)  →  Build a combo by
staying present  →  Phone = BREACH: a monster drains your shield until you
put it down  →  Recover  →  Protect your streak  →  End  →  Rank + recap
```

### Mechanics

| System | Behaviour |
|---|---|
| **Shield (0–100)** | The thing you defend. Regens while focused, drains during a breach/AFK. Hits 0 → run **corrupted** (playable, rank-capped). |
| **Combo** | Consecutive focused seconds → a multiplier (×1.5 / ×2 / ×3). Breaks on a breach or AFK. Don't break the chain. |
| **Breach** | Phone detected → a monster attacks and the shield drains *continuously* until the phone is gone. |
| **AFK danger** | Leave the desk → the shield drains and the companion goes dormant. |
| **Recovery** | After a breach/AFK clears, the shield restabilizes for a few seconds. |
| **Intensity** | `Chill / Normal / Hardcore` scales drain, whether AFK breaks your combo, whether a hidden tab voids the run, and rank strictness. |
| **Rank** | S–D from shield retained, focus ratio, combo peak, and breaches — gated by intensity. |

## Highlights

- **Real webcam CV** via [MediaPipe Tasks Vision](https://ai.google.dev/edge/mediapipe):
  face-mesh gaze/attention, pose posture, and object detection (phone, bottle/cup).
- **The breach**: a central monster + camera-feed distortion + draining shield —
  the headline moment, designed to look great in a 20-second clip.
- **Battle HUD**: a shield boss-bar, a combo meter, an evolving companion that
  panics during a breach, an event feed, and a battle-start cinematic.
- **Honest tracking** (see limitations below) + a **Compact "Focus Guard"** mode.
- **Ranked recap** with a shield-over-time timeline marking each breach, plus a
  task-completion check, and locally-persisted history.
- **Full Simulation Mode** (click *Demo*) that scripts the entire battle —
  charge, combo, phone monster, recovery, hydration, AFK — with no webcam.

## Browser limitations (the honest version)

Camera-based focus tracking in a browser has real constraints, and AuraDesk is
designed around them rather than pretending they don't exist:

- **Hidden tabs can't be tracked.** When a tab is hidden, browsers throttle or
  pause `requestAnimationFrame` and stop delivering camera frames for
  processing. So AuraDesk listens for `visibilitychange`: hiding the tab
  **auto-pauses the run and marks it "unverified."** On Hardcore, unverified runs
  are rank-capped. We never fake background focus.
- **Floating over other apps** — AuraDesk ships a **Compact "Focus Guard"** mode
  (a small always-visible HUD; shrink the window onto a second monitor). Where
  supported, this can be extended to **Document Picture-in-Picture** for an
  always-on-top mini-window. True always-on-top over *any* app, plus real
  background operation, is only possible in a desktop app.
- **Everything is on-device.** No uploads, no account — which also means no cloud
  sync (yet).

### The future path: a desktop companion

The natural next step is an **Electron / Tauri** desktop build. That unlocks what
the browser can't: a genuinely always-on-top floating widget, background camera
processing that survives minimizing, OS-level "you picked up your phone"
notifications, and global session tracking across apps. The game engine, vision
layer, and UI here are all framework-agnostic and would port directly.

## Tech stack

| Concern | Choice |
|---|---|
| Framework | Next.js 15 (App Router) + React 18 + TypeScript |
| Styling | Tailwind CSS (custom cyberpunk theme) |
| Computer vision | `@mediapipe/tasks-vision`, self-hosted WASM + models |
| State | Zustand |
| Animation | Framer Motion + imperative Canvas 2D |
| Persistence | `localStorage` |

## Architecture

The game logic is a pure function of "signals in, battle state out," so it's easy
to test and reuse:

```
src/
  lib/
    camera/      # webcam acquisition + typed error mapping
    vision/      # 3 MediaPipe detectors, smoothing, fusion, simulated source
    game/        # engine (battle state machine), scoring, companion FSM — pure
    storage/     # localStorage session history
  state/         # Zustand store (thin UI container)
  hooks/
    useFocusSession.ts   # one rAF loop: camera -> vision -> battle -> store,
                         # plus visibility handling
  components/
    landing/  hud/  results/  history/  ui/
  app/           # / (landing), /focus, /history
```

**Battle state machine** (`lib/game/gameEngine.ts`):
`charging → focused / drifting / breach / afk / recovering / corrupted` — one
state drives every mechanic and every visual.

**Performance:** one `requestAnimationFrame` loop runs vision + battle + canvas
drawing; React state is committed at ~15 Hz so 60fps CV never triggers 60fps
re-renders. The three detectors are staggered (face hot; at most one of pose /
object per frame) so they never share a frame budget. The session clock is
wall-clock based, so it stays accurate even on a slow device.

## Getting started

```bash
npm install        # also copies the MediaPipe WASM runtime into /public
npm run dev        # http://localhost:3000
```

Open the app → **Start Focus Battle** → name your task → allow the camera. No
webcam? Click **Demo** for the full Simulation Mode.

> Camera APIs need a secure context — use `localhost` in dev or HTTPS in prod.

## How to demo it in 20 seconds

1. Click **Demo** on the focus page (no camera needed).
2. Watch the shield charge and the combo climb.
3. ~19s in, the scripted **phone breach** hits — the monster, the shield drain,
   the companion panic. This is the money shot.
4. Hit **End** for the ranked recap with the breach marked on the timeline.

## Tuning

Game feel lives in `src/lib/game/scoring.ts` (`TUNING`, `INTENSITY`, combo tiers,
rank thresholds). Vision thresholds live in `src/lib/vision/config.ts`.

---

Built as a portfolio project to show real-time browser CV, game-feel
engineering, and honest product design around platform constraints.
