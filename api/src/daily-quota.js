import { DurableObject } from 'cloudflare:workers';
import { COST, DAILY_BUDGET } from './budget.js';

const today = () => new Date().toISOString().slice(0, 10);

/** Counts what the whole site has spent today. Holds a date and a number, nothing about visitors. */
export class DailyQuota extends DurableObject {
  async #used() {
    const saved = await this.ctx.storage.get('usage');
    return saved?.day === today() ? saved.used : 0;
  }

  async hasRoom() {
    return (await this.#used()) + COST.conversation <= DAILY_BUDGET;
  }

  /** Takes the cost from today's budget; false when not enough is left. */
  async take(cost) {
    const used = await this.#used();
    if (used + cost > DAILY_BUDGET) return false;
    await this.ctx.storage.put('usage', { day: today(), used: used + cost });
    return true;
  }
}
