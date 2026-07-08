// Copies the MediaPipe Tasks Vision WASM runtime out of node_modules and into
// /public/mediapipe/wasm so the app can self-host it instead of depending on a
// third-party CDN at runtime. Runs automatically on `postinstall`.
import { cp, mkdir, access } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const src = join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");
const dest = join(root, "public", "mediapipe", "wasm");

async function main() {
  try {
    await access(src);
  } catch {
    console.warn("[copy-mediapipe-wasm] source not found, skipping:", src);
    return;
  }
  await mkdir(dest, { recursive: true });
  await cp(src, dest, { recursive: true });
  console.log("[copy-mediapipe-wasm] copied WASM runtime ->", dest);
}

main().catch((err) => {
  console.warn("[copy-mediapipe-wasm] failed (non-fatal):", err?.message ?? err);
});
