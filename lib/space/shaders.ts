/** GLSL for the space flight. Colours are authored directly in display space. */

// Gas clouds. Four layers of the same noise, each zooming out from the
// vanishing point and fading before it recycles, so the camera keeps flying
// into new cloud and never sees a loop.
export const skyVert = /* glsl */ `
void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }
`;

export const skyFrag = /* glsl */ `
precision highp float;
uniform sampler2D uNoise;
uniform vec2 uRes;
uniform vec2 uVp;
uniform float uDrift;
uniform float uRoll;
uniform float uGlow;

void main() {
  vec2 uv = (gl_FragCoord.xy / uRes) * 2.0 - 1.0 - uVp;
  uv.x *= uRes.x / uRes.y;
  float c = cos(uRoll), s = sin(uRoll);
  uv = mat2(c, -s, s, c) * uv;

  vec3 col = vec3(0.014, 0.016, 0.027);
  float shade = 1.0;

  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float cyc = uDrift + fi * 0.25;
    float d = fract(cyc);
    float id = floor(cyc) * 1.7 + fi * 3.1;
    float zoom = exp2(mix(0.9, -2.1, d));
    float fade = smoothstep(0.0, 0.4, d) * (1.0 - smoothstep(0.62, 1.0, d));

    vec2 p = uv * zoom * 0.42 + vec2(fract(id * 0.371), fract(id * 0.713));
    vec2 w = texture2D(uNoise, p * 0.8).rg - 0.5;
    float n = texture2D(uNoise, p + w * 0.24).r;
    n = n * 0.76 + texture2D(uNoise, p * 3.7 + w * 0.5).g * 0.24;
    float lane = texture2D(uNoise, p * 1.6 + w * 0.3 + 0.37).b;

    float cloud = smoothstep(0.46, 0.92, n);
    float hue = smoothstep(-0.22, 0.24, w.x);
    vec3 cold = mix(vec3(0.05, 0.22, 0.34), vec3(0.20, 0.12, 0.40), smoothstep(-0.15, 0.2, w.y));
    vec3 warm = vec3(0.62, 0.20, 0.09);
    vec3 gas = mix(cold, warm, hue * hue);
    gas += vec3(0.75, 0.50, 0.30) * pow(cloud, 4.0) * 0.6;

    col += gas * cloud * fade * (0.72 + uGlow * 0.55);
    shade *= 1.0 - fade * smoothstep(0.6, 0.95, lane) * 0.5;
  }

  col *= shade;
  float r = length(uv);
  col *= 1.0 - smoothstep(0.7, 2.1, r) * 0.55;
  // Dither, otherwise the dark gradients band.
  float dn = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  col += (dn - 0.5) / 160.0;
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;

// Stars. One instanced quad per star, stretched between where the star is and
// where it was a moment ago. Slow flight gives points, a surge gives trails.
export const starVert = /* glsl */ `
attribute vec4 aStar;  // x, y, depth phase, size
attribute vec3 aTint;
uniform float uTravel;
uniform float uDepth;
uniform float uStreak;
uniform vec2 uRes;
uniform float uPx;
varying vec2 vP;
varying float vLen;
varying float vW;
varying float vA;
varying vec3 vTint;

void main() {
  float s = fract(aStar.z + uTravel / uDepth);
  float dist = uDepth * (1.0 - s) + 0.6;
  vec4 a = projectionMatrix * viewMatrix * vec4(aStar.xy, -dist, 1.0);
  vec4 b = projectionMatrix * viewMatrix * vec4(aStar.xy, -dist - uStreak, 1.0);
  vec2 pa = a.xy / a.w * uRes * 0.5;
  vec2 pb = b.xy / b.w * uRes * 0.5;
  vec2 dv = pa - pb;
  float len = length(dv);
  vec2 dir = len > 0.001 ? dv / len : vec2(1.0, 0.0);
  vec2 nrm = vec2(-dir.y, dir.x);

  float want = aStar.w * 64.0 / dist;
  float w = clamp(want, 0.75, 2.6) * uPx;
  float pad = w * 2.2;
  float along = mix(-pad, len + pad, position.x);
  float side = position.y * pad;
  vec2 px = pb + dir * along + nrm * side;

  vP = vec2(along, side);
  vLen = len;
  vW = w;
  vTint = aTint;
  vA = min(1.0, want / 0.75)
     * smoothstep(0.0, 0.3, s)
     * smoothstep(1.2, 7.0, dist)
     / (1.0 + len * 0.006 / uPx);
  gl_Position = vec4(px / (uRes * 0.5), 0.0, 1.0);
  gl_Position.z = a.z / a.w;
  if (a.w < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
`;

export const starFrag = /* glsl */ `
precision highp float;
uniform float uBright;
varying vec2 vP;
varying float vLen;
varying float vW;
varying float vA;
varying vec3 vTint;
void main() {
  float h = clamp(vP.x, 0.0, vLen);
  float d = length(vP - vec2(h, 0.0)) / vW;
  float body = exp(-d * d * 1.6);
  float taper = vLen < vW ? 1.0 : mix(0.02, 1.0, pow(h / vLen, 1.6));
  gl_FragColor = vec4(vTint, body * taper * vA * uBright);
}
`;

// Fixed far stars: they do not stream, which gives the eye something to judge
// the speed of everything else against.
export const farVert = /* glsl */ `
attribute float aSize;
attribute float aPhase;
uniform float uPx;
uniform float uTime;
varying float vA;
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uPx;
  vA = 0.55 + 0.25 * sin(uTime * (0.4 + aPhase) + aPhase * 40.0);
}
`;

export const farFrag = /* glsl */ `
precision mediump float;
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  gl_FragColor = vec4(0.86, 0.89, 1.0, exp(-d * d * 4.0) * vA);
}
`;

// Galaxy: a shaded disc for the glow, plus points on the same spiral.
export const discVert = /* glsl */ `
varying vec2 vP;
void main() {
  vP = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const galaxyFrag = /* glsl */ `
precision highp float;
uniform sampler2D uNoise;
uniform float uGlow;
varying vec2 vP;
void main() {
  float r = length(vP);
  if (r > 1.0) discard;
  float th = atan(vP.y, vP.x);
  float n = texture2D(uNoise, vP * 0.55 + 0.21).r;
  float f = texture2D(uNoise, vP * 1.9 + 0.63).g;
  float phase = 2.0 * th + 6.5 * log(r + 0.05) + (n - 0.5) * 1.8;
  float arm = pow(0.5 + 0.5 * cos(phase), 2.4);
  float dust = pow(0.5 + 0.5 * cos(phase + 1.25), 6.0) * smoothstep(0.08, 0.25, r);
  float disc = exp(-r * 3.0) * (1.0 - smoothstep(0.55, 1.0, r));
  float light = disc * (0.16 + arm * (0.45 + f * 1.1)) * (1.0 - dust * 0.75);
  float core = exp(-r * r * 90.0) * 1.15 + exp(-r * 11.0) * 0.6;
  vec3 col = mix(vec3(0.42, 0.56, 1.0), vec3(1.0, 0.72, 0.46), exp(-r * 4.2)) * light * 1.5;
  col += vec3(1.0, 0.33, 0.40) * disc * arm * smoothstep(0.62, 0.85, f) * 0.55;
  col += vec3(1.0, 0.86, 0.66) * core;
  gl_FragColor = vec4(col * (0.85 + uGlow * 0.55), 1.0);
}
`;

export const galaxyPointVert = /* glsl */ `
attribute vec3 aTint;
attribute float aSize;
uniform float uPx;
varying vec3 vTint;
void main() {
  vTint = aTint;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uPx;
}
`;

export const galaxyPointFrag = /* glsl */ `
precision mediump float;
uniform float uGlow;
varying vec3 vTint;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  gl_FragColor = vec4(vTint, exp(-d * d * 3.5) * (0.5 + uGlow * 0.35));
}
`;

// Shells of blown-off gas that the camera flies through the middle of.
export const shellFrag = /* glsl */ `
precision highp float;
uniform sampler2D uNoise;
uniform vec3 uTint;
uniform float uSeed;
uniform float uAlpha;
varying vec2 vP;
void main() {
  float r = length(vP);
  if (r > 1.0) discard;
  float a = texture2D(uNoise, vP * 0.35 + uSeed).r;
  float b = texture2D(uNoise, vP * 1.3 + uSeed * 1.7).b;
  float edge = r - 0.74 - (a - 0.5) * 0.26;
  float wall = exp(-edge * edge * 520.0) + exp(-edge * edge * 60.0) * 0.28;
  float torn = smoothstep(0.25, 0.85, a * 0.55 + b * 0.55);
  float g = wall * torn * (1.0 - smoothstep(0.88, 1.0, r));
  gl_FragColor = vec4(mix(uTint, vec3(1.0, 0.9, 0.8), g * 0.3) * g * uAlpha, 1.0);
}
`;

export const planetVert = /* glsl */ `
varying vec3 vN;
varying vec3 vW;
varying vec3 vO;
void main() {
  vO = normalize(position);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const planetFrag = /* glsl */ `
precision highp float;
uniform sampler2D uNoise;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
uniform vec3 uAir;
uniform vec3 uSun;
uniform float uGas;
uniform float uSeed;
uniform float uFade;
uniform float uGlow;
uniform vec3 uCentre;
uniform float uRadius;
uniform vec3 uRingN;
uniform vec2 uRing;   // inner and outer radius, 0 when there is no ring
varying vec3 vN;
varying vec3 vW;
varying vec3 vO;

vec3 tri(vec3 p, vec3 n) {
  vec3 w = pow(abs(n), vec3(4.0));
  w /= w.x + w.y + w.z;
  return texture2D(uNoise, p.yz + uSeed).rgb * w.x
       + texture2D(uNoise, p.zx + uSeed * 1.3).rgb * w.y
       + texture2D(uNoise, p.xy + uSeed * 1.7).rgb * w.z;
}

void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  vec3 surf;

  if (uGas > 0.5) {
    vec3 flow = tri(vO * vec3(0.45, 1.5, 0.45), vO);
    vec3 fine = tri(vO * vec3(0.9, 4.0, 0.9) + flow * 0.1, vO);
    float lat = vO.y + (flow.r - 0.5) * 0.13 + (fine.g - 0.5) * 0.05;
    float band = texture2D(uNoise, vec2(uSeed, lat * 0.62)).r;
    float thin = texture2D(uNoise, vec2(uSeed + 0.4, lat * 2.3)).g;
    surf = mix(uA, uB, smoothstep(0.25, 0.65, band));
    surf = mix(surf, uC, smoothstep(0.45, 0.9, thin) * 0.6);
    surf *= 0.82 + fine.r * 0.36;
    surf *= 1.0 - smoothstep(0.65, 1.0, abs(vO.y)) * 0.35;
  } else {
    vec3 big = tri(vO * 0.55, vO);
    vec3 small = tri(vO * 2.1 + big * 0.12, vO);
    float h = big.r * 0.65 + small.b * 0.35;
    surf = mix(uA, uB, smoothstep(0.32, 0.62, h));
    surf = mix(surf, uC, smoothstep(0.62, 0.85, h + (small.g - 0.5) * 0.2));
    // Relief from the height field, so the terminator breaks up.
    vec3 dx = dFdx(vW), dy = dFdy(vW);
    vec3 r1 = cross(dy, N), r2 = cross(N, dx);
    float det = dot(dx, r1);
    vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
    N = normalize(abs(det) * N - uRadius * 0.045 * grad);
  }

  float ndl = dot(N, uSun);
  float day = smoothstep(-0.06, 0.75, ndl);

  if (uRing.y > 0.0) {
    float denom = dot(uSun, uRingN);
    if (abs(denom) > 1e-4) {
      float t = dot(uCentre - vW, uRingN) / denom;
      if (t > 0.0) {
        float q = length(vW + uSun * t - uCentre) / uRadius;
        float in_ = smoothstep(uRing.x, uRing.x + 0.05, q) * (1.0 - smoothstep(uRing.y - 0.05, uRing.y, q));
        day *= 1.0 - in_ * (0.35 + texture2D(uNoise, vec2(q * 0.9, 0.37)).r * 0.5);
      }
    }
  }

  float rim = pow(1.0 - max(dot(normalize(vN), V), 0.0), 3.2);
  float lit = smoothstep(-0.25, 0.6, dot(normalize(vN), uSun));
  vec3 col = surf * (day * 1.18 + 0.012);
  col += uAir * rim * lit * (0.75 + uGlow * 0.6);
  gl_FragColor = vec4(col, uFade);
}
`;

export const airFrag = /* glsl */ `
precision highp float;
uniform vec3 uAir;
uniform vec3 uSun;
uniform float uFade;
uniform float uGlow;
varying vec3 vN;
varying vec3 vW;
void main() {
  vec3 N = normalize(vN);
  float f = -dot(N, normalize(cameraPosition - vW));
  float a = smoothstep(0.0, 0.42, f);
  float lit = smoothstep(-0.35, 0.7, dot(N, uSun));
  gl_FragColor = vec4(uAir * a * a * lit * uFade * (0.7 + uGlow * 0.7), 1.0);
}
`;

export const ringVert = /* glsl */ `
varying vec2 vP;
varying vec3 vW;
void main() {
  vP = position.xy;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const ringFrag = /* glsl */ `
precision highp float;
uniform sampler2D uNoise;
uniform vec3 uTint;
uniform vec3 uSun;
uniform vec3 uCentre;
uniform float uRadius;
uniform vec2 uRing;
uniform float uFade;
uniform float uGlow;
varying vec2 vP;
varying vec3 vW;
void main() {
  float q = length(vP);
  float k = (q - uRing.x) / (uRing.y - uRing.x);
  float a = texture2D(uNoise, vec2(q * 0.9, 0.37)).r;
  float b = texture2D(uNoise, vec2(q * 4.6, 0.71)).g;
  float dens = smoothstep(0.0, 0.06, k) * (1.0 - smoothstep(0.93, 1.0, k));
  dens *= 0.25 + a * 0.6 + b * 0.35;
  dens *= 1.0 - 0.92 * smoothstep(0.03, 0.015, abs(k - 0.64));
  dens *= mix(0.45, 1.0, smoothstep(0.1, 0.35, k));

  vec3 rel = vW - uCentre;
  float along = dot(rel, uSun);
  float off = sqrt(max(dot(rel, rel) - along * along, 0.0)) / uRadius;
  float shadow = along < 0.0 ? smoothstep(0.96, 1.03, off) : 1.0;

  vec3 col = uTint * (0.65 + b * 0.5) * (shadow * (1.0 + uGlow * 0.35) + 0.03);
  gl_FragColor = vec4(col, clamp(dens, 0.0, 0.94) * uFade);
}
`;
