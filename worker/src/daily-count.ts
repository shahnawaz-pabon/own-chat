import { DurableObject } from "cloudflare:workers";

/** Counts the messages of one day. One instance serves the whole world, so the limit is exact. */
export class DailyCount extends DurableObject {
  /** Counts a message. Returns false when the day's limit was already reached. */
  async take(limit: number): Promise<boolean> {
    const used = (await this.ctx.storage.get<number>("used")) ?? 0;
    if (used >= limit) return false;
    await this.ctx.storage.put("used", used + 1);
    // Each day has its own instance, so an old one can remove itself.
    await this.ctx.storage.setAlarm(Date.now() + 2 * 24 * 60 * 60 * 1000);
    return true;
  }

  override async alarm() {
    await this.ctx.storage.deleteAll();
  }
}
