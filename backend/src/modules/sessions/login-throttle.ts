const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;

/** Slows password guessing: five failures from one address lock it out for fifteen minutes. */
export class LoginThrottle {
  private readonly failures = new Map<string, { count: number; first: number }>();

  private current(key: string, now: number) {
    const entry = this.failures.get(key);
    if (entry && now - entry.first > WINDOW_MS) {
      this.failures.delete(key);
      return undefined;
    }
    return entry;
  }

  isLocked(key: string, now = Date.now()): boolean {
    return (this.current(key, now)?.count ?? 0) >= MAX_FAILURES;
  }

  fail(key: string, now = Date.now()): void {
    const entry = this.current(key, now);
    if (entry) entry.count += 1;
    else this.failures.set(key, { count: 1, first: now });
  }

  clear(key: string): void {
    this.failures.delete(key);
  }
}
