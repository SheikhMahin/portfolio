import { NextRequest, NextResponse } from "next/server";
import { parseYouTubeInput, type YouTubeTrack } from "@/lib/youtube";

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Accept-Language": "en-US,en;q=0.9",
  Cookie: "CONSENT=YES+cb.20210328-17-p0.en+FX+667",
};

const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function extractInitialData(html: string): Record<string, unknown> | null {
  const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (!match) return null;
  try {
    return JSON.parse(match[1]) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function asObj(v: unknown): Record<string, unknown> | undefined {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : undefined;
}

function asArr(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

function asStr(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

function collectTracksFromInitialData(data: Record<string, unknown>): {
  playlistTitle?: string;
  tracks: YouTubeTrack[];
} {
  const metadata = asObj(data.metadata);
  const playlistMeta = asObj(metadata?.playlistMetadataRenderer);
  let playlistTitle = asStr(playlistMeta?.title);

  if (!playlistTitle) {
    const header = asObj(data.header);
    const pageHeader = asObj(asObj(header?.pageHeaderRenderer)?.content);
    const phvm = asObj(pageHeader?.pageHeaderViewModel);
    playlistTitle = asStr(
      asObj(asObj(asObj(phvm?.title)?.dynamicTextViewModel)?.text)?.content
    );
  }

  const seen = new Set<string>();
  const tracks: YouTubeTrack[] = [];

  const pushTrack = (
    videoId: string | undefined,
    title: string | undefined,
    author: string | undefined,
    duration: string | undefined
  ) => {
    if (!videoId || !VIDEO_ID_RE.test(videoId) || seen.has(videoId)) return;
    if (!title) return;
    seen.add(videoId);
    tracks.push({
      videoId,
      title,
      author: author || "YouTube",
      duration: duration || undefined,
      thumbnail: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
    });
  };

  const walk = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }

    const obj = node as Record<string, unknown>;

    // 1. Modern 2026 YouTube playlist layout (lockupViewModel)
    const lockup = asObj(obj.lockupViewModel);
    if (lockup) {
      const contentType = asStr(lockup.contentType);
      const videoId = asStr(lockup.contentId);
      if (
        videoId &&
        VIDEO_ID_RE.test(videoId) &&
        (!contentType || contentType.includes("VIDEO"))
      ) {
        const metaVm = asObj(asObj(lockup.metadata)?.lockupMetadataViewModel);
        const title = asStr(asObj(metaVm?.title)?.content);
        const rows = asArr(
          asObj(asObj(metaVm?.metadata)?.contentMetadataViewModel)?.metadataRows
        );
        const firstPart = asObj(asArr(asObj(rows[0])?.metadataParts)[0]);
        const author = asStr(asObj(firstPart?.text)?.content);

        const overlays = asArr(
          asObj(asObj(lockup.contentImage)?.thumbnailViewModel)?.overlays
        );
        let duration: string | undefined;
        for (const ov of overlays) {
          const badges = asArr(
            asObj(asObj(ov)?.thumbnailBottomOverlayViewModel)?.badges
          );
          const badgeText = asStr(
            asObj(asObj(badges[0])?.thumbnailBadgeViewModel)?.text
          );
          if (badgeText && /\d+:\d+/.test(badgeText)) {
            duration = badgeText;
            break;
          }
        }
        pushTrack(videoId, title, author, duration);
      }
    }

    // 2. Classic playlistVideoRenderer / playlistPanelVideoRenderer
    for (const key of ["playlistVideoRenderer", "playlistPanelVideoRenderer"]) {
      const renderer = asObj(obj[key]);
      if (renderer) {
        const videoId = asStr(renderer.videoId);
        const titleObj = asObj(renderer.title);
        const title =
          asStr(asObj(asArr(titleObj?.runs)[0])?.text) ||
          asStr(titleObj?.simpleText);
        const bylineObj = asObj(renderer.shortBylineText);
        const author =
          asStr(asObj(asArr(bylineObj?.runs)[0])?.text) ||
          asStr(bylineObj?.simpleText);
        const lengthObj = asObj(renderer.lengthText);
        const duration =
          asStr(lengthObj?.simpleText) ||
          asStr(asObj(asArr(lengthObj?.runs)[0])?.text);
        pushTrack(videoId, title, author, duration);
      }
    }

    for (const value of Object.values(obj)) {
      walk(value);
    }
  };

  walk(data);
  return { playlistTitle, tracks };
}

async function fetchRssPlaylist(playlistId: string): Promise<{
  playlistTitle?: string;
  tracks: YouTubeTrack[];
}> {
  const res = await fetch(
    `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(playlistId)}`,
    {
      headers: BROWSER_HEADERS,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    }
  );
  if (!res.ok) return { tracks: [] };
  const xml = await res.text();
  const titleMatch = xml.match(/<feed[\s\S]*?<title>([^<]+)<\/title>/);
  const playlistTitle = titleMatch ? decodeXmlEntities(titleMatch[1].trim()) : undefined;

  const tracks: YouTubeTrack[] = [];
  const seen = new Set<string>();
  const entryMatches = xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g);
  for (const m of entryMatches) {
    const block = m[1];
    const id = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1]?.trim();
    const rawTitle = block.match(/<title>([^<]+)<\/title>/)?.[1]?.trim();
    const rawAuthor = block.match(/<name>([^<]+)<\/name>/)?.[1]?.trim();
    if (!id || !VIDEO_ID_RE.test(id) || seen.has(id) || !rawTitle) continue;
    seen.add(id);
    tracks.push({
      videoId: id,
      title: decodeXmlEntities(rawTitle),
      author: rawAuthor ? decodeXmlEntities(rawAuthor) : "YouTube",
      thumbnail: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
    });
  }
  return { playlistTitle, tracks };
}

async function fetchSingleVideoOEmbed(videoId: string): Promise<YouTubeTrack | null> {
  const res = await fetch(
    `https://www.youtube.com/oembed?url=${encodeURIComponent(
      `https://www.youtube.com/watch?v=${videoId}`
    )}&format=json`,
    {
      headers: BROWSER_HEADERS,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    }
  );
  if (!res.ok) return null;
  const json = (await res.json()) as {
    title?: string;
    author_name?: string;
    thumbnail_url?: string;
  };
  if (!json.title) return null;
  return {
    videoId,
    title: json.title,
    author: json.author_name || "YouTube",
    thumbnail: json.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawUrl =
    searchParams.get("url") ||
    searchParams.get("list") ||
    searchParams.get("v") ||
    "";

  const parsed = parseYouTubeInput(rawUrl);
  if (!parsed) {
    return NextResponse.json(
      {
        error:
          "Please paste a valid YouTube playlist or video URL (for example, youtube.com/playlist?list=...).",
      },
      { status: 400 }
    );
  }

  const { playlistId, videoId, index } = parsed;
  let playlistTitle: string | undefined;
  let tracks: YouTubeTrack[] = [];

  try {
    // Strategy 1: Playlist page ytInitialData (handles up to 100 tracks with durations)
    if (playlistId) {
      const res = await fetch(
        `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}`,
        {
      headers: BROWSER_HEADERS,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    }
      );
      if (res.ok) {
        const html = await res.text();
        const data = extractInitialData(html);
        if (data) {
          const extracted = collectTracksFromInitialData(data);
          playlistTitle = extracted.playlistTitle;
          tracks = extracted.tracks;
        }
      }
    }

    // Strategy 2: Watch page with &list= (handles YouTube Mix RD... playlists)
    if (tracks.length === 0 && playlistId && videoId) {
      const res = await fetch(
        `https://www.youtube.com/watch?v=${encodeURIComponent(
          videoId
        )}&list=${encodeURIComponent(playlistId)}`,
        {
      headers: BROWSER_HEADERS,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    }
      );
      if (res.ok) {
        const html = await res.text();
        const data = extractInitialData(html);
        if (data) {
          const extracted = collectTracksFromInitialData(data);
          if (!playlistTitle) playlistTitle = extracted.playlistTitle;
          tracks = extracted.tracks;
        }
      }
    }

    // Strategy 3: YouTube Atom RSS feed fallback
    if (tracks.length === 0 && playlistId) {
      const rss = await fetchRssPlaylist(playlistId);
      if (!playlistTitle) playlistTitle = rss.playlistTitle;
      tracks = rss.tracks;
    }

    // Strategy 4: Single video oEmbed fallback
    if (tracks.length === 0 && videoId) {
      const single = await fetchSingleVideoOEmbed(videoId);
      if (single) {
        playlistTitle = playlistTitle || single.title;
        tracks = [single];
      }
    }

    if (tracks.length === 0) {
      return NextResponse.json(
        {
          error:
            "Could not load songs from that link. Make sure the playlist is Public or Unlisted (not Private).",
        },
        { status: 404 }
      );
    }

    const initialVideoId =
      videoId ??
      (index !== undefined && index >= 0 && index < tracks.length
        ? tracks[index].videoId
        : tracks[0].videoId);

    return NextResponse.json(
      {
        playlistId: playlistId ?? null,
        playlistTitle: playlistTitle || (playlistId ? "YouTube Playlist" : tracks[0].title),
        initialVideoId,
        tracks,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        error: "Unable to reach YouTube right now. Please try again in a moment.",
      },
      { status: 502 }
    );
  }
}
