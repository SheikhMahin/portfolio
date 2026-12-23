/**
 * ChromaticAudioEngine — Opt-in native Web Audio API generative ambient pad
 * and subtle interaction chime synthesizer inspired by warm analog studio intros.
 *
 * Strictly muted by default: AudioContext is never instantiated until the user
 * explicitly enables audio. Zero external audio file dependencies.
 */

const ARP_NOTES_HZ = [
  293.66, // D4
  369.99, // F#4
  440.0,  // A4
  493.88, // B4
  554.37, // C#5
  659.25, // E5
  739.99, // F#5
];

const PAD_VOICING_HZ: Array<{ freq: number; type: OscillatorType; detune: number; gain: number }> = [
  { freq: 146.83, type: "sine", detune: -4, gain: 0.14 },     // D3
  { freq: 220.0, type: "triangle", detune: 5, gain: 0.055 },  // A3
  { freq: 329.63, type: "sine", detune: -7, gain: 0.045 },    // E4 (9th)
  { freq: 369.99, type: "sine", detune: 6, gain: 0.036 },     // F#4 (3rd)
];

export class ChromaticAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private oneShotFilter: BiquadFilterNode | null = null;
  private oneShotGain: GainNode | null = null;
  private delaySend: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
  private padOscillators: OscillatorNode[] = [];
  private lfoOsc: OscillatorNode | null = null;
  private arpTimer: number | null = null;
  private suspendTimer: number | null = null;
  private arpStep = 0;
  private lastChimeTime = 0;
  private enabled = false;
  private scrollDepth = 0;
  private smoothedAmp = 0;

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureGraph(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (this.ctx) return this.ctx;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0, ctx.currentTime);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-18, ctx.currentTime);
    compressor.knee.setValueAtTime(24, ctx.currentTime);
    compressor.ratio.setValueAtTime(3, ctx.currentTime);

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.82;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(620, ctx.currentTime);
    filter.Q.setValueAtTime(1.15, ctx.currentTime);

    // Separate one-shot path so UI tones/chords play without waking the ambient drone
    const oneShotFilter = ctx.createBiquadFilter();
    oneShotFilter.type = "lowpass";
    oneShotFilter.frequency.setValueAtTime(2200, ctx.currentTime);
    oneShotFilter.Q.setValueAtTime(0.8, ctx.currentTime);
    const oneShotGain = ctx.createGain();
    oneShotGain.gain.setValueAtTime(1.0, ctx.currentTime);
    oneShotFilter.connect(oneShotGain);
    oneShotGain.connect(compressor);

    // Subtle analog tape delay loop
    const delay = ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(0.38, ctx.currentTime);
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.setValueAtTime(0.28, ctx.currentTime);
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = "lowpass";
    delayFilter.frequency.setValueAtTime(1400, ctx.currentTime);
    const delaySend = ctx.createGain();
    delaySend.gain.setValueAtTime(0.26, ctx.currentTime);

    // Pad bus -> filter -> master
    // Delay path: filter -> delaySend -> delay -> delayFilter -> delayFeedback -> delay & master
    filter.connect(masterGain);
    filter.connect(delaySend);
    delaySend.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delay);
    delayFilter.connect(masterGain);

    masterGain.connect(compressor);
    compressor.connect(analyser);
    analyser.connect(ctx.destination);

    // Gentle LFO breathing across the lowpass cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(0.11, ctx.currentTime);
    lfoGain.gain.setValueAtTime(135, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    // Warm detuned ambient drone oscillators
    const oscillators: OscillatorNode[] = [];
    for (const voice of PAD_VOICING_HZ) {
      const osc = ctx.createOscillator();
      const vGain = ctx.createGain();
      osc.type = voice.type;
      osc.frequency.setValueAtTime(voice.freq, ctx.currentTime);
      osc.detune.setValueAtTime(voice.detune, ctx.currentTime);
      vGain.gain.setValueAtTime(voice.gain, ctx.currentTime);
      osc.connect(vGain);
      vGain.connect(filter);
      osc.start();
      oscillators.push(osc);
    }

    this.ctx = ctx;
    this.masterGain = masterGain;
    this.filter = filter;
    this.oneShotFilter = oneShotFilter;
    this.oneShotGain = oneShotGain;
    this.delaySend = delaySend;
    this.analyser = analyser;
    this.freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    this.padOscillators = oscillators;
    this.lfoOsc = lfo;

    return ctx;
  }

  private clearSuspendTimer(): void {
    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }
  }

  private scheduleIdleSuspend(delayMs: number): void {
    this.clearSuspendTimer();
    const ctxRef = this.ctx;
    if (!ctxRef) return;
    this.suspendTimer = window.setTimeout(() => {
      this.suspendTimer = null;
      if (!this.enabled && ctxRef.state === "running") {
        ctxRef.suspend().catch(() => {});
      }
    }, delayMs);
  }

  public async setEnabled(next: boolean): Promise<boolean> {
    if (next) {
      this.clearSuspendTimer();
      const ctx = this.ensureGraph();
      if (!ctx || !this.masterGain) return false;
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(
        Math.max(this.masterGain.gain.value, 0.0001),
        now
      );
      this.masterGain.gain.linearRampToValueAtTime(0.28, now + 0.9);
      this.enabled = true;
      this.applyScrollDepth();
      this.startArpeggiator();
      return true;
    }

    this.enabled = false;
    this.stopArpeggiator();
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0, now + 0.35);
      this.scheduleIdleSuspend(420);
    }
    this.smoothedAmp = 0;
    return false;
  }

  public async toggle(): Promise<boolean> {
    return this.setEnabled(!this.enabled);
  }

  public setScrollDepth(ratio: number): void {
    this.scrollDepth = Math.max(0, Math.min(1, ratio));
    if (this.enabled) {
      this.applyScrollDepth();
    }
  }

  private applyScrollDepth(): void {
    if (!this.ctx || !this.filter || !this.delaySend) return;
    const now = this.ctx.currentTime;
    const targetCutoff = 620 + this.scrollDepth * 1030;
    const targetDelay = 0.24 + this.scrollDepth * 0.14;
    this.filter.frequency.setTargetAtTime(targetCutoff, now, 0.25);
    this.delaySend.gain.setTargetAtTime(targetDelay, now, 0.25);
  }

  private startArpeggiator(): void {
    this.stopArpeggiator();
    this.triggerArpNote();
    this.arpTimer = window.setInterval(() => {
      if (this.enabled) {
        this.triggerArpNote();
      }
    }, 2600);
  }

  private stopArpeggiator(): void {
    if (this.arpTimer !== null) {
      window.clearInterval(this.arpTimer);
      this.arpTimer = null;
    }
  }

  private triggerArpNote(): void {
    if (!this.ctx || !this.filter || !this.enabled) return;
    const now = this.ctx.currentTime;
    const idx = (this.arpStep * 3 + Math.floor(this.arpStep / 2)) % ARP_NOTES_HZ.length;
    this.arpStep += 1;
    const freq = ARP_NOTES_HZ[idx];

    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    osc.detune.setValueAtTime((idx % 2 === 0 ? 1 : -1) * 3, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.075, now + 0.22);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);

    osc.connect(env);
    env.connect(this.filter);
    osc.start(now);
    osc.stop(now + 2.9);
  }

  public playProjectChime(freqs: [number, number, number]): void {
    if (!this.ctx || !this.filter || !this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastChimeTime < 140) return;
    this.lastChimeTime = nowMs;

    const now = this.ctx.currentTime;
    freqs.forEach((freq, i) => {
      if (!this.ctx || !this.filter) return;
      const start = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = i === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, start);

      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.048 / (i + 1), start + 0.035);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 1.35);

      osc.connect(env);
      env.connect(this.filter);
      osc.start(start);
      osc.stop(start + 1.4);
    });
  }

  public playPatchTone(channelIndex: number): void {
    if (!this.ctx || !this.filter || !this.enabled) return;
    const now = this.ctx.currentTime;
    const baseFreqs = [220, 293.66, 329.63, 392.0];
    const freq = baseFreqs[channelIndex % baseFreqs.length];

    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.008, now + 0.3);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.06, now + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    osc.connect(env);
    env.connect(this.filter);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  public playOneShotPatchTone(channelIndex: number): void {
    const ctx = this.ensureGraph();
    if (!ctx || !this.oneShotFilter || !this.masterGain) return;
    if (!this.enabled) {
      this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.masterGain.gain.setValueAtTime(0, ctx.currentTime);
    }
    const trigger = () => {
      if (!this.ctx || !this.oneShotFilter) return;
      const now = this.ctx.currentTime;
      const baseFreqs = [220, 293.66, 329.63, 392.0];
      const freq = baseFreqs[channelIndex % baseFreqs.length];

      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.008, now + 0.3);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.065, now + 0.018);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

      osc.connect(env);
      env.connect(this.oneShotFilter);
      osc.start(now);
      osc.stop(now + 0.5);

      if (!this.enabled) this.scheduleIdleSuspend(650);
    };

    this.clearSuspendTimer();
    if (ctx.state === "suspended") {
      void ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  }

  public playStudioChord(chord: number[]): void {
    if (!this.ctx || !this.filter || !this.enabled) return;
    const now = this.ctx.currentTime;
    chord.forEach((freq, i) => {
      if (!this.ctx || !this.filter) return;
      const start = now + i * 0.08;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = i % 2 === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, start);

      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.042, start + 0.16);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 2.4);

      osc.connect(env);
      env.connect(this.filter);
      osc.start(start);
      osc.stop(start + 2.5);
    });
  }

  public playOneShotStudioChord(chord: number[]): void {
    const ctx = this.ensureGraph();
    if (!ctx || !this.oneShotFilter || !this.masterGain) return;
    if (!this.enabled) {
      this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.masterGain.gain.setValueAtTime(0, ctx.currentTime);
    }
    const trigger = () => {
      if (!this.ctx || !this.oneShotFilter) return;
      const now = this.ctx.currentTime;
      chord.forEach((freq, i) => {
        if (!this.ctx || !this.oneShotFilter) return;
        const start = now + i * 0.08;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = i % 2 === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, start);

        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(0.052, start + 0.14);
        env.gain.exponentialRampToValueAtTime(0.0001, start + 2.4);

        osc.connect(env);
        env.connect(this.oneShotFilter);
        osc.start(start);
        osc.stop(start + 2.5);
      });

      if (!this.enabled) {
        const tailMs = Math.ceil((chord.length * 0.08 + 2.65) * 1000);
        this.scheduleIdleSuspend(tailMs);
      }
    };

    this.clearSuspendTimer();
    if (ctx.state === "suspended") {
      void ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  }

  public getAmplitude(): number {
    if (!this.enabled || !this.analyser || !this.freqData) {
      this.smoothedAmp *= 0.85;
      return this.smoothedAmp;
    }
    this.analyser.getByteFrequencyData(this.freqData);
    let sum = 0;
    const bins = Math.min(28, this.freqData.length);
    for (let i = 0; i < bins; i += 1) {
      sum += this.freqData[i];
    }
    const raw = Math.min(1, sum / (bins * 160));
    this.smoothedAmp += (raw - this.smoothedAmp) * 0.2;
    return this.smoothedAmp;
  }

  public getFrequencyBars(count: number): number[] {
    if (!this.enabled || !this.analyser || !this.freqData) {
      return Array.from({ length: count }, () => 0.16);
    }
    this.analyser.getByteFrequencyData(this.freqData);
    const step = Math.max(1, Math.floor(24 / count));
    const bars: number[] = [];
    for (let i = 0; i < count; i += 1) {
      const value = this.freqData[i * step] ?? 0;
      bars.push(Math.max(0.18, Math.min(1, value / 175)));
    }
    return bars;
  }

  public dispose(): void {
    this.enabled = false;
    this.stopArpeggiator();
    this.clearSuspendTimer();
    for (const osc of this.padOscillators) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already-stopped oscillator
      }
    }
    this.padOscillators = [];
    if (this.lfoOsc) {
      try {
        this.lfoOsc.stop();
        this.lfoOsc.disconnect();
      } catch {
        // Ignore already-stopped LFO
      }
      this.lfoOsc = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
