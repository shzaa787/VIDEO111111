/**
 * Subtle synthesized sound design, designed to sit well beneath a voice-over:
 * soft line-trace textures, quiet clicks on reveals, one restrained low impact
 * when the eleven contenders appear, and a gentle tonal accent on the final question.
 * Everything is generated with the Web Audio API — no audio files involved.
 */

type Cue = { t: number; run: (s: Sound, at: number) => void };

export class Sound {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private noise!: AudioBuffer;
  enabled = false;

  /** Must be called from a user gesture the first time. */
  enable() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -24;
      comp.ratio.value = 4;
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 2;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    this.enabled = true;
  }

  disable() {
    this.enabled = false;
  }

  /** Route the active sound design to a MediaRecorder while exporting. */
  createCaptureStream(): { stream: MediaStream; release: () => void } | null {
    if (!this.ctx || !this.enabled) return null;
    const destination = this.ctx.createMediaStreamDestination();
    this.master.connect(destination);
    return {
      stream: destination.stream,
      release: () => {
        this.master.disconnect(destination);
        destination.stream.getTracks().forEach((track) => track.stop());
      },
    };
  }

  private get now() {
    return this.ctx!.currentTime;
  }

  /** soft filtered-noise sweep: the "line being drawn" texture */
  trace(at: number, dur: number, f0: number, f1: number, gain = 0.05) {
    const c = this.ctx!;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 3;
    bp.frequency.setValueAtTime(f0, at);
    bp.frequency.exponentialRampToValueAtTime(f1, at + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + dur * 0.3);
    g.gain.linearRampToValueAtTime(0, at + dur);
    src.connect(bp).connect(g).connect(this.master);
    src.start(at, Math.random());
    src.stop(at + dur + 0.05);
  }

  /** quiet click for an important reveal */
  click(at: number, f = 2200, gain = 0.05) {
    const c = this.ctx!;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f;
    bp.Q.value = 5;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.035);
    src.connect(bp).connect(g).connect(this.master);
    src.start(at, Math.random());
    src.stop(at + 0.05);

    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = f / 2.2;
    const og = c.createGain();
    og.gain.setValueAtTime(gain * 0.5, at);
    og.gain.exponentialRampToValueAtTime(0.0001, at + 0.06);
    o.connect(og).connect(this.master);
    o.start(at);
    o.stop(at + 0.08);
  }

  /** paper-ish soft tick */
  tick(at: number, gain = 0.03) {
    this.click(at, 1100, gain);
  }

  /** restrained low impact */
  thump(at: number, gain = 0.2) {
    const c = this.ctx!;
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(70, at);
    o.frequency.exponentialRampToValueAtTime(38, at + 0.6);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.8);
    o.connect(g).connect(this.master);
    o.start(at);
    o.stop(at + 0.9);
    this.trace(at, 0.5, 600, 120, 0.025);
  }

  /** gentle tonal accent */
  tone(at: number, f: number, dur: number, gain = 0.05) {
    const c = this.ctx!;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1800;
    const g = c.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + Math.min(0.12, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    lp.connect(g).connect(this.master);
    [1, 2, 3].forEach((h, i) => {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.value = f * h;
      const hg = c.createGain();
      hg.gain.value = [1, 0.28, 0.08][i];
      o.connect(hg).connect(lp);
      o.start(at);
      o.stop(at + dur + 0.05);
    });
  }

  /** Fire every cue that was crossed between `prev` and `t` during normal playback. */
  update(prev: number, t: number) {
    if (!this.enabled || !this.ctx) return;
    if (t <= prev || t - prev > 0.3) return;
    for (const c of CUES) {
      if (c.t > prev && c.t <= t) c.run(this, this.now + 0.005);
    }
  }
}

const q = (s: Sound, at: number, offs: number[], _f = 0, g = 0.025) => offs.forEach((o) => s.tick(at + o, g));

export const CUES: Cue[] = [
  // 1 — records
  { t: 0.03, run: (s, a) => { s.click(a, 3000, 0.045); s.tone(a, 1318, 0.5, 0.012); } },
  { t: 0.1, run: (s, a) => s.trace(a, 0.34, 500, 2400, 0.04) },
  { t: 0.45, run: (s, a) => s.trace(a, 0.45, 900, 300, 0.035) },
  { t: 0.7, run: (s, a) => q(s, a, [0, 0.12], 0, 0.03) },
  { t: 0.95, run: (s, a) => s.trace(a, 0.6, 1600, 2800, 0.02) },
  { t: 1.15, run: (s, a) => s.trace(a, 0.5, 1200, 3200, 0.035) },
  { t: 1.62, run: (s, a) => s.click(a, 2600, 0.06) },
  // 2 — discovery
  { t: 2.25, run: (s, a) => s.trace(a, 0.5, 3000, 700, 0.035) },
  { t: 2.55, run: (s, a) => s.trace(a, 0.45, 1500, 2300, 0.03) },
  { t: 2.98, run: (s, a) => { s.click(a, 1500, 0.06); q(s, a, [0.05, 0.1, 0.15], 1100, 0.02); } },
  { t: 3.2, run: (s, a) => q(s, a, [0, 0.07, 0.14, 0.21, 0.28], 1400, 0.018) },
  { t: 3.5, run: (s, a) => s.trace(a, 0.5, 700, 1500, 0.03) },
  { t: 3.95, run: (s, a) => { s.tone(a, 196, 1.1, 0.06); s.thump(a, 0.08); s.click(a, 2000, 0.05); } },
  { t: 4.65, run: (s, a) => s.trace(a, 0.65, 2600, 400, 0.04) },
  // 3 — historical records
  { t: 5.0, run: (s, a) => s.click(a, 1800, 0.045) },
  { t: 5.55, run: (s, a) => q(s, a, [0, 0.2], 1100, 0.03) },
  { t: 6.0, run: (s, a) => s.trace(a, 0.4, 1200, 2600, 0.03) },
  { t: 6.4, run: (s, a) => { s.click(a, 3200, 0.05); s.tone(a, 880, 0.5, 0.012); } },
  { t: 6.3, run: (s, a) => s.trace(a, 0.55, 500, 800, 0.025) },
  { t: 6.8, run: (s, a) => s.trace(a, 0.4, 1800, 3000, 0.02) },
  // 4 — magazine
  { t: 7.55, run: (s, a) => s.trace(a, 0.45, 1500, 500, 0.03) },
  { t: 8.1, run: (s, a) => s.trace(a, 0.4, 700, 1300, 0.03) },
  { t: 8.55, run: (s, a) => q(s, a, [0, 0.15], 1100, 0.03) },
  { t: 8.8, run: (s, a) => s.trace(a, 0.5, 1800, 2600, 0.02) },
  { t: 9.2, run: (s, a) => s.click(a, 2800, 0.055) },
  { t: 9.4, run: (s, a) => s.trace(a, 0.4, 1400, 3000, 0.025) },
  // 5 — website
  { t: 10.05, run: (s, a) => s.trace(a, 0.55, 600, 1800, 0.035) },
  { t: 10.7, run: (s, a) => q(s, a, [0, 0.25, 0.4], 1100, 0.025) },
  { t: 11.05, run: (s, a) => s.trace(a, 0.7, 1500, 2600, 0.02) },
  { t: 11.7, run: (s, a) => s.click(a, 2600, 0.05) },
  { t: 11.95, run: (s, a) => s.trace(a, 0.35, 900, 1800, 0.025) },
  { t: 12.28, run: (s, a) => { s.click(a, 1700, 0.06); s.tone(a, 392, 1.0, 0.04); } },
  { t: 12.92, run: (s, a) => s.trace(a, 0.45, 600, 1400, 0.03) },
  { t: 13.14, run: (s, a) => q(s, a, [0, 0.09], 1800, 0.03) },
  // 6 — eleven contenders
  { t: 13.5, run: (s, a) => s.trace(a, 0.45, 2400, 500, 0.035) },
  { t: 13.95, run: (s, a) => s.thump(a, 0.2) },
  { t: 14.25, run: (s, a) => s.trace(a, 0.55, 1000, 2400, 0.03) },
  { t: 14.75, run: (s, a) => s.trace(a, 0.7, 500, 1400, 0.035) },
  // 7 — the question
  { t: 15.75, run: (s, a) => s.trace(a, 0.5, 1500, 300, 0.025) },
  { t: 16.1, run: (s, a) => s.click(a, 2400, 0.05) },
  { t: 16.35, run: (s, a) => s.tone(a, 330, 0.7, 0.025) },
  { t: 16.55, run: (s, a) => s.tone(a, 392, 0.7, 0.022) },
  { t: 16.75, run: (s, a) => s.tone(a, 494, 0.7, 0.02) },
  { t: 16.9, run: (s, a) => s.trace(a, 0.5, 900, 2600, 0.03) },
  { t: 17.4, run: (s, a) => s.click(a, 3000, 0.05) },
  { t: 17.7, run: (s, a) => { s.tone(a, 220, 2.2, 0.06); s.tone(a, 330, 2.2, 0.035); s.tone(a, 440, 2.0, 0.022); } },
];
