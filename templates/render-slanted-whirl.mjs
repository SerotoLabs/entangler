#!/usr/bin/env node
/**
 * Patio Daily Dose — Slanted Whirl Subdivision WebGL2 Video Renderer (v1.0)
 *
 * Pure-video visual grammar inspired by Shadertoy "Slanted Whirl Subdivision" (7c2yzy):
 *   1. Opening Hook (0.0s–1.1s, zero text): Living slanted-whirl (~7.2°) rectangular subdivision
 *      mosaic with all N worlds moving simultaneously -> whirl-straighten dive into World #1 fullscreen.
 *   2. Steady Fullscreen Gameplay (~3.15–3.4s/world) + ~0.45s Whirl Transitions:
 *      Minimal stacked bottom Title + Author and separated `patio.sh/w/<slug>` pill; zero tilt/wobble
 *      during gameplay; 0.45s pull-out -> slanted mosaic diagonal whirl-shift -> dive into next world.
 *   3. Signature Ending (~2.4s): Pull final world back into living slanted mosaic -> smoothly
 *      contract & straighten mosaic grid lines into Patio's canonical circle-grid mark
 *      (r=9.2, grid lines 9.1/14.9 in 24x24 viewBox) + `patio.sh` + `Your own Verse Jumper`.
 *
 * Usage:
 *   node tools/daily-dose-renderer/render-slanted-whirl.mjs \
 *     --packet out/daily-drops/2026-12-25-ep003/daily-dose-packet.json \
 *     --aspect 9x16 \
 *     --out out/daily-drops/2026-12-25-ep003/slanted-whirl-9x16.mp4
 */

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const FRAG_PATH = path.join(__dirname, "slanted-whirl.frag.glsl");
const TEMPLATE_HTML_PATH = path.join(__dirname, "template.html");

export const SLANTED_WHIRL_DEFAULTS = {
  fps: 30,
  openingSec: 1.1,
  transitionSec: 0.45,
  endingSec: 2.4,
  slantDeg: 7.2,
  steadySec7Worlds: 3.15, // 1.1 + 7*3.15 + 6*0.45 + 2.4 = 28.25s (~25-28s target)
  steadySec5Worlds: 3.4,  // 1.1 + 5*3.40 + 4*0.45 + 2.4 = 22.30s
};

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutQuint = (t) => 1 - Math.pow(1 - clamp01(t), 5);
const easeInCubic = (t) => {
  const c = clamp01(t);
  return c * c * c;
};
const easeInOutQuart = (t) => {
  const c = clamp01(t);
  return c < 0.5 ? 8 * c * c * c * c : 1 - Math.pow(-2 * c + 2, 4) / 2;
};

/**
 * Computes the complete declarative Slanted Whirl timeline spec for N worlds.
 * Shared between our WebGL2 renderer and SerotoLabs/entangler (`templates/slanted-whirl-spec.json`).
 */
export function buildSlantedWhirlTimelineSpec(worlds, opts = {}) {
  const fps = Number(opts.fps || SLANTED_WHIRL_DEFAULTS.fps);
  const openingSec = Number(opts.openingSec ?? SLANTED_WHIRL_DEFAULTS.openingSec);
  const transitionSec = Number(opts.transitionSec ?? SLANTED_WHIRL_DEFAULTS.transitionSec);
  const endingSec = Number(opts.endingSec ?? SLANTED_WHIRL_DEFAULTS.endingSec);
  const slantDeg = Number(opts.slantDeg ?? SLANTED_WHIRL_DEFAULTS.slantDeg);
  const n = Math.max(1, worlds.length);

  const defaultSteady =
    opts.steadySec != null
      ? Number(opts.steadySec)
      : n >= 7
        ? SLANTED_WHIRL_DEFAULTS.steadySec7Worlds
        : SLANTED_WHIRL_DEFAULTS.steadySec5Worlds;

  const segments = [];
  let cursor = openingSec;

  for (let i = 0; i < n; i++) {
    const w = worlds[i];
    const edl = w.editSuggestion || null;
    const clipStartSec = Number.isFinite(edl?.bestStartSec) ? Math.max(0, edl.bestStartSec) : 0;
    const edlDur =
      Number.isFinite(edl?.bestEndSec) && Number.isFinite(edl?.bestStartSec) && edl.bestEndSec > edl.bestStartSec
        ? edl.bestEndSec - edl.bestStartSec
        : null;
    // Keep steady fullscreen hold tight (3.0–3.5s) while respecting Gemini EDL pacing
    const steadySec =
      opts.steadySec != null
        ? Number(opts.steadySec)
        : edlDur != null
          ? Math.max(3.0, Math.min(3.5, Math.round((edlDur - 0.25) * 100) / 100))
          : defaultSteady;

    const startSec = Math.round(cursor * 1000) / 1000;
    const endSec = Math.round((cursor + steadySec) * 1000) / 1000;
    const transitionOutEndSec =
      i < n - 1 ? Math.round((endSec + transitionSec) * 1000) / 1000 : null;

    segments.push({
      index: i,
      slug: w.slug,
      title: w.title || w.slug,
      author: w.creator || w.author || "",
      patioUrl: w.patioUrl || `https://patio.sh/w/${w.slug}`,
      motionDirection: edl?.motionDirection || "forward-zoom",
      clipStartSec,
      steadyStartSec: startSec,
      steadyEndSec: endSec,
      steadyDurationSec: steadySec,
      transitionOutEndSec,
    });
    cursor = transitionOutEndSec ?? endSec;
  }

  const endingStartSec = Math.round(cursor * 1000) / 1000;
  const totalSec = Math.round((endingStartSec + endingSec) * 1000) / 1000;
  const totalFrames = Math.ceil(totalSec * fps);

  return {
    templateVersion: "slanted-whirl-v1",
    inspiration: "Shadertoy 7c2yzy (Slanted Whirl Subdivision)",
    fps,
    slantDeg,
    openingSec,
    transitionSec,
    endingSec,
    endingStartSec,
    totalSec,
    totalFrames,
    logoGeometry: {
      viewBox: "0 0 24 24",
      background: "#060911",
      circle: { cx: 12, cy: 12, r: 9.2, strokeWidth: 1.75 },
      gridLines: { x: [9.1, 14.9], y: [9.1, 14.9], strokeWidth: 1.6 },
      wordmark: "patio.sh",
      tagline: "Your own Verse Jumper",
    },
    segments,
  };
}

function getTransitionShiftVector(motionDirection, segIdx) {
  const dir = String(motionDirection || "").toLowerCase();
  if (dir === "pan-left") return [-0.72, 0.24];
  if (dir === "pan-right") return [0.72, -0.22];
  if (dir === "dive") return [0.34, -0.68];
  if (dir === "orbit") return segIdx % 2 === 0 ? [0.58, 0.44] : [-0.58, -0.44];
  // Default alternating crisp diagonal whirl vectors
  const presets = [
    [0.64, 0.36],
    [-0.56, 0.48],
    [0.52, -0.44],
    [-0.62, -0.34],
  ];
  return presets[segIdx % presets.length];
}

/**
 * Evaluates exact deterministic shader uniforms & HUD state at timeline time `t`.
 */
export function evaluateFrameState(spec, t, { isVertical = true } = {}) {
  const slantRad = (spec.slantDeg * Math.PI) / 180;
  const segs = spec.segments;
  const n = segs.length;

  // Focus tile center inside cell (0,0) Level-2 center core in plane coordinates:
  // cellScale is 1.12 (9:16) or 1.38 (16:9); center of unit cell (0,0) is (0.5, 0.5)
  const cellScale = isVertical ? 1.12 : 1.38;
  const heroCenter = 0.5 * cellScale;
  const zoomMosaic = isVertical ? 0.92 : 0.96;
  const zoomFull = isVertical ? 3.55 : 3.25;

  const state = {
    time: t,
    camX: heroCenter,
    camY: heroCenter,
    camZoom: zoomMosaic,
    camAngle: slantRad,
    whirlTwist: 0,
    fullscreenBlend: 0,
    activeWorld: 0,
    hudAlpha: 0,
    worldMeta: null,
    logoMorph: 0,
    logoFade: 0,
    logoScale: isVertical ? 0.17 : 0.155,
    logoCenterX: 0,
    logoCenterY: isVertical ? 0.095 : 0.085,
    outroTextAlpha: 0,
    phase: "opening",
  };

  // 1) Opening Hook (0.0s -> openingSec, ZERO text): living slanted mosaic -> whirl-straighten dive into World #1
  if (t < spec.openingSec) {
    const u = clamp01(t / spec.openingSec);
    const diveStart = 0.54;
    if (u < diveStart) {
      const p = u / diveStart;
      state.phase = "opening-mosaic";
      state.activeWorld = 0;
      state.camX = heroCenter + lerp(-0.28, -0.06, easeInOutCubic(p));
      state.camY = heroCenter + lerp(-0.18, -0.04, easeInOutCubic(p));
      state.camZoom = lerp(zoomMosaic * 0.88, zoomMosaic * 1.06, easeInOutCubic(p));
      state.camAngle = slantRad * lerp(1.12, 1.0, p);
      state.whirlTwist = 0.05 * Math.sin(p * Math.PI);
      state.fullscreenBlend = 0;
    } else {
      const p = clamp01((u - diveStart) / (1 - diveStart));
      const e = easeInOutQuart(p);
      state.phase = "opening-dive";
      state.activeWorld = 0;
      state.camX = lerp(heroCenter - 0.06, heroCenter, e);
      state.camY = lerp(heroCenter - 0.04, heroCenter, e);
      state.camZoom = lerp(zoomMosaic * 1.06, zoomFull, e);
      state.camAngle = lerp(slantRad, 0, e);
      state.whirlTwist = 0.19 * Math.sin(p * Math.PI);
      state.fullscreenBlend = e;
    }
    return state;
  }

  // 2) World steady holds & ~0.45s world-to-world slanted whirl transitions
  for (let i = 0; i < n; i++) {
    const s = segs[i];
    if (t >= s.steadyStartSec && t < s.steadyEndSec) {
      const localT = t - s.steadyStartSec;
      const remT = s.steadyEndSec - t;
      const hudIn = clamp01((localT - 0.08) / 0.22);
      const hudOut = clamp01((remT - 0.06) / 0.18);
      state.phase = `world-${i + 1}-steady`;
      state.activeWorld = i;
      state.camX = heroCenter;
      state.camY = heroCenter;
      state.camZoom = zoomFull;
      state.camAngle = 0;
      state.whirlTwist = 0;
      state.fullscreenBlend = 1;
      state.hudAlpha = easeInOutCubic(Math.min(hudIn, hudOut));
      state.worldMeta = {
        slug: s.slug,
        title: s.title,
        author: s.author,
        indexLabel: `${String(i + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`,
      };
      return state;
    }

    if (s.transitionOutEndSec != null && t >= s.steadyEndSec && t < s.transitionOutEndSec) {
      const u = clamp01((t - s.steadyEndSec) / Math.max(0.01, s.transitionOutEndSec - s.steadyEndSec));
      const [dx, dy] = getTransitionShiftVector(s.motionDirection, i);
      const twistSign = i % 2 === 0 ? 1 : -1;

      if (u < 0.36) {
        // Jump-out: shrink + tilt into living slanted whirl mosaic
        const p = easeOutQuint(u / 0.36);
        state.phase = `trans-${i + 1}-out`;
        state.activeWorld = i;
        state.camZoom = lerp(zoomFull, zoomMosaic * 1.02, p);
        state.camAngle = lerp(0, slantRad, p);
        state.camX = heroCenter + dx * 0.24 * p;
        state.camY = heroCenter + dy * 0.24 * p;
        state.whirlTwist = twistSign * 0.18 * Math.sin(p * Math.PI);
        state.fullscreenBlend = 1 - p;
      } else if (u < 0.64) {
        // Diagonal whirl-shift across living slanted mosaic tiles + active world swap at midpoint
        const p = easeInOutCubic((u - 0.36) / 0.28);
        state.phase = `trans-${i + 1}-whirl`;
        state.activeWorld = p < 0.5 ? i : Math.min(n - 1, i + 1);
        const shiftOffset = p < 0.5 ? lerp(0.24, 0.58, p * 2) : lerp(-0.58, -0.24, (p - 0.5) * 2);
        state.camZoom = zoomMosaic * (0.94 + 0.08 * Math.abs(p - 0.5) * 2);
        state.camAngle = slantRad * (1.0 + 0.24 * Math.sin(p * Math.PI));
        state.camX = heroCenter + dx * shiftOffset;
        state.camY = heroCenter + dy * shiftOffset;
        state.whirlTwist = twistSign * 0.24 * Math.sin(p * Math.PI);
        state.fullscreenBlend = 0;
      } else {
        // Jump-in: whirl-straighten + expand cleanly into next world fullscreen
        const p = easeInOutQuart((u - 0.64) / 0.36);
        state.phase = `trans-${i + 1}-in`;
        state.activeWorld = Math.min(n - 1, i + 1);
        state.camZoom = lerp(zoomMosaic * 1.02, zoomFull, p);
        state.camAngle = lerp(slantRad, 0, p);
        state.camX = heroCenter - dx * 0.24 * (1 - p);
        state.camY = heroCenter - dy * 0.24 * (1 - p);
        state.whirlTwist = -twistSign * 0.16 * Math.sin(p * Math.PI);
        state.fullscreenBlend = p;
      }
      return state;
    }
  }

  // 3) Signature Ending (~2.4s): pull World #N back into slanted mosaic -> morph grid into canonical Patio circle-grid logo
  const endT = Math.max(0, t - spec.endingStartSec);
  const pullDur = 0.65;
  const morphDur = 0.80;

  state.activeWorld = n - 1;
  if (endT < pullDur) {
    const p = easeOutQuint(endT / pullDur);
    state.phase = "ending-pullout";
    state.camZoom = lerp(zoomFull, zoomMosaic * 0.94, p);
    state.camAngle = lerp(0, slantRad, p);
    state.camX = heroCenter + lerp(0, 0.06, p);
    state.camY = heroCenter + lerp(0, -0.05, p);
    state.whirlTwist = 0.14 * Math.sin(p * Math.PI);
    state.fullscreenBlend = 1 - p;
  } else if (endT < pullDur + morphDur) {
    const p = easeInOutQuart((endT - pullDur) / morphDur);
    state.phase = "ending-logo-morph";
    state.camZoom = lerp(zoomMosaic * 0.94, zoomMosaic * 0.72, p);
    state.camAngle = lerp(slantRad, 0, p);
    state.camX = heroCenter + lerp(0.06, 0, p);
    state.camY = heroCenter + lerp(-0.05, 0, p);
    state.whirlTwist = -0.10 * Math.sin(p * Math.PI);
    state.fullscreenBlend = 0;
    state.logoMorph = p;
    state.logoFade = easeInCubic(p);
    state.outroTextAlpha = clamp01((p - 0.85) / 0.15) * 0.35;
  } else {
    const holdP = clamp01((endT - pullDur - morphDur) / Math.max(0.1, spec.endingSec - pullDur - morphDur));
    state.phase = "ending-hold";
    state.camZoom = zoomMosaic * 0.72;
    state.camAngle = 0;
    state.fullscreenBlend = 0;
    state.logoMorph = 1;
    state.logoFade = 1;
    state.outroTextAlpha = easeOutQuint(clamp01(0.35 + holdP * 2.2));
  }
  return state;
}

function probeVideoInfo(filePath) {
  try {
    const raw = execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration:stream=codec_type,width,height",
        "-of",
        "json",
        filePath,
      ],
      { encoding: "utf8", timeout: 10_000 }
    );
    const json = JSON.parse(raw);
    const streams = Array.isArray(json.streams) ? json.streams : [];
    const vStream = streams.find((s) => s.codec_type === "video");
    const hasAudio = streams.some((s) => s.codec_type === "audio");
    const w = Number(vStream?.width || 1280);
    const h = Number(vStream?.height || 720);
    return {
      durationSec: Number(json.format?.duration || 6),
      width: w,
      height: h,
      aspect: w / Math.max(1, h),
      hasAudio,
    };
  } catch {
    return { durationSec: 6, width: 1280, height: 720, aspect: 16 / 9, hasAudio: false };
  }
}

async function loadPlaywrightChromium() {
  const candidates = [
    path.join(ROOT, "tools/redteam-playtest/node_modules/playwright-core/index.mjs"),
    path.join(ROOT, "tools/redteam-playtest/node_modules/playwright-core/index.js"),
    path.join(ROOT, "node_modules/playwright-core/index.js"),
  ];
  let pw = null;
  for (const c of candidates) {
    if (fs.existsSync(c)) {
      pw = await import(pathToFileURL(c).href);
      break;
    }
  }
  if (!pw) {
    pw = await import("playwright-core").catch(() => import("playwright"));
  }
  const chromium = pw.chromium || pw.default?.chromium;
  if (!chromium) throw new Error("Playwright chromium launcher not found");

  const execCandidates = [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter((p) => p && fs.existsSync(p));

  const launchOpts = {
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--use-gl=angle",
      "--enable-webgl",
      "--enable-webgl2",
      "--ignore-gpu-blocklist",
      "--enable-unsafe-swiftshader",
    ],
  };
  const bundledPath = typeof chromium.executablePath === "function" ? chromium.executablePath() : "";
  const hasBundled = Boolean(bundledPath && fs.existsSync(bundledPath));
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    launchOpts.executablePath = process.env.CHROME_PATH;
  } else if (!hasBundled && execCandidates.length > 0) {
    launchOpts.executablePath = execCandidates[0];
  }
  return chromium.launch(launchOpts);
}

function probeLeadingBlackSec(filePath) {
  try {
    // Use spawnSync-equivalent via execFileSync with shell-free stderr capture via node child_process
    const res = execFileSync(
      "sh",
      ["-c", 'ffmpeg -hide_banner -i "$1" -t 1.6 -vf "blackdetect=d=0.04:pix_th=0.10" -an -f null - 2>&1', "--", filePath],
      { encoding: "utf8", timeout: 10_000 }
    );
    const m = res.match(/black_start:([0-9.]+)\s+black_end:([0-9.]+)/);
    if (m && Number(m[1]) <= 0.2) {
      return Math.min(1.25, Number(m[2]) + 0.08);
    }
  } catch {
    // ignore
  }
  return 0;
}

/**
 * Pre-extracts trimmed JPEG frame sequences for each world clip via FFmpeg
 * so the WebGL2 renderer runs 100% deterministically with zero <video> seek lag.
 */
function extractWorldFrames(worlds, spec, tmpRoot, { fps = 30, targetWidth = 1080, targetHeight = 1920 } = {}) {
  const frameDirs = [];
  const frameCounts = [];
  const aspects = [];

  for (let i = 0; i < worlds.length; i++) {
    const w = worlds[i];
    const seg = spec.segments[i];
    const info = probeVideoInfo(w.clipPath);
    aspects.push(info.aspect);

    const dir = path.join(tmpRoot, `w-${i}`);
    fs.mkdirSync(dir, { recursive: true });

    let startSec = Number(seg.clipStartSec || 0);
    if (startSec <= 0.05) {
      const skipBlack = probeLeadingBlackSec(w.clipPath);
      if (skipBlack > 0 && info.durationSec - skipBlack >= 1.5) {
        startSec = skipBlack;
        seg.clipStartSec = Math.round(startSec * 100) / 100;
      }
    }

    // Extract enough frames to cover opening + steady hold + transitions + ending (~5.0s cap)
    const wantDur = Math.min(info.durationSec - startSec, Math.max(4.6, seg.steadyDurationSec + 1.4));
    const safeStart = Math.max(0, Math.min(Math.max(0, info.durationSec - 1.5), startSec));

    // Preserve source aspect ratio while bounding max dimension for ultra-fast GPU upload
    const maxEdge = Math.max(targetWidth, targetHeight);
    const scaleFilter =
      info.width >= info.height
        ? `scale='min(${maxEdge},iw)':-2`
        : `scale=-2:'min(${maxEdge},ih)'`;

    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-ss",
        safeStart.toFixed(2),
        "-t",
        Math.max(1.2, wantDur).toFixed(2),
        "-i",
        w.clipPath,
        "-vf",
        `fps=${fps},${scaleFilter}`,
        "-q:v",
        "3",
        path.join(dir, "%04d.jpg"),
      ],
      { stdio: "pipe", timeout: 60_000 }
    );

    const files = fs.readdirSync(dir).filter((f) => f.endsWith(".jpg")).sort();
    frameDirs.push(dir);
    frameCounts.push(Math.max(1, files.length));
  }

  return { frameDirs, frameCounts, aspects };
}

function startStaticFrameServer(tmpRoot) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || "/").split("?")[0];
      if (urlPath === "/template.html") {
        const html = fs.readFileSync(TEMPLATE_HTML_PATH, "utf8");
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        return res.end(html);
      }
      const rel = urlPath.replace(/^\/+/, "");
      const full = path.resolve(tmpRoot, rel);
      if (!full.startsWith(tmpRoot + path.sep) || !fs.existsSync(full)) {
        res.writeHead(404);
        return res.end("not found");
      }
      res.writeHead(200, { "content-type": "image/jpeg", "cache-control": "public, max-age=3600" });
      fs.createReadStream(full).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

function muxAudioTrack(worlds, spec, rawVideoPath, outPath) {
  const inputs = ["-i", rawVideoPath];
  const filterParts = [];
  const mixInputs = [];
  let audioInputIdx = 1;

  for (let i = 0; i < worlds.length; i++) {
    const w = worlds[i];
    const seg = spec.segments[i];
    const info = probeVideoInfo(w.clipPath);
    if (!info.hasAudio) continue;

    const clipStart = Math.max(0, Math.min(Math.max(0, info.durationSec - 1.5), seg.clipStartSec || 0));
    const segDur = Math.min(info.durationSec - clipStart, seg.steadyDurationSec + 0.35);
    if (segDur < 0.3) continue;

    inputs.push("-ss", clipStart.toFixed(2), "-t", segDur.toFixed(2), "-i", w.clipPath);
    const delayMs = Math.max(0, Math.round((seg.steadyStartSec - 0.12) * 1000));
    const fadeOut = Math.max(0.1, segDur - 0.22).toFixed(2);
    filterParts.push(
      `[${audioInputIdx}:a]aresample=48000,aformat=channel_layouts=stereo,afade=t=in:st=0:d=0.18,afade=t=out:st=${fadeOut}:d=0.22,adelay=${delayMs}|${delayMs}[a${i}]`
    );
    mixInputs.push(`[a${i}]`);
    audioInputIdx += 1;
  }

  // Always add silent stereo bed spanning exact video duration so AAC track is continuous & clean
  inputs.push("-f", "lavfi", "-t", spec.totalSec.toFixed(2), "-i", "anullsrc=channel_layout=stereo:sample_rate=48000");
  const silenceIdx = audioInputIdx;
  mixInputs.push(`[${silenceIdx}:a]`);

  const filterGraph =
    filterParts.length > 0
      ? `${filterParts.join(";")};${mixInputs.join("")}amix=inputs=${mixInputs.length}:duration=longest:normalize=0,alimiter=limit=0.95[aout]`
      : `[${silenceIdx}:a]anull[aout]`;

  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-hide_banner",
      "-loglevel",
      "error",
      ...inputs,
      "-filter_complex",
      filterGraph,
      "-map",
      "0:v:0",
      "-map",
      "[aout]",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-ar",
      "48000",
      "-ac",
      "2",
      "-shortest",
      "-movflags",
      "+faststart",
      outPath,
    ],
    { stdio: "pipe", timeout: 120_000 }
  );
}

/**
 * Renders a complete Slanted Whirl Subdivision Daily Dose MP4 (9:16 or 16:9).
 */
export async function renderSlantedWhirlEpisode({
  worlds,
  outPath,
  aspect = "9x16",
  fps = 30,
  steadySec = null,
  savePreviewFramesDir = null,
  previewOnly = false,
} = {}) {
  const validWorlds = (worlds || []).filter((w) => w && w.clipPath && fs.existsSync(w.clipPath)).slice(0, 8);
  if (!validWorlds.length) {
    throw new Error("No valid world MP4 clips supplied to renderSlantedWhirlEpisode");
  }

  const isVertical = aspect === "9x16";
  const width = isVertical ? 1080 : 1280;
  const height = isVertical ? 1920 : 720;
  const spec = buildSlantedWhirlTimelineSpec(validWorlds, { fps, steadySec });
  const fragSrc = fs.readFileSync(FRAG_PATH, "utf8");

  const absOut = outPath ? path.resolve(outPath) : null;
  if (absOut && !previewOnly) fs.mkdirSync(path.dirname(absOut), { recursive: true });
  if (savePreviewFramesDir) fs.mkdirSync(savePreviewFramesDir, { recursive: true });

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "patio-slanted-whirl-"));
  const rawVideoPath = path.join(tmpRoot, "video-only.mp4");

  let server = null;
  let browser = null;
  const tStart = Date.now();

  try {
    const { frameCounts, aspects } = extractWorldFrames(validWorlds, spec, tmpRoot, {
      fps,
      targetWidth: width,
      targetHeight: height,
    });

    const srv = await startStaticFrameServer(tmpRoot);
    server = srv.server;
    const baseUrl = `http://127.0.0.1:${srv.port}`;

    browser = await loadPlaywrightChromium();
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(`${baseUrl}/template.html`, { waitUntil: "load" });
    const initInfo = await page.evaluate(
      (args) => window.initRenderer(args),
      { width, height, fragSrc, worldCount: validWorlds.length, aspects }
    );

    const previewTargetTimes = savePreviewFramesDir
      ? [
          { name: "01-opening-mosaic.jpg", sec: 0.25 },
          { name: "02-opening-dive.jpg", sec: 0.85 },
          { name: "03-world1-steady.jpg", sec: spec.segments[0].steadyStartSec + 1.0 },
          ...(spec.segments.length > 1
            ? [
                {
                  name: "04-transition-whirl.jpg",
                  sec: spec.segments[0].steadyEndSec + spec.transitionSec * 0.48,
                },
              ]
            : []),
          { name: "05-ending-pullout.jpg", sec: spec.endingStartSec + 0.48 },
          { name: "06-ending-logo-morph.jpg", sec: spec.endingStartSec + 1.12 },
          { name: "07-ending-lockup.jpg", sec: spec.totalSec - 0.25 },
        ]
      : [];

    const renderSingleTime = async (t) => {
      const st = evaluateFrameState(spec, t, { isVertical });
      const frameUrls = new Array(validWorlds.length).fill(null);
      const isPureFullscreen = st.fullscreenBlend >= 0.999 && st.logoMorph <= 0.001;
      for (let wi = 0; wi < validWorlds.length; wi++) {
        if (isPureFullscreen && wi !== st.activeWorld) continue;
        const seg = spec.segments[wi];
        let localSec;
        if (wi === st.activeWorld && t >= seg.steadyStartSec - 0.5) {
          localSec = Math.max(0, t - (seg.steadyStartSec - 0.3));
        } else {
          localSec = (t + wi * 0.45) % Math.max(1.0, frameCounts[wi] / fps);
        }
        const fIdx = (Math.floor(localSec * fps) % frameCounts[wi]) + 1;
        frameUrls[wi] = `${baseUrl}/w-${wi}/${String(fIdx).padStart(4, "0")}.jpg`;
      }
      const b64 = await page.evaluate((payload) => window.renderFrame(payload), { ...st, frameUrls });
      return Buffer.from(b64, "base64");
    };

    if (previewOnly && savePreviewFramesDir) {
      for (const pt of previewTargetTimes) {
        const jpgBuf = await renderSingleTime(pt.sec);
        fs.writeFileSync(path.join(savePreviewFramesDir, pt.name), jpgBuf);
      }
      return {
        ok: true,
        previewOnly: true,
        aspect,
        resolution: `${width}x${height}`,
        totalSec: spec.totalSec,
        previewFramesDir: savePreviewFramesDir,
        renderSec: Math.round(((Date.now() - tStart) / 1000) * 10) / 10,
      };
    }

    // Pipe rendered JPEG frames straight into FFmpeg H.264 encoder
    const ff = spawn(
      "ffmpeg",
      [
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-vcodec",
        "mjpeg",
        "-framerate",
        String(fps),
        "-i",
        "pipe:0",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        isVertical ? "18" : "17",
        "-pix_fmt",
        "yuv420p",
        "-r",
        String(fps),
        "-vsync",
        "cfr",
        "-movflags",
        "+faststart",
        rawVideoPath,
      ],
      { stdio: ["pipe", "ignore", "pipe"] }
    );
    let ffErr = "";
    ff.stderr.on("data", (d) => {
      ffErr += d.toString().slice(0, 400);
    });

    const savedPreviews = new Set();

    for (let f = 0; f < spec.totalFrames; f++) {
      const t = f / fps;
      const jpgBuf = await renderSingleTime(t);

      if (!ff.stdin.write(jpgBuf)) {
        await new Promise((r) => ff.stdin.once("drain", r));
      }

      if (savePreviewFramesDir) {
        for (const pt of previewTargetTimes) {
          if (!savedPreviews.has(pt.name) && t >= pt.sec) {
            savedPreviews.add(pt.name);
            fs.writeFileSync(path.join(savePreviewFramesDir, pt.name), jpgBuf);
          }
        }
      }
    }

    const ffCode = await new Promise((resolve) => {
      ff.once("close", resolve);
      ff.stdin.end();
    });
    if (ffCode !== 0 || !fs.existsSync(rawVideoPath)) {
      throw new Error(`FFmpeg video encode failed (code=${ffCode}): ${ffErr}`);
    }

    muxAudioTrack(validWorlds, spec, rawVideoPath, absOut);

    const sizeMB = Math.round((fs.statSync(absOut).size / 1048576) * 100) / 100;
    const renderSec = Math.round(((Date.now() - tStart) / 1000) * 10) / 10;

    return {
      ok: true,
      outPath: absOut,
      aspect,
      resolution: `${width}x${height}`,
      totalSec: spec.totalSec,
      totalFrames: spec.totalFrames,
      sizeMB,
      renderSec,
      webglRenderer: initInfo.renderer,
      spec,
      previewFramesDir: savePreviewFramesDir || null,
    };
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) server.close();
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

function parseCliArgs(argv) {
  const args = {
    packet: null,
    aspect: "9x16",
    out: null,
    fps: 30,
    steadySec: null,
    previewDir: null,
    previewOnly: false,
  };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--packet" && argv[i + 1]) args.packet = path.resolve(argv[++i]);
    else if (k === "--aspect" && argv[i + 1]) args.aspect = argv[++i];
    else if (k === "--out" && argv[i + 1]) args.out = path.resolve(argv[++i]);
    else if (k === "--fps" && argv[i + 1]) args.fps = Number(argv[++i]) || 30;
    else if (k === "--steady-sec" && argv[i + 1]) args.steadySec = Number(argv[++i]);
    else if (k === "--preview-dir" && argv[i + 1]) args.previewDir = path.resolve(argv[++i]);
    else if (k === "--preview-only") args.previewOnly = true;
  }
  return args;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  (async () => {
    const args = parseCliArgs(process.argv);
    if (!args.packet || !fs.existsSync(args.packet)) {
      console.error("Usage: node tools/daily-dose-renderer/render-slanted-whirl.mjs --packet <daily-dose-packet.json> [--aspect 9x16|16x9] [--out <file.mp4>]");
      process.exit(1);
    }
    const packet = JSON.parse(fs.readFileSync(args.packet, "utf8"));
    const baseDir = path.dirname(args.packet);
    const clipsDir = path.join(baseDir, "clips");
    const suffix = args.aspect === "9x16" ? "9x16.mp4" : "16x9.mp4";
    const fallbackSuffix = args.aspect === "9x16" ? "16x9.mp4" : "9x16.mp4";

    const worlds = (packet.segments || []).map((s) => {
      const p1 = path.join(clipsDir, `${s.slug}-${suffix}`);
      const p2 = path.join(clipsDir, `${s.slug}-${fallbackSuffix}`);
      return {
        slug: s.slug,
        title: s.title,
        creator: s.creator || "",
        patioUrl: s.patioUrl || `https://patio.sh/w/${s.slug}`,
        editSuggestion: s.editSuggestion || null,
        clipPath: fs.existsSync(p1) ? p1 : fs.existsSync(p2) ? p2 : null,
      };
    });

    const outPath = args.out || path.join(baseDir, `slanted-whirl-${args.aspect}.mp4`);
    const res = await renderSlantedWhirlEpisode({
      worlds,
      outPath,
      aspect: args.aspect,
      fps: args.fps,
      steadySec: args.steadySec,
      savePreviewFramesDir: args.previewDir,
      previewOnly: args.previewOnly,
    });
    console.log(JSON.stringify(res, null, 2));
  })().catch((err) => {
    console.error("[render-slanted-whirl] FATAL:", err?.stack || err);
    process.exit(1);
  });
}
