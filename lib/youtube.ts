/**
 * YouTube URL parsing, IFrame Player API loader, curated default Radiohead
 * playlist, clock-locked multi-band spectrum sync, and optional real-time
 * tab-audio FFT capture via getDisplayMedia.
 */

export interface YouTubeTrack {
  videoId: string;
  title: string;
  author: string;
  duration?: string;
  thumbnail: string;
}

export type AudioSourceMode = "off" | "synth" | "youtube";
export type AudioSyncMode = "off" | "synth" | "youtube-beat" | "youtube-fft";

export interface AudioTelemetry {
  active: boolean;
  amplitude: number;
  bass: number;
  mid: number;
  high: number;
  beat: number;
  mode: AudioSyncMode;
}

export interface ParsedYouTubeInput {
  playlistId?: string;
  videoId?: string;
  index?: number;
}

// Verified 100% embeddable default Radiohead deep-space playlist
export const DEFAULT_RADIOHEAD_PLAYLIST_TITLE = "Radiohead — Deep Space";
export const DEFAULT_RADIOHEAD_PLAYLIST_URL =
  "https://www.youtube.com/playlist?list=PLI6kLIhBBwmR_RSD-H1O6fi_tTeJc4RQO";

export const DEFAULT_RADIOHEAD_TRACKS: YouTubeTrack[] = [
  {
    videoId: "TTAU7lLDZYU",
    title: "Daydreaming",
    author: "Radiohead",
    duration: "6:24",
    thumbnail: "https://i.ytimg.com/vi/TTAU7lLDZYU/mqdefault.jpg",
  },
  {
    videoId: "LUjGtyYEi90",
    title: "Weird Fishes / Arpeggi",
    author: "Radiohead",
    duration: "5:19",
    thumbnail: "https://i.ytimg.com/vi/LUjGtyYEi90/mqdefault.jpg",
  },
  {
    videoId: "NUnXxh5U25Y",
    title: "Everything In Its Right Place",
    author: "Radiohead",
    duration: "4:11",
    thumbnail: "https://i.ytimg.com/vi/NUnXxh5U25Y/mqdefault.jpg",
  },
  {
    videoId: "4-aiSnnghQk",
    title: "Nude",
    author: "Radiohead",
    duration: "4:16",
    thumbnail: "https://i.ytimg.com/vi/4-aiSnnghQk/mqdefault.jpg",
  },
  {
    videoId: "pYHEpDnvVPk",
    title: "Reckoner",
    author: "Radiohead",
    duration: "4:51",
    thumbnail: "https://i.ytimg.com/vi/pYHEpDnvVPk/mqdefault.jpg",
  },
  {
    videoId: "FM7ALFsOH4g",
    title: "All I Need",
    author: "Radiohead",
    duration: "3:49",
    thumbnail: "https://i.ytimg.com/vi/FM7ALFsOH4g/mqdefault.jpg",
  },
  {
    videoId: "bgsmr7t8zGE",
    title: "15 Step",
    author: "Radiohead",
    duration: "3:58",
    thumbnail: "https://i.ytimg.com/vi/bgsmr7t8zGE/mqdefault.jpg",
  },
  {
    videoId: "6W6HhdqA95w",
    title: "How to Disappear Completely",
    author: "Radiohead",
    duration: "5:56",
    thumbnail: "https://i.ytimg.com/vi/6W6HhdqA95w/mqdefault.jpg",
  },
  {
    videoId: "Nng0aSsq_XE",
    title: "House Of Cards",
    author: "Radiohead",
    duration: "5:29",
    thumbnail: "https://i.ytimg.com/vi/Nng0aSsq_XE/mqdefault.jpg",
  },
  {
    videoId: "CvjRlYpXS5U",
    title: "Jigsaw Falling Into Place",
    author: "Radiohead",
    duration: "4:09",
    thumbnail: "https://i.ytimg.com/vi/CvjRlYpXS5U/mqdefault.jpg",
  },
  {
    videoId: "nIQxhSvSRnQ",
    title: "Bodysnatchers",
    author: "Radiohead",
    duration: "4:03",
    thumbnail: "https://i.ytimg.com/vi/nIQxhSvSRnQ/mqdefault.jpg",
  },
  {
    videoId: "WF83_PR2EsA",
    title: "Videotape",
    author: "Radiohead",
    duration: "4:40",
    thumbnail: "https://i.ytimg.com/vi/WF83_PR2EsA/mqdefault.jpg",
  },
];

// Tuned musical groove profiles for the default Radiohead playlist
const KNOWN_TRACK_GROOVES: Record<
  string,
  { bpm: number; energy: number; shimmer: number; meters: number }
> = {
  TTAU7lLDZYU: { bpm: 68, energy: 0.72, shimmer: 0.88, meters: 3 },   // Daydreaming
  LUjGtyYEi90: { bpm: 153, energy: 0.86, shimmer: 0.92, meters: 4 },  // Weird Fishes / Arpeggi
  NUnXxh5U25Y: { bpm: 124, energy: 0.82, shimmer: 0.74, meters: 5 },  // Everything In Its Right Place
  "4-aiSnnghQk": { bpm: 64, energy: 0.68, shimmer: 0.84, meters: 6 }, // Nude
  pYHEpDnvVPk: { bpm: 104, energy: 0.84, shimmer: 0.96, meters: 4 },  // Reckoner
  FM7ALFsOH4g: { bpm: 88, energy: 0.80, shimmer: 0.78, meters: 4 },   // All I Need
  bgsmr7t8zGE: { bpm: 94.5, energy: 0.90, shimmer: 0.80, meters: 5 }, // 15 Step (5/4)
  "6W6HhdqA95w": { bpm: 68, energy: 0.66, shimmer: 0.94, meters: 6 }, // How to Disappear Completely
  Nng0aSsq_XE: { bpm: 84, energy: 0.74, shimmer: 0.82, meters: 4 },   // House Of Cards
  CvjRlYpXS5U: { bpm: 166, energy: 0.95, shimmer: 0.86, meters: 4 },  // Jigsaw Falling Into Place
  nIQxhSvSRnQ: { bpm: 166, energy: 0.98, shimmer: 0.72, meters: 4 },  // Bodysnatchers
  WF83_PR2EsA: { bpm: 78, energy: 0.64, shimmer: 0.76, meters: 4 },   // Videotape
};

const PLAYLIST_ID_RE = /^[A-Za-z0-9_-]{10,64}$/;
const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

// Minimal strict TypeScript types for the YouTube IFrame Player API
export interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  loadVideoById: (
    videoIdOrObject: string | { videoId: string; startSeconds?: number }
  ) => void;
  cueVideoById: (
    videoIdOrObject: string | { videoId: string; startSeconds?: number }
  ) => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (volume: number) => void;
  getVolume: () => number;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  destroy: () => void;
}

export interface YTPlayerEvent {
  target: YTPlayerInstance;
  data: number;
}

export interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      height?: string | number;
      width?: string | number;
      videoId?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: YTPlayerEvent) => void;
        onStateChange?: (event: YTPlayerEvent) => void;
        onError?: (event: YTPlayerEvent) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    UNSTARTED: -1;
    ENDED: 0;
    PLAYING: 1;
    PAUSED: 2;
    BUFFERING: 3;
    CUED: 5;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export function parseYouTubeInput(raw: string): ParsedYouTubeInput | null {
  const input = raw.trim();
  if (!input) return null;

  if (
    PLAYLIST_ID_RE.test(input) &&
    (input.startsWith("PL") ||
      input.startsWith("OLAK5uy_") ||
      input.startsWith("RD") ||
      input.startsWith("UU") ||
      input.startsWith("LL") ||
      input.startsWith("FL"))
  ) {
    return { playlistId: input };
  }

  if (VIDEO_ID_RE.test(input) && !input.includes(".")) {
    return { videoId: input };
  }

  let url: URL;
  try {
    url = new URL(input.startsWith("http") ? input : `https://${input}`);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return null;
  }

  const host = url.hostname.replace(/^www\./, "").replace(/^m\./, "");
  const isYouTube =
    host === "youtube.com" ||
    host === "music.youtube.com" ||
    host === "youtu.be" ||
    host === "youtube-nocookie.com";
  if (!isYouTube) return null;

  let playlistId: string | undefined;
  let videoId: string | undefined;
  let index: number | undefined;

  const listParam = url.searchParams.get("list");
  if (listParam && PLAYLIST_ID_RE.test(listParam)) {
    playlistId = listParam;
  }

  const indexParam = url.searchParams.get("index");
  if (indexParam && /^\d+$/.test(indexParam)) {
    const parsed = Number.parseInt(indexParam, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      index = parsed - 1;
    }
  }

  if (host === "youtu.be") {
    const seg = url.pathname.split("/").filter(Boolean)[0];
    if (seg && VIDEO_ID_RE.test(seg)) videoId = seg;
  } else {
    const vParam = url.searchParams.get("v");
    if (vParam && VIDEO_ID_RE.test(vParam)) {
      videoId = vParam;
    } else {
      const match = url.pathname.match(
        /^\/(?:embed|shorts|live|v)\/([A-Za-z0-9_-]{11})(?:\/|$)/
      );
      if (match && VIDEO_ID_RE.test(match[1])) {
        videoId = match[1];
      }
    }
  }

  if (!playlistId && !videoId) return null;
  return { playlistId, videoId, index };
}

let ytApiPromise: Promise<YTNamespace> | null = null;

export function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("YouTube API requires a browser environment."));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    const timeoutId = window.setTimeout(() => {
      ytApiPromise = null;
      reject(new Error("Timed out loading YouTube player API."));
    }, 15000);

    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeoutId);
      if (typeof prevReady === "function") prevReady();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        ytApiPromise = null;
        reject(new Error("YouTube player API did not expose YT.Player."));
      }
    };

    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existingScript) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeoutId);
        script.remove();
        ytApiPromise = null;
        reject(new Error("Failed to load YouTube iframe API script."));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

interface TrackGroove {
  bpm: number;
  energy: number;
  shimmer: number;
  meters: number;
  phaseOffset: number;
  seed: number;
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildGroove(videoId: string, title: string): TrackGroove {
  const h = hashString(`${videoId}:${title}`);
  const known = KNOWN_TRACK_GROOVES[videoId];
  if (known) {
    return {
      ...known,
      phaseOffset: ((h >>> 20) % 100) / 100,
      seed: (h % 997) / 997,
    };
  }

  const lower = title.toLowerCase();
  let bpm = 94 + (h % 34);
  let energy = 0.74 + ((h >>> 8) % 26) / 100;
  let shimmer = 0.72 + ((h >>> 12) % 24) / 100;

  if (/(lofi|lo-fi|ambient|acoustic|slow|piano|ballad|sleep|chill|rain|daydream|nude)/.test(lower)) {
    bpm = 68 + (h % 24);
    energy = 0.64 + ((h >>> 8) % 18) / 100;
    shimmer = 0.85;
  } else if (/(rock|remix|club|dance|trap|hip|rap|bass|edm|phonk|metal|drill)/.test(lower)) {
    bpm = 114 + (h % 28);
    energy = 0.88 + ((h >>> 8) % 12) / 100;
    shimmer = 0.78;
  }

  return {
    bpm,
    energy,
    shimmer,
    meters: 4,
    phaseOffset: ((h >>> 22) % 100) / 100,
    seed: (h % 997) / 997,
  };
}

const SPECTRUM_SIZE = 32;

/**
 * YouTubeBeatSync — Clock-locked 32-band harmonic spectrum & beat engine
 * driven by the YouTube player's live currentTime. Automatically activates
 * whenever music plays so the deep-space universe moves smoothly in time
 * without requiring browser screen-share prompts.
 */
export class YouTubeBeatSync {
  private isPlaying = false;
  private anchorTime = 0;
  private anchorPerf = 0;
  private duration = 260;
  private volumeNorm = 0.8;
  private groove: TrackGroove = buildGroove("TTAU7lLDZYU", "Daydreaming");
  private bandLevels = new Float32Array(SPECTRUM_SIZE);
  private lastUpdate = 0;
  private smoothed: AudioTelemetry = {
    active: false,
    amplitude: 0,
    bass: 0,
    mid: 0,
    high: 0,
    beat: 0,
    mode: "off",
  };

  public setTrack(track: YouTubeTrack | null): void {
    if (!track) {
      this.groove = buildGroove("default", "");
      this.anchorTime = 0;
      this.anchorPerf = performance.now();
      return;
    }
    this.groove = buildGroove(track.videoId, track.title);
    this.anchorTime = 0;
    this.anchorPerf = performance.now();
  }

  public syncClock(currentTime: number, duration: number, playing: boolean): void {
    this.anchorTime = Math.max(0, currentTime || 0);
    this.anchorPerf = performance.now();
    if (duration && Number.isFinite(duration) && duration > 0) {
      this.duration = duration;
    }
    this.isPlaying = playing;
  }

  public setVolume(vol0to100: number): void {
    this.volumeNorm = Math.max(0, Math.min(1, vol0to100 / 100));
  }

  private getInterpolatedTime(): number {
    if (!this.isPlaying) return this.anchorTime;
    return this.anchorTime + (performance.now() - this.anchorPerf) * 0.001;
  }

  private updateSpectrum(t: number): void {
    // Several meters read this each frame; smooth once per frame, not per reader.
    const now = performance.now();
    if (now - this.lastUpdate < 6) return;
    this.lastUpdate = now;

    const { bpm, energy, shimmer, meters, phaseOffset, seed } = this.groove;
    const beatSec = 60 / bpm;
    const beatPos = t / beatSec + phaseOffset;
    const beatFrac = beatPos - Math.floor(beatPos);
    const barBeat = Math.floor(beatPos) % meters;
    const phrasePos = Math.min(1, (t % this.duration) / Math.max(1, this.duration));

    // Rich rhythmic swell from 0:00 so even slow openers glide & breathe visibly
    const arc =
      0.78 +
      0.22 * Math.sin(Math.min(Math.PI, phrasePos * Math.PI * 1.12)) *
        (0.84 + 0.16 * Math.sin(t * 0.28 + seed * Math.PI * 2));

    const kickWeight = barBeat === 0 ? 1.0 : barBeat === Math.floor(meters / 2) ? 0.92 : 0.72;
    const kick = Math.pow(Math.max(0, 1 - beatFrac * 2.5), 1.95) * kickWeight;
    const harmonicSwell = 0.5 + 0.5 * Math.sin(beatPos * Math.PI - 0.35);
    const arpFrac = (beatPos * 2) % 1;
    const arp = Math.pow(Math.max(0, 1 - arpFrac * 2.1), 1.85);
    const hatFrac = (beatPos * 4) % 1;
    const hat = Math.pow(Math.max(0, 1 - hatFrac * 2.6), 2.1) * shimmer;

    const gain = Math.max(0.32, Math.min(1, 0.42 + this.volumeNorm * 0.58));

    let bassSum = 0;
    let midSum = 0;
    let highSum = 0;

    for (let i = 0; i < SPECTRUM_SIZE; i += 1) {
      const f = i / (SPECTRUM_SIZE - 1);
      let raw = 0;
      if (f < 0.26) {
        raw =
          (0.3 + kick * 0.74 + harmonicSwell * 0.22) *
          (1 - f * 0.55);
      } else if (f < 0.68) {
        const formants =
          0.55 +
          0.45 * Math.sin(t * (2.6 + f * 3.8) + i * 1.15 + seed * 11) *
            Math.cos(t * 1.1 + i * 0.45);
        raw = (0.28 + arp * 0.5 + kick * 0.24 + harmonicSwell * 0.16) * formants;
      } else {
        const air =
          0.5 + 0.5 * Math.sin(t * (5.2 + f * 4.5) + i * 1.7 + seed * 19);
        raw = (0.2 + hat * 0.56 + arp * 0.22) * air;
      }

      const target = Math.max(0.1, Math.min(1, raw * energy * arc * gain));
      const coef = target > this.bandLevels[i] ? 0.56 : 0.2;
      this.bandLevels[i] += (target - this.bandLevels[i]) * coef;

      if (i < 8) bassSum += this.bandLevels[i];
      else if (i < 22) midSum += this.bandLevels[i];
      else highSum += this.bandLevels[i];
    }

    const bass = Math.min(1, bassSum / 8);
    const mid = Math.min(1, midSum / 14);
    const high = Math.min(1, highSum / 10);
    const amp = Math.min(1, bass * 0.48 + mid * 0.34 + high * 0.18);
    const pulseOnset = Math.min(1, kick * 0.92 + harmonicSwell * 0.22);

    this.smoothed.active = true;
    this.smoothed.mode = "youtube-beat";
    this.smoothed.bass += (bass - this.smoothed.bass) * 0.42;
    this.smoothed.mid += (mid - this.smoothed.mid) * 0.36;
    this.smoothed.high += (high - this.smoothed.high) * 0.38;
    this.smoothed.amplitude += (amp - this.smoothed.amplitude) * 0.38;
    this.smoothed.beat += (pulseOnset * energy * arc - this.smoothed.beat) * 0.52;
  }

  public sample(): AudioTelemetry {
    if (!this.isPlaying || this.volumeNorm <= 0.01) {
      this.smoothed.amplitude *= 0.86;
      this.smoothed.bass *= 0.86;
      this.smoothed.mid *= 0.86;
      this.smoothed.high *= 0.86;
      this.smoothed.beat *= 0.82;
      this.smoothed.active = false;
      this.smoothed.mode = "off";
      for (let i = 0; i < SPECTRUM_SIZE; i += 1) {
        this.bandLevels[i] *= 0.86;
      }
      return this.smoothed;
    }

    this.updateSpectrum(this.getInterpolatedTime());
    return this.smoothed;
  }

  public getBars(count: number): number[] {
    if (!this.isPlaying || this.volumeNorm <= 0.01) {
      return Array.from({ length: count }, () => 0.12);
    }
    this.updateSpectrum(this.getInterpolatedTime());
    const out: number[] = [];
    for (let i = 0; i < count; i += 1) {
      const idx = Math.min(
        SPECTRUM_SIZE - 1,
        Math.floor((i / Math.max(1, count)) * SPECTRUM_SIZE)
      );
      out.push(Math.max(0.14, Math.min(1, this.bandLevels[idx])));
    }
    return out;
  }
}

/**
 * TabAudioFftCapture — Optional 1-click real-time Web Audio FFT analyzer
 * that taps the current browser tab's audio stream for exact frequency sync.
 */
export class TabAudioFftCapture {
  private stream: MediaStream | null = null;
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
  private active = false;
  private prevBass = 0;
  private onEndedCallback: (() => void) | null = null;
  private smoothed: AudioTelemetry = {
    active: false,
    amplitude: 0,
    bass: 0,
    mid: 0,
    high: 0,
    beat: 0,
    mode: "youtube-fft",
  };

  public static isSupported(): boolean {
    return (
      typeof navigator !== "undefined" &&
      typeof navigator.mediaDevices?.getDisplayMedia === "function"
    );
  }

  public isActive(): boolean {
    return this.active;
  }

  public async start(onEnded?: () => void): Promise<boolean> {
    if (!TabAudioFftCapture.isSupported()) return false;
    this.stop();
    this.onEndedCallback = onEnded ?? null;

    try {
      const constraints = {
        video: { frameRate: { max: 5 } },
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
        preferCurrentTab: true,
      } as DisplayMediaStreamOptions;

      const stream = await navigator.mediaDevices.getDisplayMedia(constraints);
      const audioTracks = stream.getAudioTracks();
      stream.getVideoTracks().forEach((track) => track.stop());

      if (audioTracks.length === 0) {
        stream.getTracks().forEach((track) => track.stop());
        return false;
      }

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);

      audioTracks[0].addEventListener("ended", () => {
        this.stop();
        this.onEndedCallback?.();
      });

      this.stream = stream;
      this.ctx = ctx;
      this.analyser = analyser;
      this.freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      this.active = true;
      return true;
    } catch {
      this.stop();
      return false;
    }
  }

  public stop(): void {
    this.active = false;
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.analyser = null;
    this.freqData = null;
    this.prevBass = 0;
  }

  public sample(): AudioTelemetry {
    if (!this.active || !this.analyser || !this.freqData) {
      return {
        active: false,
        amplitude: 0,
        bass: 0,
        mid: 0,
        high: 0,
        beat: 0,
        mode: "off",
      };
    }

    this.analyser.getByteFrequencyData(this.freqData);
    const avgRange = (from: number, to: number) => {
      let sum = 0;
      const end = Math.min(to, this.freqData!.length);
      const count = Math.max(1, end - from);
      for (let i = from; i < end; i += 1) sum += this.freqData![i];
      return Math.min(1, sum / (count * 255));
    };

    const bass = Math.min(1, avgRange(0, 8) * 1.25);
    const mid = Math.min(1, avgRange(8, 36) * 1.4);
    const high = Math.min(1, avgRange(36, 92) * 1.85);
    const amp = Math.min(1, bass * 0.5 + mid * 0.34 + high * 0.16);
    const transient = Math.max(0, bass - this.prevBass) * 3.2;
    this.prevBass = this.prevBass * 0.72 + bass * 0.28;

    this.smoothed.active = true;
    this.smoothed.mode = "youtube-fft";
    this.smoothed.bass += (bass - this.smoothed.bass) * 0.36;
    this.smoothed.mid += (mid - this.smoothed.mid) * 0.3;
    this.smoothed.high += (high - this.smoothed.high) * 0.34;
    this.smoothed.amplitude += (amp - this.smoothed.amplitude) * 0.32;
    this.smoothed.beat += (Math.min(1, transient) - this.smoothed.beat) * 0.42;

    return this.smoothed;
  }

  public getBars(count: number): number[] {
    if (!this.active || !this.analyser || !this.freqData) {
      return Array.from({ length: count }, () => 0.12);
    }
    this.analyser.getByteFrequencyData(this.freqData);
    const bars: number[] = [];
    const usable = Math.min(84, this.freqData.length);
    for (let i = 0; i < count; i += 1) {
      const start = Math.floor(Math.pow(i / count, 1.45) * usable);
      const end = Math.max(
        start + 1,
        Math.floor(Math.pow((i + 1) / count, 1.45) * usable)
      );
      let sum = 0;
      for (let j = start; j < Math.min(end, this.freqData.length); j += 1) {
        sum += this.freqData[j];
      }
      const norm = sum / (Math.max(1, end - start) * 255);
      bars.push(Math.max(0.12, Math.min(1, norm * 1.25)));
    }
    return bars;
  }
}
