/**
 * Webcam acquisition with explicit, typed error handling. The whole point here
 * is that every failure mode maps to a clear UI state instead of a cryptic
 * DOMException — camera UX is where most webcam demos fall apart.
 */
import type { CameraError, CameraErrorKind } from "@/state/store";

export interface CameraResult {
  stream: MediaStream;
}

const CONSTRAINTS: MediaStreamConstraints = {
  video: {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    facingMode: "user",
    frameRate: { ideal: 30 },
  },
  audio: false,
};

export function isCameraSupported(): boolean {
  return typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
}

export function isSecure(): boolean {
  if (typeof window === "undefined") return false;
  if (window.isSecureContext) return true;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1";
}

export async function requestCamera(): Promise<MediaStream> {
  if (!isSecure()) {
    throw makeError("insecure", "Camera requires a secure (https) connection.");
  }
  if (!isCameraSupported()) {
    throw makeError("unsupported", "This browser doesn't support camera access.");
  }
  try {
    return await navigator.mediaDevices.getUserMedia(CONSTRAINTS);
  } catch (err) {
    throw mapMediaError(err);
  }
}

export function stopStream(stream: MediaStream | null | undefined) {
  stream?.getTracks().forEach((track) => track.stop());
}

function mapMediaError(err: unknown): CameraError {
  const name = (err as { name?: string })?.name ?? "";
  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return makeError("denied", "Camera permission was blocked. Enable it and retry.");
    case "NotFoundError":
    case "DevicesNotFoundError":
    case "OverconstrainedError":
      return makeError("not-found", "No camera was found on this device.");
    case "NotReadableError":
    case "TrackStartError":
      return makeError("in-use", "Your camera is in use by another app.");
    default:
      return makeError("unknown", "Couldn't start the camera. Please retry.");
  }
}

function makeError(kind: CameraErrorKind, message: string): CameraError {
  return { kind, message };
}

export const CAMERA_ERROR_HELP: Record<CameraErrorKind, string> = {
  denied:
    "Click the camera icon in your browser's address bar, allow access for this site, then retry.",
  "not-found": "Connect a webcam and reload, or continue in Simulation Mode.",
  insecure: "Open the app over https (or localhost). Camera APIs are blocked otherwise.",
  "in-use": "Close other apps using the camera (Zoom, Meet, etc.), then retry.",
  unsupported: "Try a recent version of Chrome, Edge, or Firefox.",
  unknown: "Something went wrong starting the camera. Retry or use Simulation Mode.",
};
