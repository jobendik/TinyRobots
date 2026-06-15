/**
 * Procedural audio engine. Generates every sound on the fly with the Web Audio
 * API — no asset files. Construction is lazy and the context is resumed on the
 * first user gesture to satisfy autoplay policies.
 */
export class AudioEngine {
  private ac: AudioContext | null = null;
  private master: GainNode | null = null;
  private muted = false;

  private ensure(): void {
    if (this.ac) return;
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    this.ac = new Ctor();
    this.master = this.ac.createGain();
    this.master.gain.value = 0.32;
    this.master.connect(this.ac.destination);
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number): void {
    if (!this.ac || !this.master || this.muted) return;
    const o = this.ac.createOscillator();
    const g = this.ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, this.ac.currentTime + dur);
    g.gain.setValueAtTime(0.0001, this.ac.currentTime);
    g.gain.exponentialRampToValueAtTime(vol, this.ac.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, this.ac.currentTime + dur);
    o.connect(g);
    g.connect(this.master);
    o.start();
    o.stop(this.ac.currentTime + dur + 0.02);
  }

  private noise(dur: number, vol: number, lowpass: number): void {
    if (!this.ac || !this.master || this.muted) return;
    const n = Math.floor(this.ac.sampleRate * dur);
    const buf = this.ac.createBuffer(1, n, this.ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const src = this.ac.createBufferSource();
    src.buffer = buf;
    const g = this.ac.createGain();
    g.gain.value = vol;
    const f = this.ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass;
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start();
  }

  resume(): void {
    this.ensure();
    if (this.ac && this.ac.state === 'suspended') void this.ac.resume();
  }
  setMuted(m: boolean): void {
    this.muted = m;
  }
  isMuted(): boolean {
    return this.muted;
  }

  // --- gameplay cues -------------------------------------------------------
  select(): void {
    this.ensure();
    this.tone(660, 0.06, 'square', 0.18);
  }
  assign(): void {
    this.ensure();
    this.tone(880, 0.08, 'triangle', 0.22, 1320);
  }
  deny(): void {
    this.ensure();
    this.tone(160, 0.12, 'sawtooth', 0.18, 110);
  }
  weld(): void {
    this.ensure();
    this.tone(520, 0.04, 'square', 0.1);
  }
  drill(): void {
    this.ensure();
    this.noise(0.07, 0.18, 1600);
  }
  overload(): void {
    this.ensure();
    this.noise(0.45, 0.6, 800);
    this.tone(80, 0.4, 'sawtooth', 0.3, 40);
  }
  shatter(): void {
    this.ensure();
    this.noise(0.12, 0.4, 500);
    this.tone(220, 0.1, 'square', 0.18, 90);
  }
  splash(): void {
    this.ensure();
    this.noise(0.3, 0.3, 2400);
  }
  rescue(): void {
    this.ensure();
    this.tone(880, 0.12, 'sine', 0.22);
    window.setTimeout(() => this.tone(1320, 0.16, 'sine', 0.2), 70);
  }
  hazard(): void {
    this.ensure();
    this.noise(0.2, 0.4, 700);
    this.tone(140, 0.2, 'square', 0.2, 60);
  }
  win(): void {
    this.ensure();
    [523, 659, 784, 1046].forEach((f, i) => window.setTimeout(() => this.tone(f, 0.3, 'triangle', 0.25), i * 130));
  }
  lose(): void {
    this.ensure();
    [392, 330, 262].forEach((f, i) => window.setTimeout(() => this.tone(f, 0.35, 'sine', 0.22), i * 160));
  }
}
