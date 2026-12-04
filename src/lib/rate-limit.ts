/**
 * Fixed-window in-memory rate limiter.
 * Correct for the single-process deployment (PGlite runs in one process).
 * With several instances (DATABASE_URL + horizontal scaling) swap this for a
 * shared store; see docs/adr/0004-rate-limiting.md.
 */
export class RateLimiter {
  private readonly hits = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  /** Records one attempt; returns false when the key is over its budget. */
  consume(key: string): boolean {
    const time = this.now();
    const entry = this.hits.get(key);
    if (!entry || entry.resetAt <= time) {
      this.hits.set(key, { count: 1, resetAt: time + this.windowMs });
      this.prune(time);
      return true;
    }
    entry.count += 1;
    return entry.count <= this.max;
  }

  reset(key: string): void {
    this.hits.delete(key);
  }

  private prune(time: number): void {
    if (this.hits.size < 5_000) return;
    for (const [key, entry] of this.hits) if (entry.resetAt <= time) this.hits.delete(key);
  }
}
