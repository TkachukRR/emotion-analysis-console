/**
 * Neurons (Cloudflare's unit of AI work) the site may spend a day. The free
 * plan gives 10,000; the rest is a margin, because the costs below are
 * rounded-up estimates. Like Cloudflare's allowance, it starts again at 00:00 UTC.
 */
export const DAILY_BUDGET = 8000;

export const COST = { conversation: 20, voice: 20, face: 15 };

export const costOf = ({ audio, image }) =>
  COST.conversation + (audio ? COST.voice : 0) + (image ? COST.face : 0);
