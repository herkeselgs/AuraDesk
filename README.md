# AuraDesk

**Turn your real desk into a live, gamified focus experience.**

AuraDesk is a camera-based web app that overlays a cyberpunk HUD onto your webcam
feed and reads your focus in real time. Stay locked in to charge an evolving AI
companion; glance at your phone and a "distraction attack" strikes your shield.
Every run ends with a game-style, ranked recap.

All computer vision runs **on-device** in your browser — your camera feed never
leaves your machine.

![AuraDesk](docs/preview.png)

---

## Highlights

- **Real webcam computer vision** via [MediaPipe Tasks Vision](https://ai.google.dev/edge/mediapipe):
  face-mesh gaze/attention, pose-based posture, and object detection (phone,
  bottle/cup).
- **Live cyberpunk HUD** — an imperative canvas overlay (face-lock reticle,
  object callouts) glued to the feed at full frame rate, plus glassmorphic
  holographic panels.
- **A game loop with feel** — focus score, XP/levels, streaks, a shield that
  soaks distraction hits, hydration and posture systems, and an event feed.
- **An evolving AI companion** — an energy-core creature whose mood, color,
  motion and particles read directly off live state, and which evolves through
  four stages as you level up.
- **Ranked results + history** — an S–D grade, focus-over-time timeline chart,
  achievements, and locally-persisted session history.
- **Robust by design** — smoothing (EMA), confidence thresholds, and hysteresis
  on every state transition so the HUD never flickers; graceful camera-error
  states; and a full **Simulation Mode** that runs the entire experience with no
  webcam.

## Tech stack

| Concern | Choice |
|---|---|
| Framework | Next.js 15 (App Router) + React 18 + TypeScript |
| Styling | Tailwind CSS (custom cyberpunk theme) |
| Computer vision | `@mediapipe/tasks-vision` (Face / Pose / Object), self-hosted WASM + models |
| State | Zustand |
| Animation | Framer Motion + imperative Canvas 2D |
| Persistence | `localStorage` |

## Architecture

The codebase deliberately separates concerns so the game logic is a pure
function of "signals in, state out":

```
src/
  lib/
    camera/      # webcam acquisition + typed error mapping
    vision/      # 3 MediaPipe detectors, smoothing, signal fusion, simulated source
    game/        # engine (reducer), scoring, companion FSM — pure & framework-free
    storage/     # localStorage session history
    utils/
  state/         # Zustand store (thin UI-facing container)
  hooks/
    useFocusSession.ts   # the single rAF loop: camera -> vision -> engine -> store
  components/
    landing/     # cinematic homepage (with a live HUD preview)
    hud/         # camera stage, overlay renderer, HUD panels, companion, phases
    results/     # ranked recap + timeline chart
    history/     # session archive
    ui/          # primitives (gauge, meter, panel, buttons)
  app/           # routes: / (landing), /focus, /history
```

**Performance strategy:** one `requestAnimationFrame` loop runs vision + game +
canvas drawing at display rate, while React-facing state is committed to the
store at ~15 Hz — so 60fps CV work never triggers 60fps React re-renders.

**Detector staggering:** the face model runs every frame (it drives the core
focus signal); pose (~2 Hz) and object detection (~1.3 Hz) are throttled so three
models never contend for a single frame budget.

## Getting started

```bash
npm install        # also copies the MediaPipe WASM runtime into /public
npm run dev        # http://localhost:3000
```

Open the app, click **Start Focus Run**, and allow camera access. No webcam?
Click **Demo** for full Simulation Mode.

> Camera APIs require a secure context — use `localhost` in dev or serve over
> HTTPS in production.

### Build

```bash
npm run build && npm run start
```

## Vision models

Model files (`face_landmarker.task`, `pose_landmarker_lite.task`,
`efficientdet_lite0.tflite`) are self-hosted under `public/models/`, and the WASM
runtime is copied from `node_modules` into `public/mediapipe/wasm` on
`postinstall`. Set `NEXT_PUBLIC_MEDIAPIPE_CDN` to stream them from a CDN instead.

## Tuning the game

All game-feel constants live in `src/lib/game/scoring.ts` (`TUNING`) — XP rates,
focus responsiveness, shield/hydration/posture behaviour, streak milestones, and
rank thresholds. Vision thresholds live in `src/lib/vision/config.ts`.

## Roadmap ideas

- Break reminders and Pomodoro-style structured runs
- Sound design / audio feedback
- Companion customization and cosmetics
- Optional cloud sync and shareable recap cards
- WebGL shader post-processing on the feed

---

Built as a portfolio project to show off real-time browser CV, game-feel
engineering, and cohesive product design.
