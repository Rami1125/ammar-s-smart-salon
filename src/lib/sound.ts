const SOUND_KEY = "ammar_salon_sound_enabled_v1";

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (sharedCtx) return sharedCtx;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  try {
    sharedCtx = new Ctx();
    return sharedCtx;
  } catch {
    return null;
  }
}

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const val = window.localStorage.getItem(SOUND_KEY);
    return val !== "false";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_KEY, enabled ? "true" : "false");
  } catch {
    // Ignore storage quota issues
  }
}

export async function unlockAudio(): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;
  if (ctx.state === "suspended") {
    try {
      await ctx.resume();
    } catch {
      return false;
    }
  }
  return ctx.state === "running";
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  peakGain = 0.22,
  type: OscillatorType = "triangle",
) {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

/**
 * Warm customer chime for booking confirmation, rescheduling, and audio verification.
 */
export async function playBookingChime(force = false): Promise<boolean> {
  if (!force && !isSoundEnabled()) return false;
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate([100, 50, 120]);
    } catch {
      // Ignore vibration rejection on desktop
    }
  }
  const ok = await unlockAudio();
  const ctx = getAudioContext();
  if (!ok || !ctx) return false;

  // Crisp C5 -> E5 -> G5 -> C6 chord arpeggio
  playTone(ctx, 523.25, 0.0, 0.22, 0.18, "triangle");
  playTone(ctx, 659.25, 0.11, 0.24, 0.18, "triangle");
  playTone(ctx, 783.99, 0.22, 0.28, 0.2, "triangle");
  playTone(ctx, 1046.5, 0.34, 0.42, 0.22, "sine");
  return true;
}

/**
 * Mobile & Desktop barber ringtone when a new appointment or reschedule arrives.
 */
export async function playRingtoneAlert(force = false): Promise<boolean> {
  if (!force && !isSoundEnabled()) return false;
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate([260, 120, 260, 120, 420]);
    } catch {
      // Ignore vibration errors
    }
  }
  const ok = await unlockAudio();
  const ctx = getAudioContext();
  if (!ok || !ctx) return false;

  // Dual-tone telephone/salon bell pattern (2 rings)
  const bursts = [0.0, 0.18, 0.52, 0.7];
  for (const offset of bursts) {
    playTone(ctx, 880, offset, 0.16, 0.24, "sine");
    playTone(ctx, 1174.66, offset, 0.16, 0.18, "triangle");
  }
  playTone(ctx, 1318.51, 0.92, 0.38, 0.22, "triangle");
  return true;
}
