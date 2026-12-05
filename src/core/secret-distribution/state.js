// Pure state machine for pass-the-phone secret distribution.
// Phases: 'pass' (hand the phone to player `index`) -> 'secret' (secret visible)
// -> next player's 'pass' ... -> 'done'. A short lock after every transition
// swallows accidental double taps (buttons sit at the same screen position).

export const DEFAULT_LOCK_MS = 450;

export function createDistributionState(count, { lockMs = DEFAULT_LOCK_MS, now = () => Date.now() } = {}) {
  if (!Number.isInteger(count) || count < 1) throw new RangeError('count must be a positive integer');
  let index = 0;
  let phase = 'pass';
  let lockedUntil = now() + lockMs;
  const lock = () => {
    lockedUntil = now() + lockMs;
  };
  const locked = () => now() < lockedUntil;

  return {
    count,
    lockMs,
    get index() {
      return index;
    },
    get phase() {
      return phase;
    },
    isLocked: locked,
    /** Player taps "see my information". */
    reveal() {
      if (phase !== 'pass' || locked()) return false;
      phase = 'secret';
      lock();
      return true;
    },
    /** Player taps "hide and continue". Secret is hidden before the next player. */
    hide() {
      if (phase !== 'secret' || locked()) return false;
      index += 1;
      phase = index >= count ? 'done' : 'pass';
      lock();
      return true;
    },
    /** Hide a visible secret without advancing (e.g. the app went to background). */
    conceal() {
      if (phase !== 'secret') return false;
      phase = 'pass';
      lock();
      return true;
    },
  };
}
