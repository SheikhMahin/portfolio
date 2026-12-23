"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  Link2,
  Loader2,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useAudioEngine } from "@/components/AudioProvider";

interface AudioDeckProps {
  open: boolean;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "0:00";
  const s = Math.floor(sec);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${String(rem).padStart(2, "0")}`;
}

export function AudioDeck({ open, onClose, triggerRef }: AudioDeckProps) {
  const {
    audioEnabled,
    sourceMode,
    syncMode,
    playlistUrl,
    playlistTitle,
    tracks,
    currentIndex,
    isPlaying,
    isBuffering,
    isLoadingPlaylist,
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
    enableSynthMode,
    disableAllAudio,
    toggleLiveFft,
  } = useAudioEngine();

  const [tab, setTab] = useState<"youtube" | "synth">("youtube");
  const [urlInput, setUrlInput] = useState("");
  const panelRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLOListElement | null>(null);
  const activeTrackRef = useRef<HTMLLIElement | null>(null);
  const prevOpenRef = useRef(false);
  const prevPlaylistUrlRef = useRef(playlistUrl);

  useEffect(() => {
    const justOpened = open && !prevOpenRef.current;
    const urlChanged = playlistUrl !== prevPlaylistUrlRef.current;
    if (open && (justOpened || urlChanged)) {
      setUrlInput(playlistUrl);
    }
    prevOpenRef.current = open;
    prevPlaylistUrlRef.current = playlistUrl;
    if (open && tab === "youtube" && tracks.length === 0) {
      window.setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [open, playlistUrl, tab, tracks.length]);

  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    const el = activeTrackRef.current;
    if (!list || !el) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    const viewTop = list.scrollTop;
    const viewBottom = viewTop + list.clientHeight;
    const behavior: ScrollBehavior = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
      ? "auto"
      : "smooth";
    if (top < viewTop) {
      list.scrollTo({ top, behavior });
    } else if (bottom > viewBottom) {
      list.scrollTo({ top: bottom - list.clientHeight, behavior });
    }
  }, [currentIndex, open]);

  // Dismiss on Escape or click outside (playback continues uninterrupted!)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        triggerRef.current?.focus();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        panelRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      onClose();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [onClose, open, triggerRef]);

  const currentTrack = tracks[currentIndex] ?? null;

  const handleLoadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await loadYouTubeUrl(urlInput);
    if (ok) {
      setTab("youtube");
    }
  };

  const syncBadgeLabel =
    syncMode === "youtube-fft"
      ? "Live FFT Sync"
      : syncMode === "youtube-beat"
        ? "Beat Sync"
        : syncMode === "synth"
          ? "Ambient Synth"
          : "Standby";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          id="audio-deck-panel"
          data-audio-control="true"
          role="dialog"
          aria-label="Audio and YouTube playlist player"
          initial={{ opacity: 0, y: -10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="fixed right-3 top-[60px] z-50 flex max-h-[calc(100svh-76px)] w-[min(410px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-line bg-charcoal/95 text-bone shadow-[0_28px_90px_-20px_rgba(0,0,0,0.95)] backdrop-blur-2xl sm:right-8"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full transition-colors duration-300"
                style={{
                  backgroundColor: audioEnabled ? "var(--accent)" : "#3a3944",
                  boxShadow: audioEnabled ? "0 0 10px var(--accent)" : "none",
                }}
              />
              <h2 className="truncate font-display text-[15px] font-semibold tracking-tight">
                Sound &amp; Playlist
              </h2>
              <span
                className="shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide"
                style={{
                  borderColor: audioEnabled
                    ? "color-mix(in srgb, var(--accent) 55%, transparent)"
                    : "var(--color-line)",
                  color: audioEnabled ? "var(--accent)" : "var(--color-tape)",
                }}
              >
                {syncBadgeLabel}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close audio panel"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line text-tape transition-colors hover:border-bone/30 hover:text-bone"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Source switcher tabs */}
          <div
            role="tablist"
            aria-label="Audio source"
            className="grid grid-cols-2 gap-1 border-b border-line bg-obsidian/50 p-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "youtube"}
              onClick={() => setTab("youtube")}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-1.5 font-mono text-[11px] transition-colors ${
                tab === "youtube"
                  ? "bg-bone/10 text-bone"
                  : "text-tape hover:text-bone"
              }`}
            >
              <Music2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>YouTube Playlist</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "synth"}
              onClick={() => setTab("synth")}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-1.5 font-mono text-[11px] transition-colors ${
                tab === "synth"
                  ? "bg-bone/10 text-bone"
                  : "text-tape hover:text-bone"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ambient Synth</span>
            </button>
          </div>

          {/* Scrollable body */}
          <div className="flex-1 overflow-y-auto p-4">
            {tab === "youtube" ? (
              <div className="space-y-4">
                {/* Paste YouTube link form */}
                <form onSubmit={(e) => void handleLoadSubmit(e)} className="space-y-2">
                  <label
                    htmlFor="yt-playlist-url"
                    className="flex items-center justify-between gap-2 font-mono text-[10.5px] uppercase tracking-wider text-tape"
                  >
                    <span className="flex items-center gap-1.5">
                      <Link2 className="h-3 w-3" aria-hidden="true" />
                      <span>Paste playlist or song link</span>
                    </span>
                    {playlistTitle !== "Radiohead — Deep Space" && (
                      <button
                        type="button"
                        onClick={() => void resetToRadiohead()}
                        className="rounded-full border border-line px-2 py-0.5 text-[9.5px] text-bone/80 transition-colors hover:border-[var(--accent)] hover:text-bone"
                      >
                        Radiohead
                      </button>
                    )}
                  </label>

                  <div className="flex gap-2">
                    <input
                      ref={inputRef}
                      id="yt-playlist-url"
                      type="text"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      aria-invalid={error ? "true" : "false"}
                      aria-describedby={error ? "audio-deck-error" : undefined}
                      placeholder="https://youtube.com/playlist?list=..."
                      className="min-w-0 flex-1 rounded-xl border border-line bg-obsidian px-3 py-2 font-mono text-[12px] text-bone placeholder:text-tape/60 focus:border-[var(--accent)] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isLoadingPlaylist}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-bone px-4 py-2 font-mono text-[11px] font-medium text-obsidian transition-colors hover:bg-[var(--accent)] disabled:opacity-60"
                    >
                      {isLoadingPlaylist ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          <span>Loading</span>
                        </>
                      ) : (
                        <span>Load</span>
                      )}
                    </button>
                  </div>
                </form>

                {error && (
                  <p
                    id="audio-deck-error"
                    role="alert"
                    className="rounded-xl border border-crimson/40 bg-crimson/10 px-3 py-2 text-[12px] text-bone"
                  >
                    {error}
                  </p>
                )}

                {/* Now Playing + Transport */}
                {currentTrack ? (
                  <div className="space-y-3 rounded-xl border border-line bg-obsidian/70 p-3">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={currentTrack.thumbnail}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-12 w-12 shrink-0 rounded-lg border border-line object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-medium text-bone">
                          {currentTrack.title}
                        </p>
                        <p className="truncate font-mono text-[11px] text-tape">
                          {currentTrack.author} · {currentIndex + 1}/{tracks.length}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={clearPlaylist}
                        aria-label="Clear playlist"
                        title="Clear playlist"
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line text-tape transition-colors hover:border-crimson/50 hover:text-bone"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {/* Scrub bar */}
                    <div>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(1, duration || 1)}
                        step={1}
                        value={Math.min(currentTime, Math.max(1, duration || 1))}
                        onChange={(e) => seekTo(Number(e.target.value))}
                        aria-label="Seek track position"
                        className="h-1.5 w-full cursor-pointer accent-[var(--accent)]"
                      />
                      <div className="mt-1 flex justify-between font-mono text-[10px] text-tape tabular-nums">
                        <span>{formatTime(currentTime)}</span>
                        <span>{duration > 0 ? formatTime(duration) : currentTrack.duration || "--:--"}</span>
                      </div>
                    </div>

                    {/* Transport buttons + Volume */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void prevTrack()}
                          aria-label="Previous track"
                          className="grid h-8 w-8 place-items-center rounded-full border border-line text-bone/85 transition-colors hover:border-bone/40 hover:text-bone"
                        >
                          <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void togglePlayPause()}
                          aria-label={isPlaying ? "Pause song" : "Play song"}
                          className="grid h-9 w-9 place-items-center rounded-full text-obsidian transition-transform hover:scale-105"
                          style={{ backgroundColor: "var(--accent)" }}
                        >
                          {isBuffering ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : isPlaying ? (
                            <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                          ) : (
                            <Play className="h-4 w-4 translate-x-[1px] fill-current" aria-hidden="true" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void nextTrack()}
                          aria-label="Next track"
                          className="grid h-8 w-8 place-items-center rounded-full border border-line text-bone/85 transition-colors hover:border-bone/40 hover:text-bone"
                        >
                          <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setVolume(volume > 0 ? 0 : 80)}
                          aria-label={volume > 0 ? "Mute volume" : "Restore volume"}
                          className="text-tape hover:text-bone"
                        >
                          {volume === 0 ? (
                            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={volume}
                          onChange={(e) => setVolume(Number(e.target.value))}
                          aria-label="Volume"
                          className="h-1 w-20 cursor-pointer accent-[var(--accent)]"
                        />
                      </div>
                    </div>

                    {/* Visual sync mode row */}
                    <div className="flex items-center justify-between gap-2 border-t border-line/80 pt-2.5">
                      <span className="font-mono text-[10px] text-tape">
                        {liveFftActive
                          ? "Reading this tab's audio"
                          : "Following the song's tempo"}
                      </span>
                      {liveFftAvailable && (
                        <button
                          type="button"
                          onClick={() => void toggleLiveFft()}
                          aria-pressed={liveFftActive}
                          title="Optional: share this browser tab's audio for exact real-time frequency FFT capture"
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] transition-colors ${
                            liveFftActive
                              ? "border-[var(--accent)]/60 bg-[var(--accent)]/15 text-bone"
                              : "border-line bg-charcoal text-tape hover:border-bone/30 hover:text-bone"
                          }`}
                        >
                          <Activity className="h-3 w-3" aria-hidden="true" />
                          <span>{liveFftActive ? "FFT On" : "Live Tab FFT"}</span>
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-line bg-obsidian/40 px-4 py-5 text-center">
                    <p className="text-[13px] text-bone/85">
                      Paste any public or unlisted YouTube playlist link above.
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-tape">
                      Pick any song to play — the whole background moves with it.
                    </p>
                  </div>
                )}

                {/* Selectable playlist songs */}
                {tracks.length > 0 && (
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
                      <span className="truncate font-mono text-[10.5px] uppercase tracking-wider text-tape">
                        {playlistTitle || "Playlist"}
                      </span>
                      <span className="shrink-0 font-mono text-[10.5px] text-tape">
                        {tracks.length} {tracks.length === 1 ? "song" : "songs"}
                      </span>
                    </div>

                    <ol ref={listRef} className="relative max-h-[235px] space-y-1 overflow-y-auto pr-1">
                      {tracks.map((track, idx) => {
                        const isActive = idx === currentIndex;
                        const activePlaying = isActive && isPlaying && sourceMode === "youtube";
                        return (
                          <li
                            key={`${track.videoId}-${idx}`}
                            ref={isActive ? activeTrackRef : undefined}
                          >
                            <button
                              type="button"
                              onClick={() => void selectTrack(idx)}
                              aria-current={isActive ? "true" : undefined}
                              className={`group flex w-full items-center gap-2.5 rounded-xl border px-2 py-2 text-left transition-colors ${
                                isActive
                                  ? "border-[var(--accent)]/45 bg-[var(--accent)]/10"
                                  : "border-transparent hover:border-line hover:bg-bone/[0.03]"
                              }`}
                            >
                              <span
                                className="w-5 shrink-0 text-center font-mono text-[10.5px] tabular-nums"
                                style={{
                                  color: isActive ? "var(--accent)" : "var(--color-tape)",
                                }}
                              >
                                {activePlaying ? (
                                  <span className="eq inline-flex h-3 items-end gap-[2px]" data-on="true" aria-hidden="true">
                                    <span className="block w-[2px] rounded-full bg-[var(--accent)]" style={{ height: "10px" }} />
                                    <span className="block w-[2px] rounded-full bg-[var(--accent)]" style={{ height: "12px" }} />
                                    <span className="block w-[2px] rounded-full bg-[var(--accent)]" style={{ height: "8px" }} />
                                  </span>
                                ) : (
                                  String(idx + 1).padStart(2, "0")
                                )}
                              </span>

                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={track.thumbnail}
                                alt=""
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="h-9 w-9 shrink-0 rounded-md border border-line/80 object-cover"
                              />

                              <span className="min-w-0 flex-1">
                                <span
                                  className={`block truncate text-[12.5px] leading-snug ${
                                    isActive ? "font-medium text-bone" : "text-bone/85 group-hover:text-bone"
                                  }`}
                                >
                                  {track.title}
                                </span>
                                <span className="block truncate font-mono text-[10px] text-tape">
                                  {track.author}
                                </span>
                              </span>

                              {track.duration && (
                                <span className="shrink-0 font-mono text-[10px] text-tape tabular-nums">
                                  {track.duration}
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-[13.5px] leading-relaxed text-bone/80">
                  Built-in generative ambient pad (warm detuned sine/triangle
                  chords, tape delay, and filter sweep reacting to scroll depth)
                  plus harmonic UI chimes.
                </p>

                <div className="flex items-center gap-2.5">
                  {sourceMode === "synth" ? (
                    <button
                      type="button"
                      onClick={() => void disableAllAudio()}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-obsidian px-4 py-2.5 font-mono text-[12px] text-bone transition-colors hover:border-crimson/50"
                    >
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Turn ambient synth off</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void enableSynthMode()}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-bone px-4 py-2.5 font-mono text-[12px] font-medium text-obsidian transition-colors hover:bg-[var(--accent)]"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      <span>Play ambient synth</span>
                    </button>
                  )}
                </div>

                {tracks.length > 0 && (
                  <p className="font-mono text-[10.5px] text-tape">
                    Your loaded YouTube playlist ({tracks.length} songs) stays
                    saved in the YouTube tab.
                  </p>
                )}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
