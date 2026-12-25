#!/usr/bin/env node
/**
 * Patio Daily Dose — True 3D Optical "Verse-Jumper" WebGL2 Video Renderer (v2.0)
 *
 * Replaces flat 2D grid slides with genuine Z-axis optical spacetime propulsion:
 *   1. Cold Open (0.0s–1.85s, zero text): 0.55s liquid-lens plunge straight out of Patio's obsidian
 *      portal into World #1's crisp, rock-steady 1.0x native 30fps hero gameplay.
 *   2. Steady Native 30fps Gameplay (~3.2–3.5s/world) + ~0.42s 3D Optical Verse-Jumps:
 *      - Prioritizes creators' own native 30–60fps showcase videos (from X post) and enforces
 *        a hard automated `movingFps >= 18` gate on every clip (zero 3–4fps slideshows!).
 *      - Minimal stacked bottom Title + Author + separated `patio.sh/w/<slug>` pill (zero ratings).
 *      - Each jump accelerates World A forward through strong gravitational barrel/fisheye warp +
 *        20-tap GPU radial directional motion blur + aggressive radial RGB chromatic prism split,
 *        while World B erupts from the center through a curved liquid-glass shockwave ring and snaps
 *        cleanly to rock-steady 1.0x native 30fps gameplay.
 *   3. Signature Ending (~2.4s): Curved liquid-lens collapse straight into Patio's canonical
 *      circle-grid mark (r=9.2, grid lines 9.1/14.9 in 24x24 viewBox) + `patio.sh` + `Your own Verse Jumper`.
 *
 * Usage:
 *   node tools/daily-dose-renderer/render-verse-jumper.mjs \
 *     --packet out/daily-drops/2026-12-25-ep003/daily-dose-packet.json \
 *     --aspect 16x9 \
 *     --out out/daily-drops/2026-12-25-ep003/verse-jumper-16x9.mp4
 */

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  MIN_MOVING_FPS,
  probeMediaInfo,
  measureMovingFps,
  resolveSmoothWorldClip,
} from "./clip-source-resolver.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const FRAG_PATH = path.join(__dirname, "verse-jumper.frag.glsl");
const TEMPLATE_HTML_PATH = path.join(__dirname, "verse-jumper-template.html");

export const VERSE_JUMPER_DEFAULTS = {
  fps: 30,
  openPlungeSec: 0.55,
  coldOpenNoTextSec: 1.85,
  jumpSec: 0.42,
  endingSec: 2.4,
  steadySec7Worlds: 3.2, // 7*3.2 + 6*0.42 + 2.4 = 27.32s (~25-28s target)
  steadySec5Worlds: 3.4, // 5*3.4 + 4*0.42 + 2.4 = 21.08s
  minMovingFps: MIN_MOVING_FPS,
};

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutQuint = (t) => 1 - Math.pow(1 - clamp01(t), 5);

export function buildVerseJumperTimelineSpec(worlds, opts = {}) {
  const fps = Number(opts.fps || VERSE_JUMPER_DEFAULTS.fps);
  const openPlungeSec = Number(opts.openPlungeSec ?? VERSE_JUMPER_DEFAULTS.openPlungeSec);
  const coldOpenNoTextSec = Number(opts.coldOpenNoTextSec ?? VERSE_JUMPER_DEFAULTS.coldOpenNoTextSec);
  const jumpSec = Number(opts.jumpSec ?? VERSE_JUMPER_DEFAULTS.jumpSec);
  const endingSec = Number(opts.endingSec ?? VERSE_JUMPER_DEFAULTS.endingSec);
  const n = Math.max(1, worlds.length);

  const defaultSteady =
    opts.steadySec != null
      ? Number(opts.steadySec)
      : n >= 7
        ? VERSE_JUMPER_DEFAULTS.steadySec7Worlds
        : VERSE_JUMPER_DEFAULTS.steadySec5Worlds;

  const segments = [];
  let cursor = 0;

  for (let i = 0; i < n; i++) {
    const w = worlds[i];
    const edl = w.editSuggestion || null;
    const clipStartSec = Number.isFinite(edl?.bestStartSec) ? Math.max(0, edl.bestStartSec) : 0;
    // Give World #1 slightly more breathing room (+0.35s) to absorb the 0.55s cold-open plunge cleanly
    const steadySec = i === 0 ? Math.round((defaultSteady + 0.35) * 100) / 100 : defaultSteady;
    const startSec = Math.round(cursor * 1000) / 1000;
    const endSec = Math.round((cursor + steadySec) * 1000) / 1000;
    const jumpOutEndSec = i < n - 1 ? Math.round((endSec + jumpSec) * 1000) / 1000 : null;

    segments.push({
      index: i,
      slug: w.slug,
      title: w.title || w.slug,
      author: w.creator || w.author || "",
      patioUrl: w.patioUrl || `https://patio.sh/w/${w.slug}`,
      clipStartSec,
      steadyStartSec: startSec,
      steadyEndSec: endSec,
      steadyDurationSec: steadySec,
      jumpOutEndSec,
      sourceType: w.sourceType || null,
      sourceMovingFps: w.sourceMovingFps ?? null,
    });
    cursor = jumpOutEndSec ?? endSec;
  }

  const endingStartSec = Math.round(cursor * 1000) / 1000;
  const totalSec = Math.round((endingStartSec + endingSec) * 1000) / 1000;
  const totalFrames = Math.ceil(totalSec * fps);

  return {
    templateVersion: "verse-jumper-optical-v2",
    style: "3D Z-axis gravitational fisheye warp + 20-tap radial motion blur + radial RGB prism split + curved liquid-glass portal eruption",
    fps,
    openPlungeSec,
    coldOpenNoTextSec,
    jumpSec,
    endingSec,
    endingStartSec,
    totalSec,
    totalFrames,
    minMovingFpsGate: VERSE_JUMPER_DEFAULTS.minMovingFps,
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

export function evaluateVerseJumperFrame(spec, t, { isVertical = false } = {}) {
  const segs = spec.segments;
  const n = segs.length;

  const state = {
    time: t,
    worldA: 0,
    worldB: null,
    localSecA: 0,
    localSecB: 0,
    openPlunge: 1,
    jump: 0,
    outro: 0,
    hudAlpha: 0,
    worldMeta: null,
    logoScale: isVertical ? 0.17 : 0.155,
    logoCenterX: 0,
    logoCenterY: isVertical ? 0.095 : 0.085,
    outroTextAlpha: 0,
    phase: "steady",
  };

  // World steady holds & 0.42s 3D optical verse-jumps
  for (let i = 0; i < n; i++) {
    const s = segs[i];
    if (t >= s.steadyStartSec && t < s.steadyEndSec) {
      state.worldA = i;
      state.localSecA = Math.max(0, t - s.steadyStartSec);
      state.phase = `world-${i + 1}-steady`;

      if (i === 0 && t < spec.openPlungeSec) {
        state.openPlunge = clamp01(t / spec.openPlungeSec);
        state.phase = "cold-open-plunge";
      }

      // Enforce 0–1.85s pure visual cold open on World #1; clean fade-in/out on every world
      const hudStart = i === 0 ? spec.coldOpenNoTextSec : s.steadyStartSec + 0.10;
      const hudIn = clamp01((t - hudStart) / 0.22);
      const hudOut = clamp01((s.steadyEndSec - t - 0.05) / 0.16);
      state.hudAlpha = easeInOutCubic(Math.min(hudIn, hudOut));
      state.worldMeta = {
        slug: s.slug,
        title: s.title,
        author: s.author,
        indexLabel: `${String(i + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`,
      };
      return state;
    }

    if (s.jumpOutEndSec != null && t >= s.steadyEndSec && t < s.jumpOutEndSec) {
      const u = clamp01((t - s.steadyEndSec) / Math.max(0.01, s.jumpOutEndSec - s.steadyEndSec));
      state.phase = `jump-${i + 1}-to-${i + 2}`;
      state.worldA = i;
      state.worldB = Math.min(n - 1, i + 1);
      state.localSecA = Math.max(0, t - s.steadyStartSec);
      // Incoming World B already rolling smoothly as it erupts out of the liquid portal
      state.localSecB = Math.max(0, (t - s.steadyEndSec) * 0.85);
      state.jump = u;
      return state;
    }
  }

  // Signature Ending (~2.4s): liquid-lens collapse into Patio circle-grid logo + patio.sh + Your own Verse Jumper
  const endT = Math.max(0, t - spec.endingStartSec);
  const o = clamp01(endT / Math.max(0.1, spec.endingSec));
  const lastSeg = segs[n - 1];
  state.phase = o < 0.48 ? "ending-collapse" : "ending-lockup";
  state.worldA = n - 1;
  state.localSecA = Math.max(0, t - lastSeg.steadyStartSec);
  state.outro = o;
  state.outroTextAlpha = o >= 0.46 ? easeOutQuint(clamp01((o - 0.46) / 0.24)) : 0;
  return state;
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

function extractFramesForWorlds(worlds, spec, tmpRoot, { fps = 30, targetWidth = 1280, targetHeight = 720 } = {}) {
  const frameCounts = [];
  const aspects = [];
  const maxEdge = Math.max(targetWidth, targetHeight);

  for (let i = 0; i < worlds.length; i++) {
    const w = worlds[i];
    const seg = spec.segments[i];
    const info = probeMediaInfo(w.clipPath);
    aspects.push(info.aspect);

    const dir = path.join(tmpRoot, `w-${i}`);
    fs.mkdirSync(dir, { recursive: true });

    const safeStart = Math.max(0, Math.min(Math.max(0, info.durationSec - 2.0), seg.clipStartSec || 0));
    const wantDur = Math.min(info.durationSec - safeStart, seg.steadyDurationSec + spec.jumpSec + 1.4);
    const scaleFilter =
      info.width >= info.height ? `scale='min(${maxEdge},iw)':-2` : `scale=-2:'min(${maxEdge},ih)'`;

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
        Math.max(1.5, wantDur).toFixed(2),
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
    frameCounts.push(Math.max(1, files.length));
  }
  return { frameCounts, aspects };
}

function startFrameServer(tmpRoot) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || "/").split("?")[0];
      if (urlPath === "/template.html") {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        return res.end(fs.readFileSync(TEMPLATE_HTML_PATH, "utf8"));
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
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

function muxAudioWithJumpWhooshes(worlds, spec, rawVideoPath, outPath) {
  const inputs = ["-i", rawVideoPath];
  const filterParts = [];
  const mixInputs = [];
  let idx = 1;

  for (let i = 0; i < worlds.length; i++) {
    const w = worlds[i];
    const seg = spec.segments[i];
    const info = probeMediaInfo(w.clipPath);
    if (!info.hasAudio) continue;

    const clipStart = Math.max(0, Math.min(Math.max(0, info.durationSec - 1.5), seg.clipStartSec || 0));
    const segDur = Math.min(info.durationSec - clipStart, seg.steadyDurationSec + 0.30);
    if (segDur < 0.3) continue;

    inputs.push("-ss", clipStart.toFixed(2), "-t", segDur.toFixed(2), "-i", w.clipPath);
    const delayMs = Math.max(0, Math.round(seg.steadyStartSec * 1000));
    const fadeOut = Math.max(0.1, segDur - 0.22).toFixed(2);
    filterParts.push(
      `[${idx}:a]aresample=48000,aformat=channel_layouts=stereo,afade=t=in:st=0:d=0.16,afade=t=out:st=${fadeOut}:d=0.22,adelay=${delayMs}|${delayMs}[a${i}]`
    );
    mixInputs.push(`[a${i}]`);
    idx += 1;
  }

  inputs.push("-f", "lavfi", "-t", spec.totalSec.toFixed(2), "-i", "anullsrc=channel_layout=stereo:sample_rate=48000");
  mixInputs.push(`[${idx}:a]`);

  const filterGraph =
    filterParts.length > 0
      ? `${filterParts.join(";")};${mixInputs.join("")}amix=inputs=${mixInputs.length}:duration=longest:normalize=0,alimiter=limit=0.95[aout]`
      : `[${idx}:a]anull[aout]`;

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
 * Renders a smooth, 3D Optical Verse-Jumper Daily Dose master (16:9 or 9:16),
 * prioritizing native 30–60fps creator showcase videos and enforcing `movingFps >= 18`!
 */
export async function renderVerseJumperEpisode({
  worlds,
  outPath,
  aspect = "16x9",
  fps = 30,
  steadySec = null,
  cacheDir = null,
  minMovingFps = MIN_MOVING_FPS,
  savePreviewFramesDir = null,
  previewOnly = false,
} = {}) {
  const isVertical = aspect === "9x16";
  const width = isVertical ? 1080 : 1280;
  const height = isVertical ? 1920 : 720;

  const clipCacheDir = cacheDir || (outPath ? path.join(path.dirname(path.resolve(outPath)), "creator-clips") : os.tmpdir());
  fs.mkdirSync(clipCacheDir, { recursive: true });

  // Resolve smooth >=18 moving FPS clips for every world (Creator native X video > L4 fallback >=18fps)
  const resolvedWorlds = [];
  const rejectedWorlds = [];
  for (const w of (worlds || []).slice(0, 8)) {
    const res = await resolveSmoothWorldClip(w, {
      destDir: clipCacheDir,
      fallbackClipPath: w.clipPath || null,
      minMovingFps,
      sliceSec: 4.8,
    });
    if (res.ok && res.clipPath) {
      resolvedWorlds.push({
        ...w,
        clipPath: res.clipPath,
        // Creator native slices are already trimmed to their peak hero window -> start at 0
        editSuggestion:
          res.source.startsWith("creator-native")
            ? { ...(w.editSuggestion || {}), bestStartSec: 0 }
            : w.editSuggestion,
        sourceType: res.source,
        sourceMovingFps: res.movingFps,
        sourceFrozenPct: res.frozenPct,
      });
    } else {
      rejectedWorlds.push({
        slug: w.slug,
        reason: res.reason || "below-min-moving-fps",
        movingFps: res.movingFps || 0,
      });
    }
  }

  if (!resolvedWorlds.length) {
    throw new Error(`No worlds passed movingFps >= ${minMovingFps} gate: ${JSON.stringify(rejectedWorlds)}`);
  }

  const spec = buildVerseJumperTimelineSpec(resolvedWorlds, { fps, steadySec });
  const fragSrc = fs.readFileSync(FRAG_PATH, "utf8");
  const absOut = outPath ? path.resolve(outPath) : null;
  if (absOut && !previewOnly) fs.mkdirSync(path.dirname(absOut), { recursive: true });
  if (savePreviewFramesDir) fs.mkdirSync(savePreviewFramesDir, { recursive: true });

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "patio-verse-jumper-"));
  const rawVideoPath = path.join(tmpRoot, "video-only.mp4");

  let server = null;
  let browser = null;
  const tStart = Date.now();

  try {
    const { frameCounts, aspects } = extractFramesForWorlds(resolvedWorlds, spec, tmpRoot, {
      fps,
      targetWidth: width,
      targetHeight: height,
    });

    const srv = await startFrameServer(tmpRoot);
    server = srv.server;
    const baseUrl = `http://127.0.0.1:${srv.port}`;

    browser = await loadPlaywrightChromium();
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(`${baseUrl}/template.html`, { waitUntil: "load" });
    const initInfo = await page.evaluate((args) => window.initRenderer(args), { width, height, fragSrc });

    const previewTargetTimes = savePreviewFramesDir
      ? [
          { name: "01-cold-open-plunge.jpg", sec: 0.22 },
          { name: "02-cold-open-notext.jpg", sec: 1.15 },
          { name: "03-world1-steady-hud.jpg", sec: 2.45 },
          ...(spec.segments.length > 1
            ? [
                { name: "04-jump-warp-accel.jpg", sec: spec.segments[0].steadyEndSec + spec.jumpSec * 0.34 },
                { name: "05-jump-portal-erupt.jpg", sec: spec.segments[0].steadyEndSec + spec.jumpSec * 0.56 },
                { name: "06-world2-steady.jpg", sec: spec.segments[1].steadyStartSec + 1.0 },
              ]
            : []),
          { name: "07-ending-collapse.jpg", sec: spec.endingStartSec + 0.52 },
          { name: "08-ending-lockup.jpg", sec: spec.totalSec - 0.25 },
        ]
      : [];

    const renderSingleTime = async (t) => {
      const st = evaluateVerseJumperFrame(spec, t, { isVertical });
      const wiA = st.worldA;
      const wiB = st.worldB;
      const fIdxA = (Math.floor(st.localSecA * fps) % frameCounts[wiA]) + 1;
      const urlA = `${baseUrl}/w-${wiA}/${String(fIdxA).padStart(4, "0")}.jpg`;
      let urlB = null;
      if (wiB != null) {
        const fIdxB = (Math.floor(st.localSecB * fps) % frameCounts[wiB]) + 1;
        urlB = `${baseUrl}/w-${wiB}/${String(fIdxB).padStart(4, "0")}.jpg`;
      }
      const b64 = await page.evaluate((payload) => window.renderFrame(payload), {
        ...st,
        urlA,
        urlB,
        aspectA: aspects[wiA] || 16 / 9,
        aspectB: wiB != null ? aspects[wiB] || 16 / 9 : aspects[wiA] || 16 / 9,
      });
      return Buffer.from(b64, "base64");
    };

    if (previewOnly && savePreviewFramesDir) {
      for (const pt of previewTargetTimes) {
        fs.writeFileSync(path.join(savePreviewFramesDir, pt.name), await renderSingleTime(pt.sec));
      }
      return {
        ok: true,
        previewOnly: true,
        aspect,
        resolution: `${width}x${height}`,
        totalSec: spec.totalSec,
        worldsUsed: resolvedWorlds.map((w) => ({
          slug: w.slug,
          sourceType: w.sourceType,
          sourceMovingFps: w.sourceMovingFps,
        })),
        rejectedWorlds,
        previewFramesDir: savePreviewFramesDir,
        renderSec: Math.round(((Date.now() - tStart) / 1000) * 10) / 10,
      };
    }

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
      throw new Error(`FFmpeg encode failed (code=${ffCode}): ${ffErr}`);
    }

    muxAudioWithJumpWhooshes(resolvedWorlds, spec, rawVideoPath, absOut);

    // Self-verify final master moving FPS (strictly exclude static 1.2s logo hold at tail)
    const masterFpsCheck = measureMovingFps(absOut, { startSec: 0, durationSec: Math.max(2, spec.endingStartSec) });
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
      masterGameplayMovingFps: masterFpsCheck.movingFps,
      masterGameplayFrozenPct: masterFpsCheck.frozenPct,
      worldsUsed: resolvedWorlds.map((w) => ({
        slug: w.slug,
        sourceType: w.sourceType,
        sourceMovingFps: w.sourceMovingFps,
      })),
      rejectedWorlds,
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
    aspect: "16x9",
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
      console.error("Usage: node tools/daily-dose-renderer/render-verse-jumper.mjs --packet <daily-dose-packet.json> [--aspect 16x9|9x16] [--out <file.mp4>]");
      process.exit(1);
    }
    const packet = JSON.parse(fs.readFileSync(args.packet, "utf8"));
    const baseDir = path.dirname(args.packet);
    const clipsDir = path.join(baseDir, "clips");
    const interactionsPath = path.join(ROOT, "data/social-interactions.json");
    const interactions = fs.existsSync(interactionsPath)
      ? JSON.parse(fs.readFileSync(interactionsPath, "utf8"))
      : { items: [] };
    const postBySlug = new Map(
      (interactions.items || []).map((it) => [String(it.slug || "").toLowerCase(), it.targetPostUrl || ""])
    );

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
        postUrl: s.postUrl || postBySlug.get(String(s.slug || "").toLowerCase()) || "",
        editSuggestion: s.editSuggestion || null,
        clipPath: fs.existsSync(p1) ? p1 : fs.existsSync(p2) ? p2 : null,
      };
    });

    const outPath = args.out || path.join(baseDir, `verse-jumper-${args.aspect}.mp4`);
    const res = await renderVerseJumperEpisode({
      worlds,
      outPath,
      aspect: args.aspect,
      fps: args.fps,
      steadySec: args.steadySec,
      cacheDir: path.join(baseDir, "creator-clips"),
      savePreviewFramesDir: args.previewDir,
      previewOnly: args.previewOnly,
    });
    console.log(JSON.stringify(res, null, 2));
  })().catch((err) => {
    console.error("[render-verse-jumper] FATAL:", err?.stack || err);
    process.exit(1);
  });
}
