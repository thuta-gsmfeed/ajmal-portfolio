"use client";

/* Shader uniforms are GPU-side state that the frame loop mutates by design. */

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";

/** `gain` is the one-off fade-in after the leader; `opacity` belongs to scroll. */
export type StarState = { warp: number; opacity: number; gain: number };

const DEPTH = 70;

/* Deterministic PRNG so the sky is the same on every visit. */
function mulberry(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COMMON = /* glsl */ `
  uniform float uTravel;
  uniform float uDepth;
  float depthOf(float z) { return mod(-z - uTravel, uDepth); }
`;

function Stars({ state, count }: { state: RefObject<StarState>; count: number }) {
  const group = useRef<THREE.Group>(null);

  const { points, streaks, uniforms } = useMemo(() => {
    const rnd = mulberry(1998);
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    const lpos = new Float32Array(count * 6);
    const lend = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const r = 1.6 + Math.pow(rnd(), 0.7) * 30;
      const a = rnd() * Math.PI * 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r * 0.72;
      const z = -rnd() * DEPTH;
      pos.set([x, y, z], i * 3);
      lpos.set([x, y, z, x, y, z], i * 6);
      lend.set([0, 1], i * 2);
      seed[i] = rnd();
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    pg.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.BufferAttribute(lpos, 3));
    lg.setAttribute("aEnd", new THREE.BufferAttribute(lend, 1));

    const u = {
      uTravel: { value: 0 },
      uDepth: { value: DEPTH },
      uOpacity: { value: 0 },
      uWarp: { value: 0 },
      uPx: { value: 1 },
      uTime: { value: 0 },
    };

    const pm = new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        ${COMMON}
        uniform float uPx; uniform float uTime;
        attribute float aSeed;
        varying float vA;
        void main() {
          vec3 p = position;
          float d = depthOf(position.z);
          p.z = -d;
          float twinkle = 0.72 + 0.28 * sin(uTime * (0.6 + aSeed * 1.8) + aSeed * 40.0);
          vA = smoothstep(uDepth, uDepth * 0.55, d) * smoothstep(0.6, 7.0, d) * twinkle;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp(uPx * (0.5 + aSeed * 1.7) * (16.0 / d), 1.0, 5.5 * uPx);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying float vA;
        void main() {
          float m = smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5));
          gl_FragColor = vec4(vec3(0.93, 0.9, 0.86) * m * vA * uOpacity, 1.0);
        }`,
    });

    const lm = new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        ${COMMON}
        uniform float uWarp;
        attribute float aEnd;
        varying float vA;
        void main() {
          vec3 p = position;
          float d = depthOf(position.z);
          p.z = -d - aEnd * uWarp * 7.0;
          vA = smoothstep(uDepth, uDepth * 0.55, d) * smoothstep(0.6, 5.0, d) * (1.0 - aEnd);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uOpacity; uniform float uWarp;
        varying float vA;
        void main() {
          gl_FragColor = vec4(vec3(0.93, 0.9, 0.86) * vA * uOpacity * smoothstep(0.02, 0.3, uWarp), 1.0);
        }`,
    });

    return { points: new THREE.Points(pg, pm), streaks: new THREE.LineSegments(lg, lm), uniforms: u };
  }, [count]);

  useEffect(() => () => {
    points.geometry.dispose();
    points.material.dispose();
    streaks.geometry.dispose();
    streaks.material.dispose();
  }, [points, streaks]);

  useFrame(({ pointer, gl }, delta) => {
    const s = state.current;
    const dt = Math.min(delta, 0.05);
    uniforms.uTravel.value = (uniforms.uTravel.value + dt * (0.9 + s.warp * 46)) % DEPTH;
    uniforms.uTime.value += dt;
    uniforms.uWarp.value += (s.warp - uniforms.uWarp.value) * 0.12;
    uniforms.uOpacity.value += (s.opacity * s.gain - uniforms.uOpacity.value) * 0.14;
    uniforms.uPx.value = gl.getPixelRatio();
    if (group.current) {
      group.current.rotation.y += (pointer.x * 0.05 - group.current.rotation.y) * 0.04;
      group.current.rotation.x += (-pointer.y * 0.04 - group.current.rotation.x) * 0.04;
    }
  });

  return (
    <group ref={group}>
      <primitive object={points} />
      <primitive object={streaks} />
    </group>
  );
}

/** The night sky of the prologue. Scroll pushes the camera through it. */
export default function Starfield({
  state,
  active,
  count = 1800,
}: {
  state: RefObject<StarState>;
  active: boolean;
  count?: number;
}) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.75]}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
      camera={{ fov: 62, near: 0.1, far: 120, position: [0, 0, 0] }}
      eventSource={typeof document !== "undefined" ? document.body : undefined}
      eventPrefix="client"
      style={{ pointerEvents: "none" }}
    >
      <Stars state={state} count={count} />
    </Canvas>
  );
}
