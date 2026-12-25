/**
 * Patio Daily Dose — High-FPS Clip Source Resolver & Motion Gate (v1.0)
 *
 * Solves choppy 3–5fps headless bot captures permanently:
 *   1. Priority 1: Fetches the creator's own native 30–60fps showcase MP4 directly from their
 *      original X/Twitter post via zero-key `api.fxtwitter.com/status/<id>` (with hero angles
 *      & native GPU smoothness), scanning candidate windows to skip title/menu intros and pick
 *      the highest-motion peak ~4.8s slice.
 *   2. Priority 2: Falls back to Patio's L4 GPU capture ONLY if it passes the hard automated
 *      `movingFps >= 18` frame-diff gate (`measureMovingFps`).
 *   3. Rejects any choppy/slideshow clip (`movingFps < 18`) so frozen frames never enter a Daily Dose master.
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";

export const MIN_MOVING_FPS = 18;

export function extractTweetIdFromUrl(rawUrl) {
  const m = String(rawUrl || "").match(/(?:x\.com|twitter\.com)\/[^/]+\/status\/(\d+)/i);
  return m ? m[1] : null;
}

/**
 * Probes exact video metadata via ffprobe.
 */
export function probeMediaInfo(filePath) {
  try {
    const raw = execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration:stream=codec_type,width,height,avg_frame_rate",
        "-of",
        "json",
        filePath,
      ],
      { encoding: "utf8", timeout: 15_000 }
    );
    const json = JSON.parse(raw);
    const streams = Array.isArray(json.streams) ? json.streams : [];
    const vs = streams.find((s) => s.codec_type === "video");
    const hasAudio = streams.some((s) => s.codec_type === "audio");
    const width = Number(vs?.width || 1280);
    const height = Number(vs?.height || 720);
    let nominalFps = 30;
    if (vs?.avg_frame_rate && vs.avg_frame_rate.includes("/")) {
      const [num, den] = vs.avg_frame_rate.split("/").map(Number);
      if (Number.isFinite(num) && Number.isFinite(den) && den > 0) {
        nominalFps = Math.round((num / den) * 100) / 100;
      }
    }
    return {
      durationSec: Number(json.format?.duration || 0),
      width,
      height,
      aspect: width / Math.max(1, height),
      nominalFps,
      hasAudio,
    };
  } catch {
    return { durationSec: 0, width: 1280, height: 720, aspect: 16 / 9, nominalFps: 30, hasAudio: false };
  }
}

/**
 * Hard automated moving-FPS detector (computes true non-frozen frames/sec via FFmpeg mpdecimate).
 * Used as a strict quality gate (`movingFps >= 18`) before any clip enters a Daily Dose video.
 */
export function measureMovingFps(filePath, { startSec = null, durationSec = null } = {}) {
  const empty = {
    ok: false,
    movingFps: 0,
    nominalFps: 0,
    totalFrames: 0,
    movingFrames: 0,
    frozenPct: 100,
    durationSec: 0,
  };
  if (!filePath || !fs.existsSync(filePath)) return empty;

  const info = probeMediaInfo(filePath);
  const clipDur = durationSec != null ? Math.min(durationSec, Math.max(0.1, info.durationSec - (startSec || 0))) : info.durationSec;
  if (clipDur <= 0.25) return empty;

  // Count total frames & non-duplicate moving frames using mpdecimate (scaled to 320px wide for ~0.2s speed)
  const trimArgs = [];
  if (startSec != null && startSec > 0) trimArgs.push("-ss", startSec.toFixed(2));
  if (durationSec != null && durationSec > 0) trimArgs.push("-t", durationSec.toFixed(2));

  const res = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "info",
      ...trimArgs,
      "-i",
      filePath,
      "-vf",
      "scale=320:-2,mpdecimate=hi=512:lo=256:frac=0.06,showinfo",
      "-an",
      "-f",
      "null",
      "-",
    ],
    { encoding: "utf8", timeout: 25_000, maxBuffer: 12 * 1024 * 1024 }
  );

  const stderr = String(res.stderr || "");
  const movingFrames = (stderr.match(/Parsed_showinfo[^\n]*\bn:\s*\d+/g) || []).length;
  const totalMatch = stderr.match(/frame=\s*(\d+)/g);
  const lastTotal = totalMatch ? Number(totalMatch[totalMatch.length - 1].replace(/[^\d]/g, "")) : movingFrames;
  const expectedTotal = Math.max(lastTotal, Math.round(clipDur * Math.min(60, Math.max(15, info.nominalFps || 30))));
  const movingFps = Math.round((movingFrames / clipDur) * 100) / 100;
  const frozenPct = expectedTotal > 0 ? Math.max(0, Math.round(((expectedTotal - movingFrames) / expectedTotal) * 1000) / 10) : 100;

  return {
    ok: movingFps >= MIN_MOVING_FPS,
    movingFps,
    nominalFps: info.nominalFps,
    totalFrames: expectedTotal,
    movingFrames,
    frozenPct,
    durationSec: Math.round(clipDur * 100) / 100,
  };
}

/**
 * Resolves a creator's native 30–60fps MP4 showcase video URL from their X/Twitter post
 * via zero-key `api.fxtwitter.com/status/<id>`.
 */
export async function resolveCreatorXVideoUrl(postUrl) {
  const tid = extractTweetIdFromUrl(postUrl);
  if (!tid) return null;
  try {
    const resp = await fetch(`https://api.fxtwitter.com/status/${tid}`, {
      headers: { "User-Agent": "PatioDailyDose/1.6 (+https://patio.sh)" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!resp.ok) return null;
    const json = await resp.json();
    const videos = json?.tweet?.media?.videos || json?.tweet?.quote?.media?.videos || [];
    if (!Array.isArray(videos) || !videos.length) return null;
    // Prefer crisp MP4 with >=720p and highest resolution/bitrate
    const mp4s = videos.filter((v) => v?.url && /\.mp4/i.test(v.url));
    const best = mp4s.sort((a, b) => (Number(b.width || 0) * Number(b.height || 0)) - (Number(a.width || 0) * Number(a.height || 0)))[0] || videos[0];
    if (!best?.url) return null;
    return {
      url: best.url,
      durationSec: Number(best.duration || 0),
      width: Number(best.width || 1280),
      height: Number(best.height || 720),
      tweetId: tid,
    };
  } catch {
    return null;
  }
}

/**
 * Picks the silkiest, highest-motion hero gameplay window from a creator's showcase video
 * (avoiding static title screens at 0:00 and fade-outs at the end) via fast HTTP-range FFmpeg seeks.
 */
export function extractPeakCreatorSlice({
  remoteUrl,
  durationSec,
  destPath,
  sliceSec = 4.6,
  preferredStartSec = null,
  minMovingFps = MIN_MOVING_FPS,
}) {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  const dur = Number(durationSec || 0);

  // Build 4 smart candidate start offsets spanning the prime hero body of the creator's demo
  const candidates = [];
  if (Number.isFinite(preferredStartSec) && preferredStartSec >= 0) {
    candidates.push(preferredStartSec);
  }
  if (dur > 20) {
    candidates.push(Math.round(dur * 0.22 * 10) / 10);
    candidates.push(Math.round(dur * 0.44 * 10) / 10);
    candidates.push(Math.round(dur * 0.64 * 10) / 10);
  } else if (dur > 8) {
    candidates.push(Math.round(dur * 0.20 * 10) / 10);
    candidates.push(Math.round(dur * 0.45 * 10) / 10);
  } else {
    candidates.push(0.4);
  }

  let bestResult = null;
  const tmpCandidates = [];

  try {
    for (let i = 0; i < candidates.length; i++) {
      const st = Math.max(0, candidates[i]);
      const tmpOut = `${destPath}.cand${i}.mp4`;
      tmpCandidates.push(tmpOut);
      const r = spawnSync(
        "ffmpeg",
        [
          "-y",
          "-hide_banner",
          "-loglevel",
          "error",
          "-ss",
          st.toFixed(2),
          "-t",
          sliceSec.toFixed(2),
          "-i",
          remoteUrl,
          "-vf",
          "scale='min(1920,iw)':-2,fps=30",
          "-c:v",
          "libx264",
          "-preset",
          "veryfast",
          "-crf",
          "18",
          "-pix_fmt",
          "yuv420p",
          "-c:a",
          "aac",
          "-b:a",
          "192k",
          "-ar",
          "48000",
          "-ac",
          "2",
          "-movflags",
          "+faststart",
          tmpOut,
        ],
        { encoding: "utf8", timeout: 45_000 }
      );
      if (r.status !== 0 || !fs.existsSync(tmpOut) || fs.statSync(tmpOut).size < 16_384) continue;

      const fpsStats = measureMovingFps(tmpOut);
      if (!bestResult || fpsStats.movingFps > bestResult.fpsStats.movingFps) {
        bestResult = { tmpOut, startSec: st, fpsStats };
      }
      // Early exit as soon as we hit silky >= 26 moving FPS!
      if (fpsStats.movingFps >= 26) break;
    }

    if (bestResult && bestResult.fpsStats.movingFps >= minMovingFps) {
      fs.renameSync(bestResult.tmpOut, destPath);
      return {
        ok: true,
        source: "creator-native-x",
        clipPath: destPath,
        startSec: bestResult.startSec,
        ...bestResult.fpsStats,
      };
    }

    return {
      ok: false,
      source: "creator-native-x",
      reason: bestResult ? `below-min-moving-fps:${bestResult.fpsStats.movingFps}` : "download-failed",
      movingFps: bestResult?.fpsStats?.movingFps || 0,
    };
  } finally {
    for (const f of tmpCandidates) {
      if (fs.existsSync(f)) {
        try {
          fs.unlinkSync(f);
        } catch {
          // ignore
        }
      }
    }
  }
}

/**
 * Resolves the highest-quality, guaranteed-smooth (`movingFps >= 18`) video source for a world:
 *   1. Creator's native 30–60fps showcase video from their X post (preferred!)
 *   2. Patio's L4 GPU capture fallback ONLY IF `movingFps >= 18`
 */
export async function resolveSmoothWorldClip(
  world,
  { destDir, fallbackClipPath = null, minMovingFps = MIN_MOVING_FPS, sliceSec = 4.6 } = {}
) {
  const slug = String(world?.slug || "world").toLowerCase();
  const creatorOut = path.join(destDir, `${slug}-creator-native.mp4`);

  // Priority 1: Reuse already-verified local creator native slice if present
  if (fs.existsSync(creatorOut) && fs.statSync(creatorOut).size > 16_384) {
    const stats = measureMovingFps(creatorOut);
    if (stats.movingFps >= minMovingFps) {
      return { ok: true, source: "creator-native-x-cached", clipPath: creatorOut, ...stats };
    }
  }

  // Priority 1b: Fetch creator's native showcase video from X post via api.fxtwitter.com
  const postUrl = world?.postUrl || world?.targetPostUrl || world?.originalPosts?.xPostUrl || "";
  if (postUrl) {
    const xVid = await resolveCreatorXVideoUrl(postUrl);
    if (xVid?.url) {
      const sliced = extractPeakCreatorSlice({
        remoteUrl: xVid.url,
        durationSec: xVid.durationSec,
        destPath: creatorOut,
        sliceSec,
        preferredStartSec: world?.creatorVideoStartSec ?? null,
        minMovingFps,
      });
      if (sliced.ok) {
        return { ...sliced, nativeVideoUrl: xVid.url, nativeResolution: `${xVid.width}x${xVid.height}` };
      }
    }
  }

  // Priority 2: Patio L4 GPU fallback capture — STRICTLY gated by movingFps >= 18!
  if (fallbackClipPath && fs.existsSync(fallbackClipPath)) {
    const l4Stats = measureMovingFps(fallbackClipPath);
    if (l4Stats.movingFps >= minMovingFps) {
      return { ok: true, source: "patio-l4-capture", clipPath: fallbackClipPath, ...l4Stats };
    }
    return {
      ok: false,
      source: "patio-l4-capture",
      rejectedLowFps: true,
      reason: `l4-capture-too-choppy:${l4Stats.movingFps}fps<${minMovingFps}fps`,
      clipPath: fallbackClipPath,
      ...l4Stats,
    };
  }

  return { ok: false, source: "none", reason: "no-clip-source", movingFps: 0 };
}
