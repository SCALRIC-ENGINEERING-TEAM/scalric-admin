/** Counts requests per key in a sliding window. Old keys are dropped so memory stays small. */
export class RequestLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  /** True when this request is within the limit. */
  hit(key: string, now = Date.now()): boolean {
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    recent.push(now);
    this.hits.set(key, recent);
    if (this.hits.size > 10_000) {
      for (const [k, times] of this.hits) {
        if (now - (times[times.length - 1] ?? 0) >= this.windowMs) this.hits.delete(k);
      }
    }
    return recent.length <= this.limit;
  }
}
