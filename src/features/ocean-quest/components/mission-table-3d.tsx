"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  DoubleSide,
  ExtrudeGeometry,
  type Group,
  type InstancedMesh,
  type Mesh,
  type MeshBasicMaterial,
  type MeshStandardMaterial,
  Object3D,
  type PointLight,
  type Points,
  Shape,
  SRGBColorSpace,
  Vector3,
} from "three";
import { PEGS, SEG, TAU, type SpinState } from "../domain/spin-physics";

export const SEGMENT_COLORS = ["#2BB5A7", "#1B4D72", "#CE8A2E", "#087E95", "#B5543F"];
const HUB = new Vector3(0, 0.42, 0);
/** The winner always rests under the pointer, on the far side of the table. */
const WINNER = new Vector3(0, 0.3, -1.85);
const DARK = new Color("#031a24");

export type ScreenPoint = { x: number; y: number };
type HubMove = (x: number, y: number) => void;

/** Per-frame effects derived from the physics, shared by every part of the scene. */
type Fx = { speed: number; s: number; charge: number; win: number; winTime: number; dive: number; winner: number | null; chase: number };

const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function sectorGeometry(index: number) {
  const inner = 0.95;
  const outer = 2.75;
  const a0 = index * SEG + 0.025;
  const a1 = (index + 1) * SEG - 0.025;
  const shape = new Shape();
  shape.absarc(0, 0, outer, a0, a1, false);
  shape.lineTo(inner * Math.cos(a1), inner * Math.sin(a1));
  shape.absarc(0, 0, inner, a1, a0, true);
  shape.closePath();
  return new ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 24 });
}

function labelTexture(text: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  // next/font exposes the generated family name through its CSS variable.
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-archivo").trim() || "'Arial', sans-serif";
  const label = text.toUpperCase();
  ctx.font = `800 80px ${family}`;
  const size = Math.min(80, (80 * 470) / ctx.measureText(label).width);
  ctx.font = `800 ${size}px ${family}`;
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(5,48,61,0.6)";
  ctx.shadowBlur = 10;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 256, 68);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Vertical fade for the light beam (bright at the orb, gone at the surface). */
function beamTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "rgba(223,234,241,0)");
  g.addColorStop(0.6, "rgba(191,233,241,0.14)");
  g.addColorStop(1, "rgba(191,233,241,0.55)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 256);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Concentric arcs: what a fast wheel looks like to the eye. */
function streakTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(256, 256);
  for (let i = 0; i < 220; i++) {
    const r = 90 + ((i * 53) % 160);
    const a = ((i * 137.5) % 360) * (Math.PI / 180);
    ctx.strokeStyle = `rgba(255,255,255,${0.05 + ((i * 29) % 10) / 70})`;
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    ctx.arc(0, 0, r, a, a + 0.35 + ((i * 7) % 10) / 12);
    ctx.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Reads the physics once per frame and smooths the cinematic values. */
function Director({ spin, fxRef }: { spin: RefObject<SpinState>; fxRef: RefObject<Fx> }) {
  useFrame((_, delta) => {
    const s = spin.current;
    const f = fxRef.current;
    const dt = Math.min(0.1, delta);
    f.speed = Math.abs(s.velocity);
    f.s = Math.min(1, f.speed / 20);
    f.charge += ((s.phase === "charging" ? s.charge : 0) - f.charge) * Math.min(1, dt * 12);
    const won = s.phase === "settled" && s.target !== null;
    if (won) f.winner = s.target;
    f.winTime = won ? f.winTime + dt : 0;
    f.win += ((won ? 1 : 0) - f.win) * Math.min(1, dt * (won ? 4 : 2.5));
    if (!won && f.win < 0.01) f.winner = null;
    // Hold on the lit winner for a beat, then dive toward it.
    f.dive += ((won && f.winTime > 0.4 ? 1 : 0) - f.dive) * Math.min(1, dt * (won ? 2.2 : 1.6));
    f.chase += dt * (0.22 + f.speed * 0.1) * (s.phase === "charging" ? -1 : 1);
  });
  return null;
}

function Bulbs({ fxRef, count = 36 }: { fxRef: RefObject<Fx>; count?: number }) {
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const color = useMemo(() => new Color(), []);
  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU;
      dummy.position.set(Math.cos(a) * 3.18, 0.3, Math.sin(a) * 3.18);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, color.setRGB(0.6, 0.45, 0.2));
    }
    m.instanceMatrix.needsUpdate = true;
  }, [count, dummy, color]);
  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    const f = fxRef.current;
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      // Three comets chase around the rim, faster as the wheel speeds up.
      const d = (((i / count) * 3 - f.chase) % 1 + 1) % 1;
      let b = 0.14 + 1.05 * Math.pow(1 - d, 5) + f.charge * 0.55;
      // On a win every bulb blinks in unison.
      if (f.win > 0.05) b = lerp(b, Math.sin(t * 13 + (i % 2) * Math.PI) > 0 ? 1.25 : 0.25, f.win);
      m.setColorAt(i, color.setRGB(1.25 * b, 0.86 * b, 0.42 * b));
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
      <sphereGeometry args={[0.065, 12, 12]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

/** Gold pegs on the wheel's rim: they tick against the pointer. */
function Pegs() {
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    for (let k = 0; k < PEGS; k++) {
      const a = (k / PEGS) * TAU;
      const big = k % 4 === 0;
      dummy.position.set(Math.cos(a) * 2.62, Math.sin(a) * 2.62, 0.34);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(big ? 1.35 : 1, big ? 1.3 : 1, big ? 1.35 : 1);
      dummy.updateMatrix();
      m.setMatrixAt(k, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [dummy]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, PEGS]}>
      <cylinderGeometry args={[0.032, 0.042, 0.13, 12]} />
      <meshStandardMaterial color="#fff3cf" metalness={0.7} roughness={0.2} emissive="#f3c969" emissiveIntensity={0.9} />
    </instancedMesh>
  );
}

function Wheel({ spin, fxRef, labels }: { spin: RefObject<SpinState>; fxRef: RefObject<Fx>; labels: string[] }) {
  const wheel = useRef<Group>(null);
  const segments = useRef<Array<Mesh | null>>([]);
  const labelMeshes = useRef<Array<Mesh | null>>([]);
  const streaks = useRef<Mesh>(null);
  const geometries = useMemo(() => SEGMENT_COLORS.map((_, i) => sectorGeometry(i)), []);
  const textures = useMemo(() => labels.map(labelTexture), [labels]);
  const streak = useMemo(() => streakTexture(), []);
  const base = useMemo(() => SEGMENT_COLORS.map((c) => new Color(c)), []);
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);
  useEffect(() => () => streak.dispose(), [streak]);

  useFrame(({ clock }) => {
    const f = fxRef.current;
    const t = clock.elapsedTime;
    if (wheel.current) wheel.current.rotation.z = spin.current.angle;
    segments.current.forEach((mesh, i) => {
      if (!mesh) return;
      const mat = mesh.material as MeshStandardMaterial;
      const isWinner = f.winner === i;
      const lit = isWinner ? f.win : 0;
      const dim = f.winner !== null && !isWinner ? f.win : 0;
      mat.emissiveIntensity = 0.3 + f.s * 0.18 + lit * (1.1 + 0.45 * Math.sin(t * 7)) - dim * 0.22;
      mat.color.copy(base[i]).lerp(DARK, dim * 0.6);
      mesh.position.z = lit * 0.14;
    });
    labelMeshes.current.forEach((mesh, i) => {
      if (!mesh) return;
      const dim = f.winner !== null && f.winner !== i ? f.win : 0;
      (mesh.material as MeshBasicMaterial).opacity = (1 - f.s * 0.85) * (1 - dim * 0.65);
      mesh.position.z = 0.27 + (f.winner === i ? f.win * 0.14 : 0);
    });
    if (streaks.current) {
      (streaks.current.material as MeshBasicMaterial).opacity = Math.max(0, f.s - 0.12) * 0.75;
      streaks.current.rotation.z = -t * 3;
    }
  });

  return (
    <group rotation-x={-Math.PI / 2} position={[0, 0.05, 0]}>
      <group ref={wheel}>
        {geometries.map((g, i) => (
          <mesh
            key={i}
            geometry={g}
            ref={(m) => {
              segments.current[i] = m;
            }}
          >
            <meshStandardMaterial color={SEGMENT_COLORS[i]} roughness={0.32} metalness={0.25} emissive={SEGMENT_COLORS[i]} emissiveIntensity={0.3} />
          </mesh>
        ))}
        {textures.map((tex, i) => {
          const a = (i + 0.5) * SEG;
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * 1.85, Math.sin(a) * 1.85, 0.27]}
              rotation-z={a - Math.PI / 2}
              ref={(m) => {
                labelMeshes.current[i] = m;
              }}
            >
              <planeGeometry args={[2.0, 0.5]} />
              <meshBasicMaterial map={tex} transparent depthWrite={false} />
            </mesh>
          );
        })}
        <Pegs />
      </group>
      {/* Motion blur: concentric streaks fade in with speed */}
      <mesh ref={streaks} position={[0, 0, 0.36]}>
        <ringGeometry args={[0.95, 2.8, 96]} />
        <meshBasicMaterial map={streak} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

function finGeometry() {
  const shape = new Shape();
  shape.moveTo(-0.2, 0.06);
  shape.quadraticCurveTo(0, 0.16, 0.2, 0.06);
  shape.lineTo(0.035, -0.5);
  shape.quadraticCurveTo(0, -0.56, -0.035, -0.5);
  shape.closePath();
  return new ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 });
}

/**
 * The pointer: a gold fin facing the camera, hinged above the far rim. Each
 * peg knocks it sideways and it swings back on its spring.
 */
function Flapper({ spinRef }: { spinRef: RefObject<SpinState> }) {
  const fin = useRef<Group>(null);
  const geometry = useMemo(() => finGeometry(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(() => {
    if (fin.current) fin.current.rotation.z = spinRef.current.flapper * 0.55;
  });
  return (
    <group position={[0, 1.02, -2.66]}>
      {/* Bracket: a post on the pedestal rim and an arm out to the hinge */}
      <mesh position={[0, -0.47, -0.49]}>
        <cylinderGeometry args={[0.04, 0.06, 1, 12]} />
        <meshStandardMaterial color="#c8a05a" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.03, -0.25]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.03, 0.03, 0.5, 10]} />
        <meshStandardMaterial color="#c8a05a" metalness={0.9} roughness={0.25} />
      </mesh>
      <group ref={fin}>
        <mesh geometry={geometry} position={[0, 0, -0.025]}>
          <meshStandardMaterial color="#f3c969" metalness={0.55} roughness={0.22} emissive="#f3c969" emissiveIntensity={0.9} />
        </mesh>
        <mesh position={[0, 0.02, 0.04]}>
          <sphereGeometry args={[0.055, 16, 16]} />
          <meshStandardMaterial color="#fff3cf" emissive="#fff3cf" emissiveIntensity={1.2} />
        </mesh>
      </group>
      <pointLight position={[0, -0.2, 0.5]} intensity={3} distance={1.6} color="#f3c969" />
    </group>
  );
}

/** Water ripples that run out from the hub when the wheel lands. */
function Shockwave({ fxRef }: { fxRef: RefObject<Fx> }) {
  const rings = useRef<Array<Mesh | null>>([]);
  useFrame(() => {
    const t = fxRef.current.winTime;
    rings.current.forEach((ring, i) => {
      if (!ring) return;
      const local = Math.max(0, t - i * 0.22);
      const on = t > 0 && local > 0;
      ring.visible = on && local < 1.4;
      ring.scale.setScalar(1 + local * 2.6);
      (ring.material as MeshBasicMaterial).opacity = Math.max(0, 0.7 - local * 0.5);
    });
  });
  return (
    <group position={[0, 0.42, 0]} rotation-x={-Math.PI / 2}>
      {[0, 1].map((i) => (
        <mesh
          key={i}
          visible={false}
          ref={(m) => {
            rings.current[i] = m;
          }}
        >
          <ringGeometry args={[1.1, 1.16, 128]} />
          <meshBasicMaterial color={i ? "#7fd3dc" : "#f3c969"} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

type Swirl = { radius: Float32Array; theta: Float32Array; y: Float32Array };

/** Deterministic plankton field (cylindrical coordinates around the table). */
function makeSwirl(count: number): Swirl {
  const h = (i: number, n: number) => {
    const x = Math.sin((i + n) * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };
  const swirl = { radius: new Float32Array(count), theta: new Float32Array(count), y: new Float32Array(count) };
  for (let i = 0; i < count; i++) {
    swirl.radius[i] = 0.9 + h(i, 1) * 6.5;
    swirl.theta[i] = h(i, 2) * TAU;
    swirl.y[i] = h(i, 3) * 8 - 1;
  }
  return swirl;
}

/** Plankton swirling into a whirlpool as the wheel speeds up. */
function Whirlpool({ fxRef, count = 360 }: { fxRef: RefObject<Fx>; count?: number }) {
  const ref = useRef<Points>(null);
  const swirlRef = useRef<Swirl | null>(null);
  const positions = useMemo(() => {
    const s = makeSwirl(count);
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = Math.cos(s.theta[i]) * s.radius[i];
      arr[i * 3 + 1] = s.y[i];
      arr[i * 3 + 2] = Math.sin(s.theta[i]) * s.radius[i] - 0.4;
    }
    return arr;
  }, [count]);
  useFrame((_, delta) => {
    const p = ref.current;
    if (!p) return;
    if (swirlRef.current?.radius.length !== count) swirlRef.current = makeSwirl(count);
    const s = swirlRef.current;
    const f = fxRef.current;
    const dt = Math.min(0.1, delta);
    const pos = p.geometry.attributes.position.array as Float32Array;
    const pull = 1 - f.s * 0.18;
    for (let i = 0; i < count; i++) {
      const r = s.radius[i];
      // Inner plankton turns faster: a vortex, not a turntable.
      s.theta[i] -= dt * (0.05 + (f.s * 2.6 + f.charge * 0.3) / (0.4 + r * 0.32));
      s.y[i] += dt * (0.12 + (i % 5) * 0.05 + f.s * 0.7);
      if (s.y[i] > 7) s.y[i] = -1;
      pos[i * 3] = Math.cos(s.theta[i]) * r * pull;
      pos[i * 3 + 1] = s.y[i];
      pos[i * 3 + 2] = Math.sin(s.theta[i]) * r * pull - 0.4;
    }
    p.geometry.attributes.position.needsUpdate = true;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.06} color="#bfe9f1" transparent opacity={0.75} depthWrite={false} blending={AdditiveBlending} />
    </points>
  );
}

/** Glass orb on a stem above the hub, two orbiting rings and a beam of light from the surface. */
function Orb({ fxRef }: { fxRef: RefObject<Fx> }) {
  const core = useRef<Mesh>(null);
  const shell = useRef<Mesh>(null);
  const beamMesh = useRef<Mesh>(null);
  const light = useRef<PointLight>(null);
  const beam = useMemo(() => beamTexture(), []);
  useEffect(() => () => beam.dispose(), [beam]);
  const ringA = useRef<Mesh>(null);
  const ringB = useRef<Mesh>(null);
  const group = useRef<Group>(null);
  useFrame(({ clock }, delta) => {
    const f = fxRef.current;
    const e = Math.max(f.charge, f.s, f.win * 0.8);
    const t = clock.elapsedTime;
    if (core.current) {
      (core.current.material as MeshStandardMaterial).emissiveIntensity = 1.6 + Math.sin(t * 2.2) * 0.35 + e * 3;
      // Charging squeezes the core like a held breath.
      core.current.scale.setScalar(1 + Math.sin(t * 2.2) * 0.04 + e * 0.14 + f.charge * Math.sin(t * 40) * 0.015);
    }
    if (shell.current) shell.current.scale.setScalar(1 - f.charge * 0.06 + f.win * 0.08);
    if (beamMesh.current) (beamMesh.current.material as MeshBasicMaterial).opacity = 0.55 + e * 0.4;
    if (light.current) light.current.intensity = 14 + e * 16;
    if (ringA.current) ringA.current.rotation.z += delta * (0.5 + e * 7);
    if (ringB.current) ringB.current.rotation.z -= delta * (0.35 + e * 6);
    // It floats: a slow bob, lifted a little by the energy of the spin.
    if (group.current) group.current.position.y = 2.3 + Math.sin(t * 0.8) * 0.06 + e * 0.12;
  });
  return (
    <group ref={group} position={[0, 2.3, 0]}>
      <mesh ref={core}>
        <sphereGeometry args={[0.3, 32, 32]} />
        <meshStandardMaterial color="#4de0d0" emissive="#4de0d0" emissiveIntensity={1.8} />
      </mesh>
      <mesh ref={shell}>
        <sphereGeometry args={[0.6, 48, 48]} />
        <meshPhysicalMaterial color="#bfe9f1" transparent opacity={0.22} roughness={0.04} metalness={0.1} clearcoat={1} clearcoatRoughness={0.05} depthWrite={false} />
      </mesh>
      <group rotation={[1.15, 0.2, 0]}>
        <mesh ref={ringA}>
          <torusGeometry args={[0.9, 0.012, 12, 128]} />
          <meshStandardMaterial color="#f3c969" emissive="#f3c969" emissiveIntensity={1.4} />
        </mesh>
      </group>
      <group rotation={[1.45, -0.5, 0.3]}>
        <mesh ref={ringB}>
          <torusGeometry args={[1.02, 0.009, 12, 128]} />
          <meshStandardMaterial color="#7fd3dc" emissive="#7fd3dc" emissiveIntensity={1.6} />
        </mesh>
      </group>
      <mesh ref={beamMesh} position={[0, 3.6, 0]}>
        <cylinderGeometry args={[0.7, 0.16, 6.4, 32, 1, true]} />
        <meshBasicMaterial map={beam} transparent opacity={0.55} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
      </mesh>
      <pointLight ref={light} intensity={14} distance={7} color="#4de0d0" />
    </group>
  );
}

/** A warm spotlight falls on the winning segment. */
function WinnerLight({ fxRef }: { fxRef: RefObject<Fx> }) {
  const light = useRef<PointLight>(null);
  useFrame(() => {
    if (light.current) light.current.intensity = fxRef.current.win * 22;
  });
  return <pointLight ref={light} position={[0, 1.5, -1.9]} intensity={0} distance={4.5} color="#ffe2a0" />;
}

function Table() {
  return (
    <group>
      <mesh position={[0, -0.55, 0]}>
        <cylinderGeometry args={[3.5, 4.1, 1, 96]} />
        <meshStandardMaterial color="#12576a" roughness={0.25} metalness={0.45} emissive="#0c6e80" emissiveIntensity={0.18} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[0, -0.04, 0]}>
        <torusGeometry args={[3.5, 0.07, 16, 128]} />
        <meshStandardMaterial color="#c8a05a" roughness={0.3} metalness={0.9} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]}>
        <ringGeometry args={[2.95, 3.32, 96]} />
        <meshStandardMaterial color="#05303d" emissive="#4de0d0" emissiveIntensity={0.55} />
      </mesh>
      {/* Hub (the HTML button sits on it) */}
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.85, 0.9, 0.34, 48]} />
        <meshStandardMaterial color="#05303d" metalness={0.6} roughness={0.3} emissive="#4de0d0" emissiveIntensity={0.2} />
      </mesh>
    </group>
  );
}

/**
 * Camera: idles with a slow sway, pulls back while you charge (anticipation),
 * pushes in and shakes a little at speed, then dives onto the winning segment.
 * Also reports where the hub and the winner are on screen.
 */
function CameraRig({ fxRef, hubMove, focusRef }: { fxRef: RefObject<Fx>; hubMove: RefObject<HubMove | undefined>; focusRef: RefObject<ScreenPoint> }) {
  const projected = useMemo(() => new Vector3(), []);
  const look = useMemo(() => new Vector3(), []);
  useFrame(({ camera, clock, size }) => {
    const f = fxRef.current;
    const t = clock.elapsedTime;
    const d = smooth(Math.min(1, f.dive));
    // Narrow (phone) canvases pull the camera back so the whole table fits.
    const fit = Math.max(1, 1.7 / (size.width / size.height));
    const shake = f.s * 0.014;
    const px = (Math.sin(t * 0.21) * 0.3 + (Math.sin(t * 47) * 0.5 + Math.sin(t * 31)) * shake) * fit;
    const py = (3.5 + f.charge * 0.3 - f.s * 0.3 + Math.sin(t * 53) * shake) * fit;
    const pz = (7.6 + f.charge * 0.7 - f.s * 0.85) * fit;
    camera.position.set(lerp(px, 0, d), lerp(py, 2.4, d), lerp(pz, 1.3 * Math.min(fit, 1.25), d));
    look.set(0, lerp(0.45 - f.s * 0.1, 0.22, d), lerp(-f.s * 0.35, -1.9, d));
    camera.lookAt(look);

    const p = projected.copy(HUB).project(camera);
    hubMove.current?.(((p.x + 1) / 2) * size.width, ((1 - p.y) / 2) * size.height);
    const w = projected.copy(WINNER).project(camera);
    focusRef.current.x = ((w.x + 1) / 2) * size.width;
    focusRef.current.y = ((1 - w.y) / 2) * size.height;
  });
  return null;
}

/**
 * Underwater mission table over a transparent canvas (the page's photo shows
 * through). It only renders the shared spin physics: the arena steps them,
 * the server decides the segment.
 */
export default function MissionTable3D({
  labels,
  spin,
  focusRef,
  onHubMove,
}: {
  labels: string[];
  spin: RefObject<SpinState>;
  /** Written every frame: the winning segment's position in canvas pixels. */
  focusRef: RefObject<ScreenPoint>;
  onHubMove?: HubMove;
}) {
  const fxRef = useRef<Fx>({ speed: 0, s: 0, charge: 0, win: 0, winTime: 0, dive: 0, winner: null, chase: 0 });
  const hubMove = useRef<HubMove | undefined>(onHubMove);
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  // Render only while the table is on screen.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    hubMove.current = onHubMove;
  }, [onHubMove]);

  return (
    <div ref={box} className="size-full">
      <Canvas camera={{ position: [0, 3.5, 7.6], fov: 40 }} dpr={[1, 1.75]} gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }} frameloop={visible ? "always" : "never"} aria-hidden>
        <Director spin={spin} fxRef={fxRef} />
        <ambientLight intensity={0.5} />
        <pointLight position={[0, 5, 2]} intensity={28} color="#bfe9f1" />
        <pointLight position={[-5, 2.5, 3]} intensity={20} color="#7fd3dc" />
        <pointLight position={[5, 2.5, 3]} intensity={18} color="#f3c969" />
        <WinnerLight fxRef={fxRef} />
        <Table />
        <Bulbs fxRef={fxRef} />
        <Wheel spin={spin} fxRef={fxRef} labels={labels} />
        <Flapper spinRef={spin} />
        <Shockwave fxRef={fxRef} />
        <Orb fxRef={fxRef} />
        <Whirlpool fxRef={fxRef} />
        <CameraRig fxRef={fxRef} hubMove={hubMove} focusRef={focusRef} />
      </Canvas>
    </div>
  );
}
