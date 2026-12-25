#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uRes;          // Output pixel resolution (e.g. 1080x1920 or 1280x720)
uniform float uTime;        // Global timeline seconds
uniform int uWorldCount;    // Number of worlds (1..8)

// Camera & Slanted Whirl state (computed deterministically per frame)
uniform vec2 uCamPos;       // Focus center in slanted whirl plane
uniform float uCamZoom;     // 1.0 = living mosaic overview, higher = zoomed into tile
uniform float uCamAngle;    // Slant angle in radians (~0.125 rad = 7.2 deg in mosaic, 0.0 fullscreen)
uniform float uWhirlTwist;  // Subtle radial whirl torque during fast diagonal shifts
uniform float uFullscreenBlend; // 0.0 = slanted mosaic, 1.0 = exact steady fullscreen active world
uniform int uActiveWorld;   // Active world index (0..7)
uniform vec2 uActiveTileSize; // Active tile (width, height) in plane units for exact fullscreen handoff

// Ending morph state (0.0 during gameplay, 0.0->1.0 during final 2.4s grid-to-logo ending)
uniform float uLogoMorph;   // 0.0 = slanted whirl mosaic, 1.0 = canonical Patio circle-grid logo
uniform float uLogoFade;    // 0.0 = world video alive inside grid, 1.0 = darkened #060911 + crisp white logo
uniform float uLogoScale;   // Canonical Patio logo circle radius in min(w,h) units (e.g. 0.145)
uniform vec2 uLogoCenter;   // Logo center in normalized NDC-like min-dim coords (slightly above center)

// Up to 8 live world video textures + their source aspect ratios (w/h)
uniform sampler2D uWorld0;
uniform sampler2D uWorld1;
uniform sampler2D uWorld2;
uniform sampler2D uWorld3;
uniform sampler2D uWorld4;
uniform sampler2D uWorld5;
uniform sampler2D uWorld6;
uniform sampler2D uWorld7;
uniform float uWorldAspects[8];

const vec3 PATIO_BG = vec3(0.02353, 0.03529, 0.06667); // #060911

mat2 rot2d(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec4 sampleWorldTex(int idx, vec2 uv) {
  int k = idx - (idx / max(uWorldCount, 1)) * max(uWorldCount, 1);
  if (k < 0) k += max(uWorldCount, 1);
  if (k == 0) return texture(uWorld0, uv);
  if (k == 1) return texture(uWorld1, uv);
  if (k == 2) return texture(uWorld2, uv);
  if (k == 3) return texture(uWorld3, uv);
  if (k == 4) return texture(uWorld4, uv);
  if (k == 5) return texture(uWorld5, uv);
  if (k == 6) return texture(uWorld6, uv);
  return texture(uWorld7, uv);
}

float getWorldAspect(int idx) {
  int n = max(uWorldCount, 1);
  int k = idx - (idx / n) * n;
  if (k < 0) k += n;
  if (k == 0) return uWorldAspects[0];
  if (k == 1) return uWorldAspects[1];
  if (k == 2) return uWorldAspects[2];
  if (k == 3) return uWorldAspects[3];
  if (k == 4) return uWorldAspects[4];
  if (k == 5) return uWorldAspects[5];
  if (k == 6) return uWorldAspects[6];
  return uWorldAspects[7];
}

// Aspect-preserving "cover" sample so zero tiles ever appear stretched
vec3 sampleWorldCover(int idx, vec2 localUv, float tileAspect) {
  float texAspect = max(0.25, getWorldAspect(idx));
  vec2 uv = localUv - 0.5;
  if (tileAspect > texAspect) {
    uv.y *= texAspect / tileAspect;
  } else {
    uv.x *= tileAspect / texAspect;
  }
  uv += 0.5;
  // Subtle micro-clamping to prevent edge bleed
  uv = clamp(uv, vec2(0.002), vec2(0.998));
  // Flip Y because HTML image bitmaps upload top-left origin to WebGL
  vec3 col = sampleWorldTex(idx, vec2(uv.x, 1.0 - uv.y)).rgb;
  return col;
}

/**
 * Evaluates Shadertoy-inspired 2-level "Slanted Whirl Subdivision" inside a unit cell [0,1]^2.
 * Each cell decomposes into 4 macro pinwheel blades around a central core, and the core
 * recursively subdivides into 4 micro whirl blades + 1 central hero window.
 *
 * Returns:
 * - tileUv: local [0,1]^2 UV inside the matched tile
 * - tileSize: (width, height) of the matched tile in cell units
 * - tileSlot: deterministic slot index (0..8) for world mapping
 * - edgeDist: analytical distance in cell units to nearest interior tile border
 */
void evalWhirlSubdivision(
  vec2 cellUv,
  vec2 cellId,
  float time,
  out vec2 tileUv,
  out vec2 tileSize,
  out int tileSlot,
  out float edgeDist
) {
  float seed = hash21(cellId);
  // Living breathing pinwheel split ratio (animated smoothly so mosaic feels alive)
  float a = 0.335 + 0.028 * sin(time * 0.95 + seed * 6.28318);
  float b = 1.0 - a;

  // Alternate clockwise / counter-clockwise whirl parity across checkerboard cells for richer rhythm
  float parity = mod(cellId.x + cellId.y, 2.0);
  vec2 u = parity > 0.5 ? vec2(1.0 - cellUv.x, cellUv.y) : cellUv;

  vec2 bMin = vec2(0.0);
  vec2 bMax = vec2(1.0);
  int slot = 0;

  // Level 1: 4 macro whirl blades + 1 center core
  if (u.y >= b && u.x < b) {
    // Top-left macro horizontal blade
    bMin = vec2(0.0, b);
    bMax = vec2(b, 1.0);
    slot = 0;
  } else if (u.x >= b && u.y >= a) {
    // Right macro vertical blade
    bMin = vec2(b, a);
    bMax = vec2(1.0, 1.0);
    slot = 1;
  } else if (u.y < a && u.x >= a) {
    // Bottom-right macro horizontal blade
    bMin = vec2(a, 0.0);
    bMax = vec2(1.0, a);
    slot = 2;
  } else if (u.x < a && u.y < b) {
    // Left macro vertical blade
    bMin = vec2(0.0, 0.0);
    bMax = vec2(a, b);
    slot = 3;
  } else {
    // Inner core [a, b] x [a, b] -> Level 2 micro whirl subdivision!
    vec2 coreMin = vec2(a, a);
    vec2 coreMax = vec2(b, b);
    vec2 cu = (u - coreMin) / (coreMax - coreMin);
    float a2 = 0.275 + 0.022 * cos(time * 1.25 + seed * 4.1);
    float b2 = 1.0 - a2;

    vec2 subMin = vec2(0.0);
    vec2 subMax = vec2(1.0);
    if (cu.y >= b2 && cu.x < b2) {
      subMin = vec2(0.0, b2);
      subMax = vec2(b2, 1.0);
      slot = 4;
    } else if (cu.x >= b2 && cu.y >= a2) {
      subMin = vec2(b2, a2);
      subMax = vec2(1.0, 1.0);
      slot = 5;
    } else if (cu.y < a2 && cu.x >= a2) {
      subMin = vec2(a2, 0.0);
      subMax = vec2(1.0, a2);
      slot = 6;
    } else if (cu.x < a2 && cu.y < b2) {
      subMin = vec2(0.0, 0.0);
      subMax = vec2(a2, b2);
      slot = 7;
    } else {
      subMin = vec2(a2, a2);
      subMax = vec2(b2, b2);
      slot = 8;
    }
    bMin = mix(coreMin, coreMax, subMin);
    bMax = mix(coreMin, coreMax, subMax);
  }

  tileSlot = slot;
  tileSize = max(vec2(0.001), bMax - bMin);
  tileUv = (u - bMin) / tileSize;
  if (parity > 0.5) {
    tileUv.x = 1.0 - tileUv.x;
  }

  vec2 dMin = u - bMin;
  vec2 dMax = bMax - u;
  edgeDist = min(min(dMin.x, dMax.x), min(dMin.y, dMax.y));
}

// Analytical SDF for Patio's exact canonical circle-grid logo:
// viewBox="0 0 24 24", outer circle r=9.2 (stroke ~1.6), grid lines at 9.1 & 14.9 (stroke ~1.45, clipped inside r=9.2)
float evalPatioLogoStroke(vec2 p, float R, float pxSize) {
  // Normalized logo coordinates in [-12, 12] where r=9.2 maps to R
  float scale = 9.2 / max(R, 0.0001);
  vec2 q = p * scale; // now in Patio SVG units relative to center (12, 12)
  float pxUnit = pxSize * scale;

  float rDist = length(q);
  // Outer circle r = 9.2
  float dCircle = abs(rDist - 9.2) - 0.78;

  // 4 grid lines at x = +-2.9 (9.1 & 14.9) and y = +-2.9, clipped inside circle (r <= 8.95)
  float dx = min(abs(q.x - 2.9), abs(q.x + 2.9)) - 0.72;
  float dy = min(abs(q.y - 2.9), abs(q.y + 2.9)) - 0.72;
  float dGrid = max(min(dx, dy), rDist - 8.95);

  float dLogo = min(dCircle, dGrid);
  return 1.0 - smoothstep(-pxUnit * 0.65, pxUnit * 0.65, dLogo);
}

void main() {
  float aspect = uRes.x / max(uRes.y, 1.0);
  float minDim = min(uRes.x, uRes.y);
  vec2 centered = (gl_FragCoord.xy - 0.5 * uRes) / minDim;
  float pxSize = 1.0 / minDim;

  // 1) Pure steady fullscreen path (fast, zero-distortion, crisp pixel sampling)
  vec3 fullCol = sampleWorldCover(uActiveWorld, vUv, aspect);
  if (uFullscreenBlend >= 0.999 && uLogoMorph <= 0.001) {
    fragColor = vec4(fullCol, 1.0);
    return;
  }

  // 2) Slanted Whirl Subdivision Mosaic plane
  vec2 planeP = centered;

  // Subtle whirl twist torque during fast diagonal transition sweeps
  float distFromCenter = length(planeP);
  float twistAngle = uWhirlTwist * exp(-distFromCenter * 1.15);
  planeP = rot2d(uCamAngle + twistAngle) * planeP;
  planeP = planeP / max(uCamZoom, 0.05) + uCamPos;

  // Scale plane to pleasant tile density for both 9:16 and 16:9
  float cellScale = aspect < 1.0 ? 1.12 : 1.38;
  vec2 scaledP = planeP / cellScale;
  vec2 cellId = floor(scaledP);
  vec2 cellUv = fract(scaledP);

  vec2 tileUv;
  vec2 tileSize;
  int tileSlot;
  float edgeDist;
  evalWhirlSubdivision(cellUv, cellId, uTime, tileUv, tileSize, tileSlot, edgeDist);

  // Map each macro & micro slot (0..8) cleanly across all N worlds so EVERY cell displays
  // all 5–7 distinct moving worlds simultaneously with zero adjacent duplicates!
  int cellHash = int(mod(abs(cellId.x * 3.0 + cellId.y * 5.0), 17.0));
  int worldIdx = uActiveWorld + tileSlot + 1 + cellHash;
  // Anchor the central cell (0,0) center hero slot (8) to uActiveWorld for exact dive/pullout continuity
  bool isFocusCell = (abs(cellId.x) < 0.5 && abs(cellId.y) < 0.5 && tileSlot == 8);
  if (isFocusCell) {
    worldIdx = uActiveWorld;
  }

  float tileAspect = tileSize.x / max(tileSize.y, 0.001);
  vec3 tileCol = sampleWorldCover(worldIdx, tileUv, tileAspect);

  // Subtle editorial vignette & contrast polish on peripheral tiles (active tile pops slightly brighter)
  float tileEdgeVignette = smoothstep(0.0, 0.14, min(min(tileUv.x, 1.0 - tileUv.x), min(tileUv.y, 1.0 - tileUv.y)));
  tileCol *= mix(0.90, 1.02, tileEdgeVignette);
  if (!isFocusCell && uFullscreenBlend > 0.05) {
    tileCol *= mix(1.0, 0.62, uFullscreenBlend);
  }

  // Crisp analytical dark #060911 borders between macro & micro slanted whirl tiles
  float borderWorld = (0.0095 / max(uCamZoom, 0.35)) * (1.0 - uFullscreenBlend);
  float aa = (1.5 / (minDim * cellScale * max(uCamZoom, 0.35)));
  float innerMask = smoothstep(borderWorld - aa, borderWorld + aa, edgeDist);

  // Subtle hairline architectural sheen along tile inner seam
  float rimMask = smoothstep(borderWorld + aa * 4.0, borderWorld + aa, edgeDist) * innerMask;
  vec3 mosaicCol = mix(PATIO_BG, tileCol + vec3(0.045) * rimMask, innerMask);

  // Seamless handoff from Slanted Whirl tile -> 100% crisp steady fullscreen active world
  float fsBlend = smoothstep(0.55, 0.98, uFullscreenBlend);
  vec3 col = mix(mosaicCol, fullCol, fsBlend);

  // 3) Signature Ending Morph: Slanted Whirl Mosaic -> Patio Canonical Circle-Grid Logo (r=9.2, lines 9.1/14.9)
  if (uLogoMorph > 0.001) {
    vec2 lp = centered - uLogoCenter;
    float m = smoothstep(0.0, 1.0, uLogoMorph);
    float fade = smoothstep(0.0, 1.0, uLogoFade);

    // Circular aperture sweeps smoothly from full diagonal down to Patio logo circle radius uLogoScale
    float apertureR = mix(1.35, uLogoScale, pow(m, 0.72));
    float dAperture = length(lp) - apertureR;
    float insideAperture = 1.0 - smoothstep(-pxSize * 1.4, pxSize * 1.4, dAperture);

    // Inside the contracting circle, cleanly darken the miniature worlds into pure #060911 as white strokes ignite
    vec3 liveInside = mix(col, PATIO_BG, fade);
    vec3 bgCol = mix(PATIO_BG, liveInside, insideAperture);

    // Subtle soft ambient glow behind the Patio mark once locked
    float halo = exp(-length(lp) / max(uLogoScale * 1.75, 0.01)) * 0.075 * fade;
    bgCol += vec3(0.62, 0.78, 1.0) * halo;

    // Canonical Patio circle-grid stroke (exact r=9.2, lines at 9.1 & 14.9 in 24x24 viewBox)
    // Scale breathes smoothly from 1.18x -> 1.00x as the mosaic contracts into the mark
    float currentLogoR = mix(uLogoScale * 1.18, uLogoScale, m);
    float logoStroke = evalPatioLogoStroke(lp, currentLogoR, pxSize);

    // Smoothly ignite white strokes from mosaic borders -> final crisp #ffffff Patio logo
    float strokeAlpha = smoothstep(0.18, 0.85, m);
    col = mix(bgCol, vec3(1.0), logoStroke * strokeAlpha);
  }

  fragColor = vec4(col, 1.0);
}
