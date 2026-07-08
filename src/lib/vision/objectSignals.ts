/**
 * Maps raw ObjectDetector detections onto the small set of object "kinds" the
 * game reasons about (phone / drink / work). Everything else is discarded so
 * the HUD only ever shows meaningful callouts.
 */
import type { BBox, DetectedObject } from "../game/types";
import { OBJECT_KIND_MAP, OBJECT_THRESHOLDS } from "./config";

interface RawCategory {
  categoryName?: string;
  score: number;
}
interface RawBox {
  originX: number;
  originY: number;
  width: number;
  height: number;
}
export interface RawDetection {
  categories: RawCategory[];
  boundingBox?: RawBox;
}

export function mapDetections(
  detections: RawDetection[] | undefined,
  videoWidth: number,
  videoHeight: number,
): DetectedObject[] {
  if (!detections?.length) return [];
  const out: DetectedObject[] = [];

  for (const det of detections) {
    const cat = det.categories?.[0];
    const name = cat?.categoryName;
    if (!name) continue;
    const mapping = OBJECT_KIND_MAP[name];
    if (!mapping) continue;

    const floor =
      mapping.kind === "phone"
        ? OBJECT_THRESHOLDS.phone
        : mapping.kind === "drink"
          ? OBJECT_THRESHOLDS.drink
          : OBJECT_THRESHOLDS.work;
    if ((cat?.score ?? 0) < floor) continue;

    out.push({
      category: name,
      label: mapping.label,
      kind: mapping.kind,
      score: cat.score,
      box: normalizeBox(det.boundingBox, videoWidth, videoHeight),
    });
  }

  // Highest-confidence first; cap so the overlay stays legible.
  return out.sort((a, b) => b.score - a.score).slice(0, 6);
}

function normalizeBox(box: RawBox | undefined, w: number, h: number): BBox {
  if (!box || !w || !h) return { x: 0, y: 0, width: 0, height: 0 };
  return {
    x: box.originX / w,
    y: box.originY / h,
    width: box.width / w,
    height: box.height / h,
  };
}
