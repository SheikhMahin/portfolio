"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { ChromaticAudioEngine } from "@/lib/audio";
import {
  DEFAULT_RADIOHEAD_PLAYLIST_TITLE,
  DEFAULT_RADIOHEAD_PLAYLIST_URL,
  DEFAULT_RADIOHEAD_TRACKS,
  loadYouTubeIframeApi,
  TabAudioFftCapture,
  YouTubeBeatSync,
  type AudioSourceMode,
  type AudioSyncMode,
  type AudioTelemetry,
  type YouTubeTrack,
  type YTPlayerInstance,
} from "@/lib/youtube";

const STORAGE_KEY = "chromatic-signal-yt-playlist-v1";

interface SavedPlaylist {
  playlistUrl: string;
  playlistTitle: string;
  tracks: YouTubeTrack[];
  currentIndex: number;
}

interface AudioContextValue {
  // Backwards-compatible API used by existing components
  audioEnabled: boolean;
  toggleAudio: () => Promise<void>;
  playProjectChime: (freqs: [number, number, number]) => void;
  playPatchTone: (channelIndex: number) => void;
  playStudioChord: (chord: number[]) => void;
  getAmplitude: () => number;
  getFrequencyBars: (count: number) => number[];
  setScrollDepth: (ratio: number) => void;

  // Extended playlist & real-time sync API
  sourceMode: AudioSourceMode;
  syncMode: AudioSyncMode;
  playlistUrl: string;
  playlistTitle: string;
  tracks: YouTubeTrack[];
  currentIndex: number;
  isPlaying: boolean;
  isBuffering: boolean;
  isLoadingPlaylist: boolean;
  autoplayBlocked: boolean;
  error: string | null;
  currentTime: number;
  duration: number;
  volume: number;
  liveFftAvailable: boolean;
  liveFftActive: boolean;
  loadYouTubeUrl: (url: string) => Promise<boolean>;
  selectTrack: (index: number) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  nextTrack: () => Promise<void>;
  prevTrack: () => Promise<void>;
  seekTo: (seconds: number) => void;
  setVolume: (vol: number) => void;
  clearPlaylist: () => void;
  resetToRadiohead: () => Promise<void>;
  unlockPlayback: () => Promise<void>;
  enableSynthMode: () => Promise<void>;
  disableAllAudio: () => Promise<void>;
  toggleLiveFft: () => Promise<void>;
  getAudioTelemetry: () => AudioTelemetry;
}

const AudioCtx = createContext<AudioContextValue | null>(null);

const IDLE_TELEMETRY: AudioTelemetry = {
  active: false,
  amplitude: 0,
  bass: 0,
  mid: 0,
  high: 0,
  beat: 0,
  mode: "off",
};

export function AudioContextProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const synthRef = useRef<ChromaticAudioEngine | null>(null);
  const beatSyncRef = useRef<YouTubeBeatSync>(new YouTubeBeatSync());
  const fftRef = useRef<TabAudioFftCapture>(new TabAudioFftCapture());
  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytPendingPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyPromiseRef = useRef<Promise<YTPlayerInstance> | null>(null);
  const consecutiveErrorsRef = useRef(0);
  const userPausedRef = useRef(false);

  const [synthEnabled, setSynthEnabled] = useState(false);
  const [sourceMode, setSourceMode] = useState<AudioSourceMode>("youtube");
  const [playlistUrl, setPlaylistUrl] = useState(DEFAULT_RADIOHEAD_PLAYLIST_URL);
  const [playlistTitle, setPlaylistTitle] = useState(DEFAULT_RADIOHEAD_PLAYLIST_TITLE);
  const [tracks, setTracks] = useState<YouTubeTrack[]>(DEFAULT_RADIOHEAD_TRACKS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isLoadingPlaylist, setIsLoadingPlaylist] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(80);
  const [liveFftAvailable, setLiveFftAvailable] = useState(false);
  const [liveFftActive, setLiveFftActive] = useState(false);

  const tracksRef = useRef<YouTubeTrack[]>(DEFAULT_RADIOHEAD_TRACKS);
  const currentIndexRef = useRef(0);
  const isPlayingRef = useRef(false);
  const synthEnabledRef = useRef(false);
  const sourceModeRef = useRef<AudioSourceMode>("youtube");
  const volumeRef = useRef(80);
  const prevSynthAmpRef = useRef(0);

  useEffect(() => {
    tracksRef.current = tracks;
  }, [tracks]);
  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  useEffect(() => {
    synthEnabledRef.current = synthEnabled;
  }, [synthEnabled]);
  useEffect(() => {
    sourceModeRef.current = sourceMode;
  }, [sourceMode]);
  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  const getSynth = useCallback(() => {
    if (!synthRef.current) {
      synthRef.current = new ChromaticAudioEngine();
    }
    return synthRef.current;
  }, []);

  const persistPlaylist = useCallback((data: SavedPlaylist | null) => {
    try {
      if (!data) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const stopSynth = useCallback(async () => {
    if (synthRef.current?.isEnabled()) {
      await synthRef.current.setEnabled(false);
    }
    setSynthEnabled(false);
  }, []);

  const advanceToIndex = useCallback(
    async (nextIdx: number, autoPlay: boolean) => {
      const list = tracksRef.current;
      if (list.length === 0) return;
      const wrapped = ((nextIdx % list.length) + list.length) % list.length;
      const track = list[wrapped];
      setCurrentIndex(wrapped);
      currentIndexRef.current = wrapped;
      setCurrentTime(0);
      setDuration(0);
      beatSyncRef.current.setTrack(track);

      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as SavedPlaylist;
          parsed.currentIndex = wrapped;
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        }
      } catch {
        // ignore
      }

      if (ytPlayerRef.current) {
        if (autoPlay) {
          ytPlayerRef.current.loadVideoById(track.videoId);
        } else {
          ytPlayerRef.current.cueVideoById(track.videoId);
        }
      }
    },
    []
  );

  const ensureYouTubePlayer = useCallback(
    async (initialVideoId?: string): Promise<YTPlayerInstance> => {
      if (ytPlayerRef.current) return ytPlayerRef.current;
      if (ytReadyPromiseRef.current) return ytReadyPromiseRef.current;

      ytReadyPromiseRef.current = (async () => {
        try {
          const YT = await loadYouTubeIframeApi();
          const host = ytHostRef.current;
          if (!host) {
            throw new Error("Player host element is not mounted.");
          }

          return await new Promise<YTPlayerInstance>((resolve, reject) => {
            const mountNode = document.createElement("div");
            host.innerHTML = "";
            host.appendChild(mountNode);

            let settled = false;
            const cleanupPending = () => {
              if (ytPendingPlayerRef.current?.destroy) {
                try {
                  ytPendingPlayerRef.current.destroy();
                } catch {
                  // ignore
                }
              }
              ytPendingPlayerRef.current = null;
              if (ytHostRef.current) ytHostRef.current.innerHTML = "";
            };

            const timeoutId = window.setTimeout(() => {
              if (!settled) {
                settled = true;
                cleanupPending();
                ytReadyPromiseRef.current = null;
                reject(new Error("YouTube player took too long to initialize."));
              }
            }, 12000);

            const player = new YT.Player(mountNode, {
              height: "200",
              width: "200",
              videoId: initialVideoId,
              playerVars: {
                autoplay: 1,
                controls: 0,
                disablekb: 1,
                enablejsapi: 1,
                modestbranding: 1,
                playsinline: 1,
                rel: 0,
              },
              events: {
                onReady: (ev) => {
                  if (settled) {
                    try {
                      ev.target.destroy();
                    } catch {
                      // ignore
                    }
                    return;
                  }
                  settled = true;
                  window.clearTimeout(timeoutId);
                  ev.target.setVolume(volumeRef.current);
                  ytPlayerRef.current = ev.target;
                  ytPendingPlayerRef.current = null;
                  resolve(ev.target);
                },
                onStateChange: (ev) => {
                  const s = ev.data;
                  if (s === YT.PlayerState.PLAYING) {
                    consecutiveErrorsRef.current = 0;
                    setError(null);
                    setAutoplayBlocked(false);
                    setIsPlaying(true);
                    setIsBuffering(false);
                    setSourceMode("youtube");
                    const ct = ev.target.getCurrentTime?.() ?? 0;
                    const dur = ev.target.getDuration?.() ?? 0;
                    setCurrentTime(ct);
                    setDuration(dur);
                    beatSyncRef.current.syncClock(ct, dur, true);
                  } else if (s === YT.PlayerState.BUFFERING) {
                    setIsBuffering(true);
                  } else if (s === YT.PlayerState.PAUSED) {
                    setIsPlaying(false);
                    setIsBuffering(false);
                    const ct = ev.target.getCurrentTime?.() ?? 0;
                    const dur = ev.target.getDuration?.() ?? 0;
                    beatSyncRef.current.syncClock(ct, dur, false);
                  } else if (
                    s === YT.PlayerState.CUED ||
                    s === YT.PlayerState.UNSTARTED
                  ) {
                    setIsBuffering(false);
                    setIsPlaying(false);
                  } else if (s === YT.PlayerState.ENDED) {
                    setIsBuffering(false);
                    const list = tracksRef.current;
                    if (list.length > 1) {
                      void advanceToIndex(currentIndexRef.current + 1, true);
                    } else {
                      setIsPlaying(false);
                      beatSyncRef.current.syncClock(0, 0, false);
                    }
                  }
                },
                onError: (ev) => {
                  const code = ev.data;
                  setIsBuffering(false);
                  const list = tracksRef.current;
                  const isEmbedBlocked = code === 100 || code === 101 || code === 150;
                  if (isEmbedBlocked && list.length > 1 && consecutiveErrorsRef.current < 5) {
                    consecutiveErrorsRef.current += 1;
                    setError("Skipping track restricted from embedding by YouTube...");
                    void advanceToIndex(currentIndexRef.current + 1, true);
                  } else {
                    setIsPlaying(false);
                    beatSyncRef.current.syncClock(0, 0, false);
                    setError(
                      isEmbedBlocked
                        ? "This video is restricted from embedded playback. Try another song or playlist."
                        : "Playback error from YouTube. Please try selecting another song."
                    );
                  }
                },
              },
            });

            ytPendingPlayerRef.current = player;
          });
        } catch (err) {
          if (ytPendingPlayerRef.current?.destroy) {
            try {
              ytPendingPlayerRef.current.destroy();
            } catch {
              // ignore
            }
          }
          ytPendingPlayerRef.current = null;
          ytReadyPromiseRef.current = null;
          if (ytHostRef.current) ytHostRef.current.innerHTML = "";
          throw err;
        }
      })();

      return ytReadyPromiseRef.current;
    },
    [advanceToIndex]
  );

  // Automatic startup: restore saved custom playlist OR default to Radiohead, and auto-play
  useEffect(() => {
    let startTracks = DEFAULT_RADIOHEAD_TRACKS;
    let startIdx = 0;
    let savedToRestore: SavedPlaylist | null = null;

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedPlaylist;
        if (Array.isArray(parsed.tracks) && parsed.tracks.length > 0) {
          startTracks = parsed.tracks;
          startIdx = Math.max(
            0,
            Math.min(parsed.tracks.length - 1, parsed.currentIndex || 0)
          );
          savedToRestore = parsed;
          tracksRef.current = parsed.tracks;
          currentIndexRef.current = startIdx;
        }
      }
    } catch {
      // Fallback cleanly to default Radiohead playlist
    }

    queueMicrotask(() => {
      if (cancelled) return;
      setLiveFftAvailable(TabAudioFftCapture.isSupported());
      if (savedToRestore) {
        setPlaylistUrl(savedToRestore.playlistUrl || "");
        setPlaylistTitle(savedToRestore.playlistTitle || "YouTube Playlist");
        setTracks(savedToRestore.tracks);
        setCurrentIndex(startIdx);
      }
    });

    const initialTrack = startTracks[startIdx] ?? DEFAULT_RADIOHEAD_TRACKS[0];
    beatSyncRef.current.setTrack(initialTrack);
    beatSyncRef.current.setVolume(volumeRef.current);

    let cancelled = false;
    let checkTimer = 0;

    void (async () => {
      try {
        const player = await ensureYouTubePlayer(initialTrack.videoId);
        if (cancelled || userPausedRef.current) return;
        player.setVolume(volumeRef.current);
        player.playVideo();

        // If browser autoplay policy keeps it unstarted/paused after 1.6s, surface gentle unlock
        checkTimer = window.setTimeout(() => {
          if (cancelled || userPausedRef.current || isPlayingRef.current) return;
          setAutoplayBlocked(true);
        }, 1600);
      } catch {
        if (!cancelled) {
          setAutoplayBlocked(true);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (checkTimer) window.clearTimeout(checkTimer);
    };
  }, [ensureYouTubePlayer]);

  // First-gesture autoplay unlock (propagates normally, never hijacks clicks)
  useEffect(() => {
    if (isPlaying || sourceMode !== "youtube") return;

    const IGNORED_KEYS = new Set([
      "Escape",
      "Tab",
      "Shift",
      "Control",
      "Alt",
      "Meta",
      "CapsLock",
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "Home",
      "End",
      "PageUp",
      "PageDown",
    ]);

    const unlock = (e: MouseEvent | KeyboardEvent) => {
      if (userPausedRef.current || isPlayingRef.current) return;
      if (
        e.target instanceof Element &&
        e.target.closest("[data-audio-control], #audio-deck-panel")
      ) {
        return;
      }
      if (e instanceof KeyboardEvent) {
        if (
          e.metaKey ||
          e.ctrlKey ||
          e.altKey ||
          IGNORED_KEYS.has(e.key) ||
          /^F\d+$/.test(e.key)
        ) {
          return;
        }
      }
      const p = ytPlayerRef.current;
      if (!p) return;
      try {
        const activeTrack = tracksRef.current[currentIndexRef.current];
        const state = p.getPlayerState?.();
        if (state === 1 || state === 3) return;
        if (state === -1 || state === 5 || state === undefined) {
          if (activeTrack) p.loadVideoById(activeTrack.videoId);
        } else {
          p.playVideo();
        }
        setAutoplayBlocked(false);
        setIsBuffering(true);
      } catch {
        // ignore transient unlock failure
      }
    };

    // `click` and `keydown` count as a gesture on both touch and mouse;
    // `pointerdown` does not on touch. Stay armed until sound actually starts,
    // so a tap made before the player is ready, or one that fails, isn't wasted.
    window.addEventListener("click", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("click", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [isPlaying, sourceMode]);

  // Poll YouTube clock while playing for smooth scrub bar & live spectrum lock
  useEffect(() => {
    if (!isPlaying || sourceMode !== "youtube") return;
    const id = window.setInterval(() => {
      const p = ytPlayerRef.current;
      if (!p?.getCurrentTime) return;
      try {
        const ct = p.getCurrentTime() || 0;
        const dur = p.getDuration() || 0;
        setCurrentTime(ct);
        if (dur > 0) setDuration(dur);
        beatSyncRef.current.syncClock(ct, dur, true);
      } catch {
        // Ignore transient reads during track switches
      }
    }, 220);
    return () => window.clearInterval(id);
  }, [isPlaying, sourceMode]);

  // Scroll depth for ambient synth + unmount cleanup
  useEffect(() => {
    const handleScroll = () => {
      const scrollable = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      getSynth().setScrollDepth(window.scrollY / scrollable);
    };

    const fft = fftRef.current;
    const ytHost = ytHostRef.current;
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      fft.stop();
      synthRef.current?.dispose();
      synthRef.current = null;
      if (ytPlayerRef.current?.destroy) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore
        }
      }
      if (ytPendingPlayerRef.current?.destroy) {
        try {
          ytPendingPlayerRef.current.destroy();
        } catch {
          // ignore
        }
      }
      ytPlayerRef.current = null;
      ytPendingPlayerRef.current = null;
      ytReadyPromiseRef.current = null;
      if (ytHost) ytHost.innerHTML = "";
    };
  }, [getSynth]);

  const loadYouTubeUrl = useCallback(
    async (rawUrl: string): Promise<boolean> => {
      const trimmed = rawUrl.trim();
      if (!trimmed) {
        setError("Paste a YouTube playlist or song link first.");
        return false;
      }

      setIsLoadingPlaylist(true);
      setError(null);
      consecutiveErrorsRef.current = 0;
      userPausedRef.current = false;

      try {
        const res = await fetch(
          `/api/youtube-playlist?url=${encodeURIComponent(trimmed)}`
        );
        const data = (await res.json()) as {
          error?: string;
          playlistTitle?: string;
          initialVideoId?: string;
          tracks?: YouTubeTrack[];
        };

        if (!res.ok || !data.tracks || data.tracks.length === 0) {
          setError(data.error || "Could not load that YouTube playlist.");
          return false;
        }

        const loadedTracks = data.tracks;
        const startIdx = Math.max(
          0,
          loadedTracks.findIndex((t) => t.videoId === data.initialVideoId)
        );
        const title = data.playlistTitle || "YouTube Playlist";

        await stopSynth();

        setPlaylistUrl(trimmed);
        setPlaylistTitle(title);
        setTracks(loadedTracks);
        tracksRef.current = loadedTracks;
        setCurrentIndex(startIdx);
        currentIndexRef.current = startIdx;
        setSourceMode("youtube");
        setAutoplayBlocked(false);
        setCurrentTime(0);
        setDuration(0);
        beatSyncRef.current.setTrack(loadedTracks[startIdx]);
        beatSyncRef.current.setVolume(volumeRef.current);

        persistPlaylist({
          playlistUrl: trimmed,
          playlistTitle: title,
          tracks: loadedTracks,
          currentIndex: startIdx,
        });

        const player = await ensureYouTubePlayer(loadedTracks[startIdx].videoId);
        player.setVolume(volumeRef.current);
        player.loadVideoById(loadedTracks[startIdx].videoId);
        setIsBuffering(true);
        return true;
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not load YouTube player. Please try again."
        );
        return false;
      } finally {
        setIsLoadingPlaylist(false);
      }
    },
    [ensureYouTubePlayer, persistPlaylist, stopSynth]
  );

  const resetToRadiohead = useCallback(async () => {
    setError(null);
    consecutiveErrorsRef.current = 0;
    userPausedRef.current = false;
    await stopSynth();
    persistPlaylist(null); // clear custom override so default stays Radiohead

    setPlaylistUrl(DEFAULT_RADIOHEAD_PLAYLIST_URL);
    setPlaylistTitle(DEFAULT_RADIOHEAD_PLAYLIST_TITLE);
    setTracks(DEFAULT_RADIOHEAD_TRACKS);
    tracksRef.current = DEFAULT_RADIOHEAD_TRACKS;
    setCurrentIndex(0);
    currentIndexRef.current = 0;
    setSourceMode("youtube");
    setAutoplayBlocked(false);
    setCurrentTime(0);
    setDuration(0);
    beatSyncRef.current.setTrack(DEFAULT_RADIOHEAD_TRACKS[0]);
    beatSyncRef.current.setVolume(volumeRef.current);

    try {
      const player = await ensureYouTubePlayer(DEFAULT_RADIOHEAD_TRACKS[0].videoId);
      player.setVolume(volumeRef.current);
      player.loadVideoById(DEFAULT_RADIOHEAD_TRACKS[0].videoId);
      setIsBuffering(true);
    } catch {
      setAutoplayBlocked(true);
    }
  }, [ensureYouTubePlayer, persistPlaylist, stopSynth]);

  const selectTrack = useCallback(
    async (index: number) => {
      const list = tracksRef.current;
      const track = list[index];
      if (!track) return;
      setError(null);
      consecutiveErrorsRef.current = 0;
      userPausedRef.current = false;
      setAutoplayBlocked(false);
      await stopSynth();
      setSourceMode("youtube");
      setCurrentIndex(index);
      currentIndexRef.current = index;
      setCurrentTime(0);
      setDuration(0);
      beatSyncRef.current.setTrack(track);
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as SavedPlaylist;
          parsed.currentIndex = index;
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        }
      } catch {
        // ignore
      }
      setIsBuffering(true);
      try {
        const hadPlayer = !!ytPlayerRef.current;
        const player = await ensureYouTubePlayer(track.videoId);
        player.setVolume(volumeRef.current);
        if (hadPlayer) {
          player.loadVideoById(track.videoId);
        }
      } catch (err) {
        setIsBuffering(false);
        setError(
          err instanceof Error ? err.message : "Failed to start YouTube track."
        );
      }
    },
    [ensureYouTubePlayer, stopSynth]
  );

  const togglePlayPause = useCallback(async () => {
    const list = tracksRef.current;
    if (list.length === 0) return;

    await stopSynth();
    setSourceMode("youtube");
    setError(null);

    try {
      const activeTrack = list[currentIndexRef.current];
      const player = await ensureYouTubePlayer(activeTrack?.videoId);
      if (isPlayingRef.current) {
        userPausedRef.current = true;
        setAutoplayBlocked(false);
        player.pauseVideo();
      } else {
        userPausedRef.current = false;
        setAutoplayBlocked(false);
        const state = player.getPlayerState?.();
        if (state === -1 || state === 5 || state === undefined) {
          if (activeTrack) {
            setIsBuffering(true);
            player.loadVideoById(activeTrack.videoId);
          }
        } else {
          player.playVideo();
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to control YouTube player."
      );
    }
  }, [ensureYouTubePlayer, stopSynth]);

  const unlockPlayback = useCallback(async () => {
    userPausedRef.current = false;
    setAutoplayBlocked(false);
    await stopSynth();
    setSourceMode("youtube");
    try {
      const activeTrack = tracksRef.current[currentIndexRef.current];
      const player = await ensureYouTubePlayer(activeTrack?.videoId);
      player.setVolume(volumeRef.current);
      if (activeTrack) {
        const state = player.getPlayerState?.();
        if (state === -1 || state === 5 || state === undefined) {
          player.loadVideoById(activeTrack.videoId);
        } else {
          player.playVideo();
        }
      }
      setIsBuffering(true);
    } catch {
      setAutoplayBlocked(true);
    }
  }, [ensureYouTubePlayer, stopSynth]);

  const nextTrack = useCallback(async () => {
    if (tracksRef.current.length === 0) return;
    await selectTrack((currentIndexRef.current + 1) % tracksRef.current.length);
  }, [selectTrack]);

  const prevTrack = useCallback(async () => {
    if (tracksRef.current.length === 0) return;
    if (currentTime > 4 && ytPlayerRef.current) {
      ytPlayerRef.current.seekTo(0, true);
      setCurrentTime(0);
      beatSyncRef.current.syncClock(0, duration, isPlayingRef.current);
      return;
    }
    const prev =
      (currentIndexRef.current - 1 + tracksRef.current.length) %
      tracksRef.current.length;
    await selectTrack(prev);
  }, [currentTime, duration, selectTrack]);

  const seekTo = useCallback(
    (seconds: number) => {
      const target = Math.max(0, seconds);
      setCurrentTime(target);
      if (ytPlayerRef.current?.seekTo) {
        ytPlayerRef.current.seekTo(target, true);
        beatSyncRef.current.syncClock(target, duration, isPlayingRef.current);
      }
    },
    [duration]
  );

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(vol)));
    setVolumeState(clamped);
    volumeRef.current = clamped;
    beatSyncRef.current.setVolume(clamped);
    if (ytPlayerRef.current?.setVolume) {
      ytPlayerRef.current.setVolume(clamped);
    }
  }, []);

  const clearPlaylist = useCallback(() => {
    userPausedRef.current = true;
    setAutoplayBlocked(false);
    if (ytPlayerRef.current?.stopVideo) {
      try {
        ytPlayerRef.current.stopVideo();
      } catch {
        // ignore
      }
    }
    fftRef.current.stop();
    setLiveFftActive(false);
    setIsPlaying(false);
    setIsBuffering(false);
    setTracks([]);
    tracksRef.current = [];
    setPlaylistTitle("");
    setPlaylistUrl("");
    setCurrentIndex(0);
    setCurrentTime(0);
    setDuration(0);
    setError(null);
    beatSyncRef.current.syncClock(0, 0, false);
    beatSyncRef.current.setTrack(null);
    persistPlaylist(null);
    if (!synthEnabledRef.current) {
      setSourceMode("off");
    }
  }, [persistPlaylist]);

  const enableSynthMode = useCallback(async () => {
    userPausedRef.current = true;
    setAutoplayBlocked(false);
    if (ytPlayerRef.current?.pauseVideo && isPlayingRef.current) {
      try {
        ytPlayerRef.current.pauseVideo();
      } catch {
        // ignore
      }
    }
    setIsPlaying(false);
    setIsBuffering(false);
    beatSyncRef.current.syncClock(0, 0, false);
    const next = await getSynth().setEnabled(true);
    setSynthEnabled(next);
    setSourceMode(next ? "synth" : "off");
  }, [getSynth]);

  const disableAllAudio = useCallback(async () => {
    userPausedRef.current = true;
    setAutoplayBlocked(false);
    if (ytPlayerRef.current?.pauseVideo) {
      try {
        ytPlayerRef.current.pauseVideo();
      } catch {
        // ignore
      }
    }
    fftRef.current.stop();
    setLiveFftActive(false);
    setIsPlaying(false);
    setIsBuffering(false);
    beatSyncRef.current.syncClock(0, 0, false);
    await stopSynth();
    setSourceMode("off");
  }, [stopSynth]);

  const toggleAudio = useCallback(async () => {
    if (sourceModeRef.current === "youtube" && tracksRef.current.length > 0) {
      await togglePlayPause();
      return;
    }
    if (synthEnabledRef.current) {
      await disableAllAudio();
    } else {
      await enableSynthMode();
    }
  }, [disableAllAudio, enableSynthMode, togglePlayPause]);

  const toggleLiveFft = useCallback(async () => {
    if (fftRef.current.isActive()) {
      fftRef.current.stop();
      setLiveFftActive(false);
      return;
    }
    const ok = await fftRef.current.start(() => {
      setLiveFftActive(false);
    });
    setLiveFftActive(ok);
    setError(
      ok
        ? null
        : "No tab audio was shared. Choose this tab in the browser prompt and turn on tab audio, then try again."
    );
  }, []);

  const playProjectChime = useCallback(
    (freqs: [number, number, number]) => {
      if (isPlayingRef.current && sourceModeRef.current === "youtube") return;
      getSynth().playProjectChime(freqs);
    },
    [getSynth]
  );

  const playPatchTone = useCallback(
    (channelIndex: number) => {
      if (synthEnabledRef.current) {
        getSynth().playPatchTone(channelIndex);
      } else if (isPlayingRef.current && sourceModeRef.current === "youtube") {
        getSynth().playOneShotPatchTone(channelIndex);
      }
    },
    [getSynth]
  );

  const playStudioChord = useCallback(
    (chord: number[]) => {
      if (synthEnabledRef.current) {
        getSynth().playStudioChord(chord);
      } else {
        getSynth().playOneShotStudioChord(chord);
      }
    },
    [getSynth]
  );

  const getAudioTelemetry = useCallback((): AudioTelemetry => {
    if (fftRef.current.isActive() && isPlayingRef.current) {
      return fftRef.current.sample();
    }
    if (sourceModeRef.current === "youtube" && isPlayingRef.current) {
      return beatSyncRef.current.sample();
    }
    if (synthEnabledRef.current && synthRef.current) {
      const bars = synthRef.current.getFrequencyBars(6);
      const amp = synthRef.current.getAmplitude();
      const bass = Math.min(1, ((bars[0] ?? 0) + (bars[1] ?? 0)) * 0.55);
      const mid = Math.min(1, ((bars[2] ?? 0) + (bars[3] ?? 0)) * 0.52);
      const high = Math.min(1, ((bars[4] ?? 0) + (bars[5] ?? 0)) * 0.52);
      const beat = Math.min(1, Math.max(0, amp - prevSynthAmpRef.current) * 4.0);
      prevSynthAmpRef.current = prevSynthAmpRef.current * 0.8 + amp * 0.2;
      return { active: true, amplitude: amp, bass, mid, high, beat, mode: "synth" };
    }
    return IDLE_TELEMETRY;
  }, []);

  const getAmplitude = useCallback(() => {
    return getAudioTelemetry().amplitude;
  }, [getAudioTelemetry]);

  const getFrequencyBars = useCallback((count: number) => {
    if (fftRef.current.isActive() && isPlayingRef.current) {
      return fftRef.current.getBars(count);
    }
    if (sourceModeRef.current === "youtube" && isPlayingRef.current) {
      return beatSyncRef.current.getBars(count);
    }
    if (synthEnabledRef.current && synthRef.current) {
      return synthRef.current.getFrequencyBars(count);
    }
    return Array.from({ length: count }, () => 0.14);
  }, []);

  const setScrollDepth = useCallback(
    (ratio: number) => {
      getSynth().setScrollDepth(ratio);
    },
    [getSynth]
  );

  const audioEnabled = synthEnabled || (sourceMode === "youtube" && isPlaying);
  const syncMode: AudioSyncMode =
    liveFftActive && isPlaying
      ? "youtube-fft"
      : sourceMode === "youtube" && isPlaying
        ? "youtube-beat"
        : synthEnabled
          ? "synth"
          : "off";

  return (
    <AudioCtx.Provider
      value={{
        audioEnabled,
        toggleAudio,
        playProjectChime,
        playPatchTone,
        playStudioChord,
        getAmplitude,
        getFrequencyBars,
        setScrollDepth,
        sourceMode,
        syncMode,
        playlistUrl,
        playlistTitle,
        tracks,
        currentIndex,
        isPlaying,
        isBuffering,
        isLoadingPlaylist,
        autoplayBlocked,
        error,
        currentTime,
        duration,
        volume,
        liveFftAvailable,
        liveFftActive,
        loadYouTubeUrl,
        selectTrack,
        togglePlayPause,
        nextTrack,
        prevTrack,
        seekTo,
        setVolume,
        clearPlaylist,
        resetToRadiohead,
        unlockPlayback,
        enableSynthMode,
        disableAllAudio,
        toggleLiveFft,
        getAudioTelemetry,
      }}
    >
      {children}
      {/* Persistent offscreen YouTube iframe host (opacity-0, NOT display:none so audio never pauses) */}
      <div
        ref={ytHostRef}
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] top-0 h-[200px] w-[200px] overflow-hidden opacity-0"
      />
    </AudioCtx.Provider>
  );
}

export function useAudioEngine(): AudioContextValue {
  const ctx = useContext(AudioCtx);
  if (!ctx) {
    throw new Error("useAudioEngine must be used inside AudioContextProvider");
  }
  return ctx;
}
