// Sample decoded media time against elapsed real seconds. A stalled clock,
// muted interval or live-edge seek cannot turn into listening credit.
export class ListeningClock {
  constructor(media, now, audible) {
    this.media = media;
    this.now = now;
    this.audible = audible;
    this.remainder = 0;
  }

  sample(media, now, audible) {
    const played = media - this.media;
    const elapsed = now - this.now;
    const continuous = this.audible && audible && played >= 0 && elapsed >= 0 && played <= elapsed + 0.25;
    // Media clocks may round to tenths of a second. Carry a bounded amount
    // of elapsed time between samples so rounding never compounds over a visit.
    const available = elapsed + this.remainder;
    const seconds = continuous ? Math.min(played, available) : 0;
    this.remainder = continuous ? Math.min(0.25, available - seconds) : 0;
    this.media = media;
    this.now = now;
    this.audible = audible;
    return seconds;
  }
}

export const emberProgress = seconds => -Math.expm1(-seconds / 360);
