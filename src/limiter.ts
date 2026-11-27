export class WindowLimiter {
  #stamps: number[] = [];

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
  ) {}

  tryAcquire(now: number): number {
    const cutoff = now - this.windowMs;
    while (this.#stamps.length > 0 && this.#stamps[0]! <= cutoff) this.#stamps.shift();
    if (this.#stamps.length >= this.max) {
      return Math.max(1, Math.ceil((this.#stamps[0]! + this.windowMs - now) / 1000));
    }
    this.#stamps.push(now);
    return 0;
  }
}
