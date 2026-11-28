// llm/rateLimit.ts — per-IP token bucket (20 req/min) + global daily cap (spec §11)

interface Bucket {
  tokens: number;
  lastRefillMs: number;
}

const MAX_TOKENS_PER_MIN = 20;
const REFILL_WINDOW_MS = 60_000;

export class RateLimiter {
  private readonly buckets = new Map<string, Bucket>();
  private dailyDate = "";
  private dailyCount = 0;

  private getDailyCap(): number {
    const raw = Number(process.env.LLM_DAILY_CAP);
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 500;
  }

  check(ip: string, nowMs = Date.now()): boolean {
    // 1. Global daily cap (UTC day rollover)
    const today = new Date(nowMs).toISOString().slice(0, 10);
    if (today !== this.dailyDate) {
      this.dailyDate = today;
      this.dailyCount = 0;
    }
    if (this.dailyCount >= this.getDailyCap()) {
      return false;
    }

    // 2. Per-IP token bucket
    const bucket = this.buckets.get(ip) ?? {
      tokens: MAX_TOKENS_PER_MIN,
      lastRefillMs: nowMs,
    };

    const elapsed = Math.max(0, nowMs - bucket.lastRefillMs);
    const refill = (elapsed / REFILL_WINDOW_MS) * MAX_TOKENS_PER_MIN;
    bucket.tokens = Math.min(MAX_TOKENS_PER_MIN, bucket.tokens + refill);
    bucket.lastRefillMs = nowMs;

    if (bucket.tokens < 1) {
      this.buckets.set(ip, bucket);
      return false;
    }

    bucket.tokens -= 1;
    this.buckets.set(ip, bucket);
    this.dailyCount += 1;

    // Prevent unbounded IP map growth
    if (this.buckets.size > 2000) {
      const oldest = this.buckets.keys().next().value;
      if (oldest !== undefined) this.buckets.delete(oldest);
    }

    return true;
  }

  reset(): void {
    this.buckets.clear();
    this.dailyDate = "";
    this.dailyCount = 0;
  }
}

export const rateLimiter = new RateLimiter();

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip")?.trim() || "local";
}

