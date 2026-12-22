import { DurableObject } from 'cloudflare:workers';

/**
 * One analysis costs about 50 neurons (an estimate) and the free plan gives
 * 10,000 a day, so this stops with room to spare. Like Cloudflare's own
 * allowance, the count starts again at 00:00 UTC.
 */
export const DAILY_LIMIT = 150;

const today = () => new Date().toISOString().slice(0, 10);

/** Counts the analyses of the whole site. Holds a date and a number, nothing about visitors. */
export class DailyQuota extends DurableObject {
  async #used() {
    const saved = await this.ctx.storage.get('usage');
    return saved?.day === today() ? saved.used : 0;
  }

  async hasRoom() {
    return (await this.#used()) < DAILY_LIMIT;
  }

  /** Takes one analysis from today's allowance; false when none is left. */
  async take() {
    const used = await this.#used();
    if (used >= DAILY_LIMIT) return false;
    await this.ctx.storage.put('usage', { day: today(), used: used + 1 });
    return true;
  }
}
