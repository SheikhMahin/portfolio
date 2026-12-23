"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import * as THREE from "three";
import { useAudioEngine } from "@/components/AudioProvider";
import * as glsl from "@/lib/space/shaders";

const STAR_DEPTH = 170;
const FAR_Z = -300;

/** Small seeded generator, so the sky is the same on every visit. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tileable fractal noise: two soft channels (r, g) and one ridged (b). */
function noiseTexture(size: number): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const field = new Float32Array(size * size);

  for (let ch = 0; ch < 3; ch += 1) {
    field.fill(0);
    let amp = 1;
    for (let oct = 0; oct < 6; oct += 1) {
      const cells = 4 << oct;
      const rand = rng(911 + ch * 71 + oct * 13);
      const lattice = Float32Array.from({ length: cells * cells }, rand);
      for (let y = 0; y < size; y += 1) {
        const fy = (y / size) * cells;
        const y0 = Math.floor(fy);
        const ty = fy - y0;
        const sy = ty * ty * (3 - 2 * ty);
        const row0 = y0 * cells;
        const row1 = ((y0 + 1) % cells) * cells;
        for (let x = 0; x < size; x += 1) {
          const fx = (x / size) * cells;
          const x0 = Math.floor(fx);
          const tx = fx - x0;
          const sx = tx * tx * (3 - 2 * tx);
          const x1 = (x0 + 1) % cells;
          const top = lattice[row0 + x0] + (lattice[row0 + x1] - lattice[row0 + x0]) * sx;
          const bot = lattice[row1 + x0] + (lattice[row1 + x1] - lattice[row1 + x0]) * sx;
          const v = top + (bot - top) * sy;
          field[y * size + x] += amp * (ch === 2 ? 1 - Math.abs(v * 2 - 1) : v);
        }
      }
      amp *= 0.52;
    }
    let lo = Infinity;
    let hi = -Infinity;
    for (const v of field) {
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    const span = hi - lo || 1;
    for (let i = 0; i < field.length; i += 1) {
      data[i * 4 + ch] = ((field[i] - lo) / span) * 255;
    }
  }
  for (let i = 3; i < data.length; i += 4) data[i] = 255;

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

interface World {
  radius: number;
  lane: [number, number];
  start: number;
  gas: boolean;
  colors: [string, string, string];
  air: string;
  tilt: [number, number];
  ring?: { inner: number; outer: number; tint: string };
}

// `start` spreads the worlds along the route so one is usually in view.
const WORLDS: World[] = [
  {
    radius: 6.2,
    lane: [19, 9],
    start: 0.66,
    gas: true,
    colors: ["#8a5a3c", "#e2bd8c", "#f3e3c4"],
    air: "#e8b27a",
    tilt: [0.42, -0.38],
    ring: { inner: 1.35, outer: 2.45, tint: "#d9c3a0" },
  },
  {
    radius: 4.4,
    lane: [-15, 10],
    start: 0.4,
    gas: false,
    colors: ["#12344f", "#3f7f95", "#dfeef0"],
    air: "#58b8ff",
    tilt: [0.2, 0.3],
  },
  {
    radius: 2.6,
    lane: [16, -11],
    start: 0.14,
    gas: false,
    colors: ["#4a1c12", "#a34a26", "#e09a62"],
    air: "#ff7a45",
    tilt: [-0.15, 0.2],
  },
  {
    radius: 5.4,
    lane: [-18, -8],
    start: 0.9,
    gas: true,
    colors: ["#2b2350", "#6a5aa8", "#b9b2e6"],
    air: "#9a86ff",
    tilt: [-0.5, 0.5],
    ring: { inner: 1.6, outer: 2.0, tint: "#a9a4c8" },
  },
];

/**
 * One continuous flight behind the whole site. Mounted once in the root layout,
 * so changing page never restarts the journey or the music.
 */
export function SpaceFlight() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const scrimRef = useRef<HTMLDivElement | null>(null);
  const { getAudioTelemetry } = useAudioEngine();
  const [failed, setFailed] = useState(false);

  const pathname = usePathname();
  const onHomeRef = useRef(pathname === "/");
  const redrawRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    onHomeRef.current = pathname === "/";
    redrawRef.current?.();
  }, [pathname]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !small,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => setFailed(true));
      return;
    }
    let pixelRatio = Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.5);
    const canvas = renderer.domElement;
    canvas.style.cssText = "display:block;width:100%;height:100%";
    host.appendChild(canvas);

    const junk: { dispose: () => void }[] = [];
    const keep = <T extends { dispose: () => void }>(x: T): T => {
      junk.push(x);
      return x;
    };

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 900);
    const rand = rng(20071010);

    // Shared uniforms: updated once per frame, read by every material.
    const uNoise = { value: keep(noiseTexture(small ? 256 : 512)) };
    const uRes = { value: new THREE.Vector2(1, 1) };
    const uPx = { value: pixelRatio };
    const uGlow = { value: 0 };
    const uTime = { value: 0 };
    const uSun = { value: new THREE.Vector3(-0.62, 0.5, 0.42).normalize() };

    // Gas
    const skyUniforms = {
      uNoise,
      uRes,
      uGlow,
      uVp: { value: new THREE.Vector2() },
      uDrift: { value: 0.2 },
      uRoll: { value: 0 },
    };
    const sky = new THREE.Mesh(
      keep(new THREE.PlaneGeometry(2, 2)),
      keep(
        new THREE.ShaderMaterial({
          vertexShader: glsl.skyVert,
          fragmentShader: glsl.skyFrag,
          uniforms: skyUniforms,
          depthTest: false,
          depthWrite: false,
        })
      )
    );
    sky.frustumCulled = false;
    sky.renderOrder = -10;
    scene.add(sky);

    // Far stars
    const farCount = small ? 420 : 1100;
    const farPos = new Float32Array(farCount * 3);
    const farSize = new Float32Array(farCount);
    const farPhase = new Float32Array(farCount);
    for (let i = 0; i < farCount; i += 1) {
      farPos.set([(rand() - 0.5) * 1150, (rand() - 0.5) * 660, -500], i * 3);
      farSize[i] = 1.2 + Math.pow(rand(), 5) * 3.4;
      farPhase[i] = rand();
    }
    const farGeo = keep(new THREE.BufferGeometry());
    farGeo.setAttribute("position", new THREE.BufferAttribute(farPos, 3));
    farGeo.setAttribute("aSize", new THREE.BufferAttribute(farSize, 1));
    farGeo.setAttribute("aPhase", new THREE.BufferAttribute(farPhase, 1));
    const far = new THREE.Points(
      farGeo,
      keep(
        new THREE.ShaderMaterial({
          vertexShader: glsl.farVert,
          fragmentShader: glsl.farFrag,
          uniforms: { uPx, uTime },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    far.renderOrder = -9;
    scene.add(far);

    // Galaxy
    const galaxy = new THREE.Group();
    galaxy.rotation.set(-1.02, 0.3, 0.22);
    const galaxySpin = new THREE.Group();
    galaxy.add(galaxySpin);
    scene.add(galaxy);

    const disc = new THREE.Mesh(
      keep(new THREE.PlaneGeometry(2, 2)),
      keep(
        new THREE.ShaderMaterial({
          vertexShader: glsl.discVert,
          fragmentShader: glsl.galaxyFrag,
          uniforms: { uNoise, uGlow },
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    disc.renderOrder = -8;
    galaxySpin.add(disc);

    const gCount = small ? 2200 : 6500;
    const gPos = new Float32Array(gCount * 3);
    const gTint = new Float32Array(gCount * 3);
    const gSize = new Float32Array(gCount);
    const tint = new THREE.Color();
    const warm = new THREE.Color("#ffd9a8");
    const cool = new THREE.Color("#a9c4ff");
    for (let i = 0; i < gCount; i += 1) {
      const r = 0.04 + Math.pow(rand(), 1.5) * 0.92;
      const scatter = (rand() + rand() + rand() - 1.5) * (rand() < 0.3 ? 2.2 : 0.62);
      const a = (i % 2) * Math.PI - 3.25 * Math.log(r + 0.05) + scatter;
      const thick = (rand() + rand() - 1) * 0.05 * (1.2 - r);
      gPos.set([Math.cos(a) * r, Math.sin(a) * r, thick], i * 3);
      tint.lerpColors(warm, cool, Math.min(1, r * 1.7));
      if (rand() < 0.035) tint.set("#ff8a9a");
      const lum = 0.35 + rand() * 0.65;
      gTint.set([tint.r * lum, tint.g * lum, tint.b * lum], i * 3);
      gSize[i] = 1.1 + Math.pow(rand(), 6) * 3;
    }
    const gGeo = keep(new THREE.BufferGeometry());
    gGeo.setAttribute("position", new THREE.BufferAttribute(gPos, 3));
    gGeo.setAttribute("aTint", new THREE.BufferAttribute(gTint, 3));
    gGeo.setAttribute("aSize", new THREE.BufferAttribute(gSize, 1));
    const gPoints = new THREE.Points(
      gGeo,
      keep(
        new THREE.ShaderMaterial({
          vertexShader: glsl.galaxyPointVert,
          fragmentShader: glsl.galaxyPointFrag,
          uniforms: { uPx, uGlow },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    gPoints.renderOrder = -7;
    galaxySpin.add(gPoints);

    // Gas shells
    const shellGeo = keep(new THREE.PlaneGeometry(2, 2));
    const shells = ["#ff5a24", "#1f9fc4", "#8b4fd0"].map((color, i) => {
      const uAlpha = { value: 0 };
      const mesh = new THREE.Mesh(
        shellGeo,
        keep(
          new THREE.ShaderMaterial({
            vertexShader: glsl.discVert,
            fragmentShader: glsl.shellFrag,
            uniforms: {
              uNoise,
              uAlpha,
              uTint: { value: new THREE.Color().setStyle(color, THREE.LinearSRGBColorSpace) },
              uSeed: { value: 0.17 + i * 0.29 },
            },
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
          })
        )
      );
      mesh.scale.setScalar(34 + i * 5);
      mesh.rotation.set(0.25 - i * 0.2, -0.3 + i * 0.28, i);
      mesh.position.set((i - 1) * 7, (1 - i) * 4, 0);
      mesh.renderOrder = -6;
      scene.add(mesh);
      return { mesh, uAlpha, start: i / 3, spin: i % 2 ? -0.03 : 0.04 };
    });

    // Planets
    const sphere = keep(new THREE.SphereGeometry(1, small ? 48 : 80, small ? 32 : 56));
    const raw = (hex: string) =>
      new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
    const planets = WORLDS.map((w, i) => {
      const group = new THREE.Group();
      group.rotation.set(w.tilt[0], 0, w.tilt[1]);
      group.scale.setScalar(w.radius);
      const uFade = { value: 0 };
      const uCentre = { value: new THREE.Vector3() };
      const uRadius = { value: w.radius };
      const uAir = { value: raw(w.air) };
      const uRing = {
        value: new THREE.Vector2(w.ring?.inner ?? 0, w.ring?.outer ?? 0),
      };
      const body = new THREE.Mesh(
        sphere,
        keep(
          new THREE.ShaderMaterial({
            vertexShader: glsl.planetVert,
            fragmentShader: glsl.planetFrag,
            uniforms: {
              uNoise, uSun, uGlow, uFade, uCentre, uRadius, uAir, uRing,
              uA: { value: raw(w.colors[0]) },
              uB: { value: raw(w.colors[1]) },
              uC: { value: raw(w.colors[2]) },
              uGas: { value: w.gas ? 1 : 0 },
              uSeed: { value: 0.13 + i * 0.23 },
              uRingN: { value: new THREE.Vector3(0, 1, 0).applyEuler(group.rotation) },
            },
            transparent: true,
          })
        )
      );
      body.renderOrder = 1;
      group.add(body);

      const air = new THREE.Mesh(
        sphere,
        keep(
          new THREE.ShaderMaterial({
            vertexShader: glsl.planetVert,
            fragmentShader: glsl.airFrag,
            uniforms: { uAir, uSun, uFade, uGlow },
            side: THREE.BackSide,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        )
      );
      air.scale.setScalar(1.09);
      air.renderOrder = 2;
      group.add(air);

      if (w.ring) {
        const ring = new THREE.Mesh(
          keep(new THREE.RingGeometry(w.ring.inner, w.ring.outer, 160, 1)),
          keep(
            new THREE.ShaderMaterial({
              vertexShader: glsl.ringVert,
              fragmentShader: glsl.ringFrag,
              uniforms: {
                uNoise, uSun, uCentre, uRadius, uRing, uFade, uGlow,
                uTint: { value: raw(w.ring.tint) },
              },
              side: THREE.DoubleSide,
              transparent: true,
              depthWrite: false,
            })
          )
        );
        ring.rotation.x = -Math.PI / 2;
        ring.renderOrder = 3;
        group.add(ring);
      }
      scene.add(group);
      return { w, group, body, uFade, uCentre };
    });

    // Passing stars
    const starCount = small ? 900 : 2200;
    const starData = new Float32Array(starCount * 4);
    const starTint = new Float32Array(starCount * 3);
    const tints = ["#ffffff", "#ffffff", "#dfe8ff", "#c3d5ff", "#fff1dc", "#ffd3a1"].map(raw);
    for (let i = 0; i < starCount; i += 1) {
      const a = rand() * Math.PI * 2;
      const r = 3 + Math.sqrt(rand()) * 62;
      starData.set(
        [Math.cos(a) * r, Math.sin(a) * r * 0.72, rand(), 0.35 + Math.pow(rand(), 3) * 1.5],
        i * 4
      );
      const c = tints[Math.floor(rand() * tints.length)];
      starTint.set([c.r, c.g, c.b], i * 3);
    }
    const starGeo = keep(new THREE.InstancedBufferGeometry());
    starGeo.instanceCount = starCount;
    starGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)
    );
    starGeo.setIndex([0, 1, 2, 0, 2, 3]);
    starGeo.setAttribute("aStar", new THREE.InstancedBufferAttribute(starData, 4));
    starGeo.setAttribute("aTint", new THREE.InstancedBufferAttribute(starTint, 3));
    const starUniforms = {
      uRes,
      uPx,
      uTravel: { value: 0 },
      uDepth: { value: STAR_DEPTH },
      uStreak: { value: 0.5 },
      uBright: { value: 0.8 },
    };
    const stars = new THREE.Mesh(
      starGeo,
      keep(
        new THREE.ShaderMaterial({
          vertexShader: glsl.starVert,
          fragmentShader: glsl.starFrag,
          uniforms: starUniforms,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    stars.frustumCulled = false;
    stars.renderOrder = 4;
    scene.add(stars);

    // Flight state
    let travel = 0;
    let time = 0;
    let speed = 9;
    let swell = 0;
    let surge = 0;
    let calm = 0;
    let scrollPush = 0;
    let lastScroll = window.scrollY;
    const pointer = { x: 0, y: 0 };
    const vp = new THREE.Vector3();
    const wrap = (x: number) => x - Math.floor(x);

    const resize = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      uRes.value.set(canvas.width, canvas.height);
      uPx.value = pixelRatio;
    };

    const draw = (dt: number) => {
      const tel = getAudioTelemetry();
      const ease = (k: number) => 1 - Math.exp(-k * dt);
      time += dt;

      // Swell follows the loudness over a few seconds; surge follows the beat,
      // jumping up fast and letting go slowly so it reads as thrust, not flicker.
      const beat = tel.active ? tel.beat : 0;
      swell += ((tel.active ? 0.35 + tel.amplitude : 0) - swell) * ease(0.9);
      surge += (beat - surge) * ease(beat > surge ? 16 : 2.6);

      const y = window.scrollY;
      const moved = dt > 0 ? Math.min(1, Math.abs(y - lastScroll) / dt / 2600) : 0;
      lastScroll = y;
      scrollPush += (moved - scrollPush) * ease(moved > scrollPush ? 9 : 2);

      const vh = window.innerHeight;
      const calmTarget = onHomeRef.current
        ? Math.min(1, Math.max(0, (y - vh * 0.3) / (vh * 0.5)))
        : 1;
      calm = dt === 0 ? calmTarget : calm + (calmTarget - calm) * ease(5);
      if (scrimRef.current) scrimRef.current.style.opacity = (calm * 0.64).toFixed(3);

      const target = 8 + swell * 16 + surge * 42 + scrollPush * 30;
      speed += (target - speed) * ease(7);
      travel += speed * dt;

      uTime.value = time;
      uGlow.value = surge * 0.8 + swell * 0.25;
      starUniforms.uTravel.value = travel;
      starUniforms.uStreak.value = Math.max(0.05, (speed - 7) * 0.17);
      starUniforms.uBright.value = 0.82 + surge * 0.35;

      // Camera: a slow wander, a lean into the pointer, wider lens on a surge.
      const fov = 58 + surge * 9 + scrollPush * 4;
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      camera.position.x += (pointer.x * 1.6 + Math.sin(time * 0.11) * 1.4 - camera.position.x) * ease(1.6);
      camera.position.y += (-pointer.y * 1.0 + Math.sin(time * 0.083 + 1) * 0.9 - camera.position.y) * ease(1.6);
      camera.rotation.set(
        Math.sin(time * 0.07) * 0.03 - pointer.y * 0.012,
        Math.sin(time * 0.053 + 2) * 0.05 - pointer.x * 0.018,
        Math.sin(time * 0.061) * 0.07
      );
      camera.updateMatrixWorld();

      vp.set(camera.position.x, camera.position.y, -800).project(camera);
      skyUniforms.uVp.value.set(vp.x, vp.y);
      skyUniforms.uRoll.value = camera.rotation.z;
      skyUniforms.uDrift.value = 0.2 + travel * 0.00095;

      const narrow = Math.min(1, Math.max(0.42, camera.aspect / 1.45));

      // The galaxy is the destination: always ahead, looming and receding.
      const near = 0.5 - 0.5 * Math.cos(travel * 0.0011);
      galaxy.position.set(66 * narrow - near * 10, 47 - near * 6, -210 + near * 55);
      galaxy.scale.setScalar(62 * (0.72 + narrow * 0.28));
      galaxySpin.rotation.z = -time * 0.018 - travel * 0.00035;

      for (const s of shells) {
        const p = wrap(s.start + travel / 620);
        s.mesh.position.z = -290 + p * 290;
        s.mesh.rotation.z += s.spin * dt;
        s.uAlpha.value =
          Math.min(1, p / 0.35) * Math.min(1, (1 - p) / 0.14) * (0.2 + swell * 0.16 + surge * 0.26);
      }

      for (const p of planets) {
        const k = wrap(p.w.start + travel / 1500);
        // Ease-in: distant worlds hang, then slide by.
        const z = FAR_Z * (1 - k) + 8;
        p.group.position.set(p.w.lane[0] * narrow, p.w.lane[1], z);
        p.group.visible = z < 2;
        p.uCentre.value.copy(p.group.position);
        p.uFade.value = Math.min(1, k / 0.12);
        p.body.rotation.y = time * (p.w.gas ? 0.05 : 0.03) + p.w.start * 9;
      }

      renderer.render(scene, camera);
    };

    resize();

    let raf = 0;
    let last = 0;
    let frames = 0;
    let spent = 0;
    let before = 0; // frame time ahead of the last resolution drop
    let settled = false;

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const gap = now - last;
      last = now;
      draw(Math.min(0.05, gap / 1000));

      // If the machine can't keep up, render fewer pixels. If that doesn't buy
      // any speed the limit is elsewhere (a 30 Hz screen, battery saver), so
      // put the sharpness back and leave it.
      if (settled || gap > 200) return;
      frames += 1;
      spent += gap;
      if (frames < 90) return;
      const mean = spent / frames;
      frames = 0;
      spent = 0;
      if (before && mean > before * 0.88) {
        pixelRatio /= 0.8;
        settled = true;
        resize();
      } else if (mean > 21 && pixelRatio > 0.75) {
        before = mean;
        pixelRatio *= 0.8;
        resize();
      } else {
        before = 0;
      }
    };
    const play = () => {
      if (still || raf || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const pause = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      pause();
    };
    const onContextRestored = () => {
      resize();
      draw(0);
      play();
    };
    const onVisibility = () => (document.hidden ? pause() : play());
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const redrawStill = () => draw(0);
    const observer = new ResizeObserver(() => {
      resize();
      if (!raf) draw(0);
    });
    observer.observe(host);
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointermove", onPointer, { passive: true });

    if (still) {
      // Reduced motion: one still frame, only the text scrim follows the scroll.
      redrawRef.current = redrawStill;
      window.addEventListener("scroll", redrawStill, { passive: true });
    }
    draw(0);
    play();

    return () => {
      pause();
      redrawRef.current = null;
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", redrawStill);
      junk.forEach((j) => j.dispose());
      renderer.dispose();
      canvas.remove();
    };
  }, [getAudioTelemetry]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-obsidian">
      {failed && <div className="space-fallback absolute inset-0" />}
      <div ref={hostRef} className="absolute inset-0" />
      <div ref={scrimRef} className="absolute inset-0 bg-obsidian" style={{ opacity: 0 }} />
    </div>
  );
}
