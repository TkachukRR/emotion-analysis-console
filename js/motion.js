// How long the previous scores stay visible under the new ones.

export const FADE = 4000; // ms until the previous score is gone
const HOLD = 0.3; // share of that time it stays before it starts to fade

/** Below this change, in percent, there is nothing worth showing. */
export const VISIBLE_CHANGE = 4;

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 1 while the previous score holds, then down to 0. */
export const previousOpacity = (elapsed) =>
  Math.min(1, Math.max(0, (1 - elapsed / FADE) / (1 - HOLD)));

export const fadeKeyframes = [{ opacity: 1 }, { opacity: 1, offset: HOLD }, { opacity: 0 }];
