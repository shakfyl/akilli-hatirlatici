/** Format a duration in milliseconds into a human-readable Turkish string. */
export function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0 && m > 0) return `${h} saat ${m} dakika`;
  if (h > 0) return `${h} saat`;
  if (m > 0) return `${m} dakika`;
  return `${s} saniye`;
}

/** Format a duration as HH:MM:SS for the timer display. */
export function formatTimerDisplay(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/**
 * Compute the net elapsed study time (in ms) for a running or paused timer.
 * Correct even when the app was in the background.
 */
export function computeElapsedMs(timer: {
  startedAt: string;
  pausedAt?: string;
  totalPausedMs: number;
}): number {
  const end = timer.pausedAt
    ? new Date(timer.pausedAt).getTime()
    : Date.now();
  return Math.max(0, end - new Date(timer.startedAt).getTime() - timer.totalPausedMs);
}
