#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uRes;          // Output pixel resolution (1280x720 or 1080x1920)
uniform float uTime;        // Global timeline seconds

// Textures for Outgoing World A and Incoming World B + their source aspect ratios
uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform float uAspectA;
uniform float uAspectB;

// Optical Verse-Jump state
uniform float uOpenPlunge;  // 0.0 -> 1.0 during initial 0.55s cold-open liquid-lens plunge into World #1
uniform float uJump;        // 0.0 = steady World A, 0.0->1.0 = 0.42s 3D optical spacetime jump A -> B
uniform float uOutro;       // 0.0 = active gameplay, 0.0->1.0 = 2.4s liquid-lens collapse into Patio logo
uniform float uLogoScale;   // Canonical Patio logo circle radius in min(w,h) units
uniform vec2 uLogoCenter;   // Logo center in normalized min-dim coords

const vec3 PATIO_BG = vec3(0.02353, 0.03529, 0.06667); // #060911
const float PI = 3.14159265359;

// Aspect-preserving cover UV mapping with seamless optical mirror-wrap for wide-angle fisheye bursts
// (eliminates clamp-to-edge border stretching when zoom < 1.0 during portal eruption)
vec2 mirrorUv(vec2 u) {
  vec2 m = abs(fract((u + 1.0) * 0.5) * 2.0 - 1.0);
  return clamp(m, vec2(0.0015), vec2(0.9985));
}

vec2 coverUv(vec2 uv, float outAspect, float texAspect) {
  vec2 c = uv - 0.5;
  if (outAspect > texAspect) {
    c.y *= texAspect / max(outAspect, 0.001);
  } else {
    c.x *= outAspect / max(texAspect, 0.001);
  }
  c += 0.5;
  return mirrorUv(vec2(c.x, 1.0 - c.y));
}

// Non-linear gravitational barrel / fisheye lens coordinate warp in Z-space
vec2 applyGravitationalLens(vec2 uv, float aspect, float barrel, float zoom, vec2 centerOffset) {
  vec2 p = (uv - 0.5 - centerOffset) * vec2(aspect, 1.0);
  float r2 = dot(p, p);
  float r = sqrt(r2);
  // Strong non-linear liquid-sphere refraction: edges stretch & curve outward in Z-space
  float lensFactor = 1.0 / max(0.22, 1.0 + barrel * r2 * (1.0 + 0.65 * r));
  vec2 wp = (p * lensFactor) / max(0.18, zoom);
  return wp / vec2(aspect, 1.0) + 0.5 + centerOffset;
}

// 20-tap GPU radial directional motion blur + aggressive radial RGB chromatic prism split
vec3 sampleOpticalWarp(
  sampler2D tex,
  float texAspect,
  vec2 uv,
  float outAspect,
  float barrel,
  float zoom,
  float blurAmt,
  float prismAmt,
  vec2 centerOffset
) {
  // Fast zero-loss 1-tap path during steady fullscreen gameplay
  if (blurAmt < 0.002 && abs(barrel) < 0.002 && prismAmt < 0.002 && abs(zoom - 1.0) < 0.002) {
    return texture(tex, coverUv(uv, outAspect, texAspect)).rgb;
  }

  vec2 p = (uv - 0.5 - centerOffset) * vec2(outAspect, 1.0);
  float r2 = dot(p, p);
  float radialBoost = 0.35 + 1.35 * r2;

  vec3 accum = vec3(0.0);
  float wSum = 0.0;

  // 20 radial shader taps radiating from screen center for genuine Z-axis hyperspace propulsion
  const int TAPS = 20;
  for (int i = 0; i < TAPS; i++) {
    float f = float(i) / float(TAPS - 1); // 0..1
    float signedOffset = (f - 0.32);       // Forward-biased streak tail
    float w = exp(-3.2 * (f - 0.35) * (f - 0.35));

    float tapZoom = zoom * (1.0 + signedOffset * blurAmt * 0.72 * radialBoost);
    float tapBarrel = barrel * (1.0 + signedOffset * blurAmt * 0.45);

    // Aggressive radial RGB prism split: R stretched out, G neutral, B pulled inward
    float pShift = prismAmt * (0.45 + 1.6 * r2);
    vec2 uvR = applyGravitationalLens(uv, outAspect, tapBarrel, tapZoom * (1.0 + pShift), centerOffset);
    vec2 uvG = applyGravitationalLens(uv, outAspect, tapBarrel, tapZoom, centerOffset);
    vec2 uvB = applyGravitationalLens(uv, outAspect, tapBarrel, tapZoom * (1.0 - pShift), centerOffset);

    float cr = texture(tex, coverUv(uvR, outAspect, texAspect)).r;
    float cg = texture(tex, coverUv(uvG, outAspect, texAspect)).g;
    float cb = texture(tex, coverUv(uvB, outAspect, texAspect)).b;

    accum += vec3(cr, cg, cb) * w;
    wSum += w;
  }

  return accum / max(wSum, 0.0001);
}

// Analytical SDF for Patio's exact canonical circle-grid logo:
// viewBox="0 0 24 24", outer circle r=9.2, grid lines at 9.1 & 14.9 (clipped inside r=9.2)
float evalPatioLogoStroke(vec2 p, float R, float pxSize) {
  float scale = 9.2 / max(R, 0.0001);
  vec2 q = p * scale;
  float pxUnit = pxSize * scale;

  float rDist = length(q);
  float dCircle = abs(rDist - 9.2) - 0.78;
  float dx = min(abs(q.x - 2.9), abs(q.x + 2.9)) - 0.72;
  float dy = min(abs(q.y - 2.9), abs(q.y + 2.9)) - 0.72;
  float dGrid = max(min(dx, dy), rDist - 8.95);

  float dLogo = min(dCircle, dGrid);
  return 1.0 - smoothstep(-pxUnit * 0.65, pxUnit * 0.65, dLogo);
}

float easeOutQuart(float t) {
  float x = clamp(t, 0.0, 1.0);
  return 1.0 - pow(1.0 - x, 4.0);
}

void main() {
  float aspect = uRes.x / max(uRes.y, 1.0);
  float minDim = min(uRes.x, uRes.y);
  vec2 centered = (gl_FragCoord.xy - 0.5 * uRes) / minDim;
  float r = length(centered);
  float pxSize = 1.0 / minDim;

  // 1) COLD-OPEN PLUNGE (0.0 -> 0.55s): burst straight out of Patio's obsidian curved liquid portal into World #1
  if (uOpenPlunge < 0.999) {
    float p = easeOutQuart(uOpenPlunge);
    float inv = 1.0 - p;
    float portalR = mix(0.06, 1.45, p);
    float ripple = 0.014 * inv * sin(atan(centered.y, centered.x) * 5.0 - uTime * 16.0);
    float dPortal = r - (portalR + ripple);
    float inside = 1.0 - smoothstep(-0.045 * inv - pxSize, 0.045 * inv + pxSize, dPortal);

    // World #1 snaps from wide fisheye portal zoom -> crisp 1.0x native gameplay
    float zoom = mix(0.46, 1.0, p);
    float barrel = 1.05 * inv * inv;
    float blurAmt = 0.58 * inv * inv;
    float prismAmt = 0.048 * inv * inv;

    vec3 worldCol = sampleOpticalWarp(uTexA, uAspectA, vUv, aspect, barrel, zoom, blurAmt, prismAmt, vec2(0.0));
    float ring = exp(-abs(dPortal) / max(0.012, 0.048 * inv)) * inv;
    vec3 ringCol = vec3(0.76, 0.90, 1.0) * ring * 1.1;

    vec3 col = mix(PATIO_BG, worldCol, inside) + ringCol;
    fragColor = vec4(col, 1.0);
    return;
  }

  // 2) WORLD-TO-WORLD 3D OPTICAL VERSE-JUMP (0.42s):
  //    World A plunges through Z-axis gravitational fisheye + 20-tap radial speed blur + RGB prism split;
  //    World B erupts from center through a curved refractive liquid-glass shockwave & snaps to crisp 1.0x!
  if (uJump > 0.001) {
    float j = clamp(uJump, 0.0, 1.0);
    float vel = pow(sin(PI * j), 1.25); // Sharp G-force velocity peak at midpoint j=0.5

    // Expanding curved liquid-glass portal sphere from screen center
    float portalProg = smoothstep(0.20, 0.78, j);
    float portalR = mix(0.0, 1.52, pow(portalProg, 0.88));
    float angle = atan(centered.y, centered.x);
    float ripple = 0.016 * vel * sin(angle * 6.0 + uTime * 22.0);
    float dRing = r - (portalR + ripple);

    // Local refractive water-sphere meniscus bend right along the portal boundary
    float ringZone = exp(-abs(dRing) / max(0.015, 0.065 * vel));
    vec2 radialDir = r > 0.0001 ? centered / r : vec2(0.0);
    vec2 meniscusUv = vUv - (radialDir / vec2(aspect, 1.0)) * ringZone * 0.032 * vel;

    // Outgoing World A: accelerating Z-axis gravitational plunge (edges stretch outward dramatically)
    float aAccel = pow(j, 1.45);
    float zoomA = 1.0 + 1.95 * aAccel;
    float barrelA = 1.15 * pow(j, 1.25);
    float blurA = 0.68 * vel + 0.24 * aAccel;
    float prismA = 0.055 * vel;
    vec3 colA = sampleOpticalWarp(uTexA, uAspectA, meniscusUv, aspect, barrelA, zoomA, blurA, prismA, vec2(0.0));

    // Incoming World B: erupts from center in wide fisheye Z-burst & snaps cleanly to crisp 1.0x steady
    float bProg = easeOutQuart(clamp((j - 0.20) / 0.80, 0.0, 1.0));
    float bInv = 1.0 - bProg;
    float zoomB = mix(0.42, 1.0, bProg);
    float barrelB = 1.10 * bInv * bInv;
    float blurB = 0.66 * bInv * bInv;
    float prismB = 0.052 * bInv * bInv;
    vec3 colB = sampleOpticalWarp(uTexB, uAspectB, meniscusUv, aspect, barrelB, zoomB, blurB, prismB, vec2(0.0));

    // Curved portal aperture mask (soft optical transition at peak velocity, crisp at edges)
    float edgeSoft = mix(0.012, 0.065, vel);
    float insideB = portalProg > 0.001 ? (1.0 - smoothstep(-edgeSoft, edgeSoft, dRing)) : 0.0;
    vec3 col = mix(colA, colB, insideB);

    // Liquid-glass Fresnel caustic shockwave punch (refracted cyan-white-violet prism halo)
    float ringSharp = exp(-abs(dRing) / max(0.008, 0.028 * vel)) * vel * step(0.01, portalProg);
    float ringR = exp(-abs(dRing - 0.012 * vel) / max(0.009, 0.030 * vel)) * vel * step(0.01, portalProg);
    float ringB = exp(-abs(dRing + 0.012 * vel) / max(0.009, 0.030 * vel)) * vel * step(0.01, portalProg);
    vec3 caustic = vec3(ringR * 0.95, ringSharp * 0.98, ringB * 1.15) * 0.72;

    // Subtle hyperspace energy vignette at peak warp velocity so center portal pops explosively
    float vig = 1.0 - 0.24 * vel * smoothstep(0.35, 1.15, r);
    col = col * vig + caustic;

    fragColor = vec4(col, 1.0);
    return;
  }

  // 3) SIGNATURE ENDING (2.4s): liquid-lens collapse into Patio's canonical circle-grid mark (r=9.2, lines 9.1/14.9)
  if (uOutro > 0.001) {
    float o = clamp(uOutro, 0.0, 1.0);
    // Phase 1 (0.0 -> 0.48): curved liquid-glass gravitational collapse into logo circle
    float cProg = easeOutQuart(clamp(o / 0.48, 0.0, 1.0));
    float cVel = sin(PI * clamp(o / 0.48, 0.0, 1.0));
    vec2 lp = centered - uLogoCenter;
    float lr = length(lp);

    float apertureR = mix(1.42, uLogoScale, cProg);
    float dAp = lr - apertureR;
    float insideAp = 1.0 - smoothstep(-pxSize * 1.6, pxSize * 1.6, dAp);

    // Gravitational inward liquid-lens pinch on the final world as it collapses into the Patio sphere
    float zoomOut = mix(1.0, 0.56, cProg);
    float barrelOut = 0.85 * cVel;
    float blurOut = 0.42 * cVel;
    float prismOut = 0.038 * cVel;
    vec2 centerShift = uLogoCenter * vec2(minDim / max(uRes.x, 1.0), minDim / max(uRes.y, 1.0));
    vec3 worldEnd = sampleOpticalWarp(uTexA, uAspectA, vUv, aspect, barrelOut, zoomOut, blurOut, prismOut, centerShift);

    // Cleanly darken interior into pure obsidian #060911 as the Patio circle-grid mark ignites
    float fadeInside = smoothstep(0.28, 0.52, o);
    vec3 insideCol = mix(worldEnd, PATIO_BG, fadeInside);
    vec3 col = mix(PATIO_BG, insideCol, insideAp);

    // Contracting liquid-glass shockwave ring turning into Patio's luminous white mark
    float collapseRing = exp(-abs(dAp) / max(0.008, 0.028 * cVel)) * cVel;
    col += vec3(0.75, 0.88, 1.0) * collapseRing * 0.85;

    // Soft ambient halo behind locked Patio mark
    float halo = exp(-lr / max(uLogoScale * 1.8, 0.01)) * 0.075 * fadeInside;
    col += vec3(0.62, 0.78, 1.0) * halo;

    // Canonical Patio circle-grid mark (exact r=9.2, grid lines 9.1 & 14.9 in 24x24 viewBox)
    float currentR = mix(uLogoScale * 1.15, uLogoScale, cProg);
    float logoStroke = evalPatioLogoStroke(lp, currentR, pxSize);
    float strokeAlpha = smoothstep(0.22, 0.48, o);
    col = mix(col, vec3(1.0), logoStroke * strokeAlpha);

    fragColor = vec4(col, 1.0);
    return;
  }

  // 4) STEADY FULLSCREEN GAMEPLAY: 100% crisp, untouched, rock-steady 1.0x native 30fps!
  vec3 steady = texture(uTexA, coverUv(vUv, aspect, uAspectA)).rgb;
  fragColor = vec4(steady, 1.0);
}
