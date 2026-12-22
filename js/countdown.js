// The time left of a live session. It counts by the clock, because browsers
// slow the timers of a background tab down.

const LAST_MINUTE = 60;

const format = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/**
 * @param {number} minutes
 * @param {{ onTick: (time: string, lastMinute: boolean) => void, onEnd: () => void }} handlers
 * @returns {() => void} stops the countdown
 */
export function countDown(minutes, { onTick, onEnd }) {
  const end = Date.now() + minutes * 60_000;
  const tick = () => {
    const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    onTick(format(seconds), seconds <= LAST_MINUTE);
    if (seconds > 0) return;
    clearInterval(timer);
    onEnd();
  };
  const timer = setInterval(tick, 500);
  tick();
  return () => clearInterval(timer);
}
