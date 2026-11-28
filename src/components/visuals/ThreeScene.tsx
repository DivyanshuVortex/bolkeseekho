"use client";
// components/visuals/ThreeScene.tsx
// Dual-backend interactive Three.js 3D visual engine:
//   1) Full THREE.WebGLRenderer with procedural textures when WebGL is enabled.
//   2) Pure Three.js PerspectiveCamera + Vector3.project() 3D Software Canvas Renderer
//      when WebGL is disabled in Chrome (zero console errors, still full 3D + drag rotate!).

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import type { Scene3DObject, VisualSpec } from "@/lib/types";
import { clampVisualSpec } from "@/lib/lessons/schema";

export interface ThreeSceneProps {
  spec: VisualSpec | null;
  onFallback?: () => void;
}

// ---------------------------------------------------------------------------
// Procedural realistic CanvasTextures for WebGL
// ---------------------------------------------------------------------------

function makeProceduralTexture(kind: string, baseHex: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 128);

    if (kind === "earth") {
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = "#22c55e";
      for (const [x, y, rx, ry] of [
        [60, 52, 28, 18],
        [155, 48, 34, 22],
        [185, 86, 22, 16],
        [95, 92, 20, 14],
      ] as const) {
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fillRect(0, 0, 256, 12);
      ctx.fillRect(0, 116, 256, 12);
    } else if (kind === "sun") {
      const grad = ctx.createLinearGradient(0, 0, 256, 128);
      grad.addColorStop(0, "#fbbf24");
      grad.addColorStop(0.5, "#f97316");
      grad.addColorStop(1, "#facc15");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = "rgba(255, 247, 237, 0.35)";
      for (let i = 0; i < 18; i++) {
        ctx.beginPath();
        ctx.arc((i * 47) % 256, (i * 29) % 128, 10 + (i % 8), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === "banded") {
      const bands = ["#ea580c", "#fed7aa", "#c2410c", "#fdba74", "#9a3412", "#fde68a"];
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = bands[i % bands.length]!;
        ctx.fillRect(0, i * 13, 256, 13);
      }
      // Great red spot hint
      ctx.fillStyle = "rgba(185, 28, 28, 0.65)";
      ctx.beginPath();
      ctx.ellipse(150, 74, 20, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === "pizza") {
      ctx.fillStyle = "#fde047";
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = "#dc2626";
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.arc((i * 53 + 20) % 240, (i * 37 + 18) % 110, 11, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === "chocolate") {
      ctx.fillStyle = "#5c3317";
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = "#3e1f0d";
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, 248, 120);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTextSprite(text: string, color = "#fef3c7"): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 280;
  canvas.height = 88;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
    ctx.beginPath();
    ctx.roundRect(12, 12, 256, 64, 18);
    ctx.fill();
    ctx.strokeStyle = "rgba(245, 158, 11, 0.75)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = "bold 30px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text.slice(0, 22), 140, 45);
  }
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.3, 0.74, 1);
  return sprite;
}

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
        canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
        canvas.getContext("experimental-webgl")
    );
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Unified Scene Blueprint used by BOTH WebGL and Three.js Software 3D
// ---------------------------------------------------------------------------

interface RenderEntity {
  kind: "sphere" | "box" | "cylinder" | "cone" | "torus";
  pos: THREE.Vector3;
  radius: number;
  scale: [number, number, number];
  color: string;
  texture?: string;
  ringColor?: string;
  label?: string;
  dimmed?: boolean;
  emissive?: boolean;
  bob?: boolean;
  bobPhase?: number;
  orbitRadius?: number;
  orbitSpeed?: number;
  orbitAngle?: number;
}

interface RenderArrow {
  from: THREE.Vector3;
  to: THREE.Vector3;
  color: string;
  label?: string;
}

interface BuiltBlueprint {
  entities: RenderEntity[];
  arrows: RenderArrow[];
  orbitRings: Array<{ r: number; dimmed?: boolean }>;
  title?: string;
  cameraPos: [number, number, number];
}

function specToBlueprint(spec: VisualSpec | null): BuiltBlueprint {
  if (!spec) {
    return {
      cameraPos: [0, 2.8, 7.6],
      orbitRings: [{ r: 2.35 }],
      entities: [
        {
          kind: "sphere",
          pos: new THREE.Vector3(0, 0, 0),
          radius: 1.4,
          scale: [1, 1, 1],
          color: "#0284c7",
          texture: "earth",
          label: "BolKeSeekho 3D",
        },
        {
          kind: "sphere",
          pos: new THREE.Vector3(2.35, 0, 0),
          radius: 0.3,
          scale: [1, 1, 1],
          color: "#fef3c7",
          emissive: true,
          orbitRadius: 2.35,
          orbitSpeed: 0.75,
          orbitAngle: 0.5,
        },
      ],
      arrows: [],
    };
  }

  const s = clampVisualSpec(spec);

  switch (s.type) {
    case "orbit": {
      const planets = [
        { name: "Mercury", r: 1.15, size: 0.16, color: "#cbd5e1", speed: 1.4, angle: 0.4, tex: "solid" },
        { name: "Venus", r: 1.58, size: 0.23, color: "#fde68a", speed: 1.05, angle: 1.9, tex: "banded" },
        { name: "Earth", r: 2.08, size: 0.27, color: "#38bdf8", speed: 0.8, angle: 3.1, tex: "earth" },
        { name: "Mars", r: 2.58, size: 0.2, color: "#ef4444", speed: 0.62, angle: 4.5, tex: "solid" },
        { name: "Jupiter", r: 3.3, size: 0.48, color: "#fb923c", speed: 0.4, angle: 0.9, tex: "banded" },
        { name: "Saturn", r: 4.15, size: 0.39, color: "#fcd34d", speed: 0.28, angle: 2.6, tex: "banded", ring: "#fef3c7" },
        { name: "Uranus", r: 4.85, size: 0.28, color: "#67e8f9", speed: 0.2, angle: 4.0, tex: "solid" },
        { name: "Neptune", r: 5.45, size: 0.27, color: "#3b82f6", speed: 0.15, angle: 5.4, tex: "solid" },
      ];
      const entities: RenderEntity[] = [
        {
          kind: "sphere",
          pos: new THREE.Vector3(0, 0, 0),
          radius: 0.68,
          scale: [1, 1, 1],
          color: "#fbbf24",
          texture: "sun",
          emissive: true,
          label: s.labels ? "Sun" : undefined,
        },
      ];
      const orbitRings: Array<{ r: number; dimmed?: boolean }> = [];
      for (const p of planets) {
        const dimmed =
          (s.focus === "sun" && p.name !== "Mercury") ||
          (s.focus === "earth" && p.name !== "Earth");
        orbitRings.push({ r: p.r, dimmed });
        entities.push({
          kind: "sphere",
          pos: new THREE.Vector3(Math.cos(p.angle) * p.r, 0, Math.sin(p.angle) * p.r),
          radius: p.size,
          scale: [1, 1, 1],
          color: p.color,
          texture: p.tex,
          ringColor: p.ring,
          dimmed,
          label: s.labels && (!dimmed || s.focus === "all") ? p.name : undefined,
          orbitRadius: p.r,
          orbitSpeed: p.speed,
          orbitAngle: p.angle,
        });
      }
      return { cameraPos: [0, 5.0, 9.6], entities, arrows: [], orbitRings };
    }

    case "pizza": {
      const litSet = new Set(s.lit);
      const entities: RenderEntity[] = [];
      if (s.slices === 1) {
        entities.push({
          kind: "cylinder",
          pos: new THREE.Vector3(0, 0, 0),
          radius: 2.3,
          scale: [1, 0.22, 1],
          color: litSet.has(0) ? "#f59e0b" : "#fde047",
          texture: "pizza",
          label: s.label ?? "1 Whole Pizza",
        });
      } else {
        for (let i = 0; i < s.slices; i++) {
          const ang = (i / s.slices) * Math.PI * 2;
          const isLit = litSet.has(i);
          const rDist = isLit ? 1.45 : 1.15;
          entities.push({
            kind: "cylinder",
            pos: new THREE.Vector3(Math.cos(ang) * rDist, isLit ? 0.5 : 0, Math.sin(ang) * rDist),
            radius: Math.max(0.45, 2.6 / Math.sqrt(s.slices)),
            scale: [1, 0.22, 1],
            color: isLit ? "#f59e0b" : "#fde047",
            texture: "pizza",
            bob: isLit,
            bobPhase: i * 0.5,
          });
        }
      }
      return {
        cameraPos: [0, 4.4, 7.6],
        entities,
        arrows: [],
        orbitRings: [],
        title: s.label,
      };
    }

    case "bar": {
      const litSet = new Set(s.lit);
      const cols = s.parts <= 8 ? s.parts : Math.ceil(s.parts / 2);
      const rows = s.parts <= 8 ? 1 : 2;
      const cellW = Math.min(0.82, 5.2 / cols);
      const gap = 0.12;
      const totalW = cols * cellW + (cols - 1) * gap;
      const entities: RenderEntity[] = [];
      for (let i = 0; i < s.parts; i++) {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const x = -totalW / 2 + cellW / 2 + c * (cellW + gap);
        const z = (r - (rows - 1) / 2) * 1.05;
        const isLit = litSet.has(i);
        entities.push({
          kind: "box",
          pos: new THREE.Vector3(x, isLit ? 0.48 : 0, z),
          radius: cellW * 0.55,
          scale: [cellW, 0.38, 0.85],
          color: isLit ? "#f59e0b" : "#6b3e26",
          texture: isLit ? "solid" : "chocolate",
          bob: isLit,
          bobPhase: i * 0.4,
        });
      }
      return {
        cameraPos: [0, 3.8, 7.4],
        entities,
        arrows: [],
        orbitRings: [],
        title: s.label,
      };
    }

    case "numberline": {
      const w = 6.0;
      const step = w / s.divisions;
      const entities: RenderEntity[] = [];
      for (let i = 0; i <= s.divisions; i++) {
        const x = -w / 2 + i * step;
        entities.push({
          kind: "cylinder",
          pos: new THREE.Vector3(x, 0, 0),
          radius: 0.08,
          scale: [1, i === 0 || i === s.divisions ? 0.8 : 0.45, 1],
          color: s.hopTo !== undefined && i <= s.hopTo ? "#fbbf24" : "#64748b",
          label: i === 0 ? "0" : i === s.divisions ? "1" : undefined,
        });
      }
      if (s.hopTo !== undefined) {
        const tx = -w / 2 + s.hopTo * step;
        entities.push({
          kind: "sphere",
          pos: new THREE.Vector3(tx, 0.65, 0),
          radius: 0.3,
          scale: [1, 1, 1],
          color: "#f59e0b",
          emissive: true,
          bob: true,
          label: s.label,
        });
      }
      return { cameraPos: [0, 2.4, 7.8], entities, arrows: [], orbitRings: [] };
    }

    case "lightray": {
      const entities: RenderEntity[] = [
        {
          kind: "cylinder",
          pos: new THREE.Vector3(-2.8, 0, 0),
          radius: 0.3,
          scale: [1, 1.1, 1],
          color: "#64748b",
          label: "Torch",
        },
      ];
      const arrows: RenderArrow[] = [];
      if (s.scene === "straight") {
        arrows.push({
          from: new THREE.Vector3(-2.3, 0, 0),
          to: new THREE.Vector3(2.8, 0, 0),
          color: "#fde047",
          label: "Straight Ray",
        });
      } else if (s.scene === "shadow") {
        entities.push({
          kind: "box",
          pos: new THREE.Vector3(0, 0, 0),
          radius: 0.55,
          scale: [0.3, 1.2, 1.0],
          color: "#fb923c",
          label: "Hand",
        });
        entities.push({
          kind: "box",
          pos: new THREE.Vector3(2.7, 0, 0),
          radius: 0.8,
          scale: [0.25, 2.6, 2.4],
          color: "#334155",
          label: "Shadow Wall",
        });
        arrows.push({
          from: new THREE.Vector3(-2.3, 0, 0),
          to: new THREE.Vector3(-0.2, 0, 0),
          color: "#fde047",
        });
      } else {
        entities.push({
          kind: "box",
          pos: new THREE.Vector3(0, -1.0, 0),
          radius: 0.8,
          scale: [2.8, 0.16, 1.4],
          color: "#38bdf8",
          label: "Mirror",
        });
        arrows.push({
          from: new THREE.Vector3(-2.0, 1.2, 0),
          to: new THREE.Vector3(0, -0.9, 0),
          color: "#fde047",
        });
        arrows.push({
          from: new THREE.Vector3(0, -0.9, 0),
          to: new THREE.Vector3(2.0, 1.2, 0),
          color: "#f59e0b",
          label: "Reflected",
        });
      }
      return { cameraPos: [0, 2.6, 7.6], entities, arrows, orbitRings: [] };
    }

    case "leaf": {
      const show = new Set(s.show);
      const entities: RenderEntity[] = [
        {
          kind: "sphere",
          pos: new THREE.Vector3(0, 0, 0),
          radius: 1.35,
          scale: [1.3, 0.25, 0.9],
          color: "#22c55e",
          label: "Leaf Kitchen",
        },
      ];
      const arrows: RenderArrow[] = [];
      if (show.has("sun")) {
        entities.push({
          kind: "sphere",
          pos: new THREE.Vector3(-2.4, 1.9, -0.5),
          radius: 0.55,
          scale: [1, 1, 1],
          color: "#fbbf24",
          texture: "sun",
          emissive: true,
          label: "Sunlight",
        });
      }
      if (show.has("water")) {
        entities.push({
          kind: "sphere",
          pos: new THREE.Vector3(-2.0, -0.9, 0.6),
          radius: 0.3,
          scale: [1, 1, 1],
          color: "#38bdf8",
          bob: true,
          label: "Water",
        });
      }
      if (show.has("co2")) {
        arrows.push({
          from: new THREE.Vector3(-2.8, 0.4, 0.8),
          to: new THREE.Vector3(-0.9, 0.2, 0.4),
          color: "#e2e8f0",
          label: "CO₂ in",
        });
      }
      if (show.has("o2")) {
        arrows.push({
          from: new THREE.Vector3(0.9, 0.2, 0.4),
          to: new THREE.Vector3(2.8, 0.9, 0.5),
          color: "#6ee7b7",
          label: "O₂ out",
        });
      }
      if (show.has("glucose")) {
        entities.push({
          kind: "sphere",
          pos: new THREE.Vector3(0, 0.55, 0),
          radius: 0.42,
          scale: [1, 1, 1],
          color: "#fef08a",
          emissive: true,
          bob: true,
          label: "Food (Glucose)",
        });
      }
      return { cameraPos: [0, 3.0, 7.8], entities, arrows, orbitRings: [] };
    }

    case "watercycle": {
      const entities: RenderEntity[] = [
        {
          kind: "box",
          pos: new THREE.Vector3(-1.4, -1.1, 0),
          radius: 1.2,
          scale: [3.0, 0.45, 2.2],
          color: "#0284c7",
          label: "Sea",
        },
        {
          kind: "cone",
          pos: new THREE.Vector3(1.6, -0.3, 0),
          radius: 1.35,
          scale: [1, 1.3, 1],
          color: "#16a34a",
          label: "Hills",
        },
        {
          kind: "sphere",
          pos: new THREE.Vector3(-2.3, 1.7, -0.4),
          radius: 0.52,
          scale: [1, 1, 1],
          color: "#fbbf24",
          texture: "sun",
          emissive: true,
        },
        {
          kind: "sphere",
          pos: new THREE.Vector3(1.3, 1.65, 0),
          radius: 0.68,
          scale: [1.4, 0.8, 1],
          color: "#f8fafc",
          label: "Cloud",
        },
      ];
      const arrows: RenderArrow[] = [];
      if (s.stage === "evaporation" || s.stage === "all") {
        arrows.push({
          from: new THREE.Vector3(-1.4, -0.5, 0.3),
          to: new THREE.Vector3(-0.9, 1.3, 0.2),
          color: "#38bdf8",
          label: "Evaporation",
        });
      }
      if (s.stage === "condensation" || s.stage === "all") {
        arrows.push({
          from: new THREE.Vector3(-0.7, 1.5, 0.2),
          to: new THREE.Vector3(0.6, 1.65, 0.2),
          color: "#fef08a",
          label: "Condensation",
        });
      }
      if (s.stage === "rain" || s.stage === "all") {
        arrows.push({
          from: new THREE.Vector3(1.4, 1.1, 0.3),
          to: new THREE.Vector3(1.5, -0.2, 0.3),
          color: "#60a5fa",
          label: "Rain",
        });
      }
      return { cameraPos: [0, 2.6, 7.8], entities, arrows, orbitRings: [] };
    }

    case "roti": {
      const entities: RenderEntity[] = [
        {
          kind: "cylinder",
          pos: new THREE.Vector3(-1.2, 0, 0),
          radius: 1.5,
          scale: [1, 0.16, 1],
          color: "#f5d08a",
          label: `Roti (${s.pieces})`,
        },
      ];
      for (let i = 0; i < s.people; i++) {
        const y = (i - (s.people - 1) / 2) * 0.9;
        entities.push({
          kind: "sphere",
          pos: new THREE.Vector3(1.9, y, 0),
          radius: 0.32,
          scale: [1, 1, 1],
          color: "#38bdf8",
          bob: true,
          bobPhase: i * 0.5,
        });
      }
      return { cameraPos: [0, 2.2, 7.4], entities, arrows: [], orbitRings: [] };
    }

    case "scene3d": {
      const entities: RenderEntity[] = s.objects.map((o: Scene3DObject, idx: number) => ({
        kind: o.shape,
        pos: new THREE.Vector3(o.position[0], o.position[1], o.position[2]),
        radius: o.radius ?? 0.55,
        scale: o.scale ?? [1, 1, 1],
        color: o.color,
        texture: o.texture,
        ringColor: o.ringColor,
        label: o.label,
        bob: o.bob,
        bobPhase: idx * 0.6,
        emissive: o.texture === "sun" || o.texture === "glow",
        orbitRadius: o.orbitRadius,
        orbitSpeed: o.orbitSpeed,
        orbitAngle: idx * 1.1,
      }));
      const arrows: RenderArrow[] = (s.arrows ?? []).map((a) => ({
        from: new THREE.Vector3(a.from[0], a.from[1], a.from[2]),
        to: new THREE.Vector3(a.to[0], a.to[1], a.to[2]),
        color: a.color ?? "#fbbf24",
        label: a.label,
      }));
      return {
        cameraPos: [0, 3.2, 8.6],
        entities,
        arrows,
        orbitRings: [],
        title: s.title,
      };
    }
  }
}

// ---------------------------------------------------------------------------
// Software 3D Canvas Renderer powered by Three.js PerspectiveCamera + Vector3.project
// Used automatically whenever Chrome has WebGL disabled (zero console errors).
// ---------------------------------------------------------------------------

function runSoftware3D(
  container: HTMLElement,
  blueprint: BuiltBlueprint
): () => void {
  const canvas = document.createElement("canvas");
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.touchAction = "none";
  canvas.style.cursor = "grab";
  container.innerHTML = "";
  container.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 100);
  let camZ = blueprint.cameraPos[2];
  const camY = blueprint.cameraPos[1];

  const updateSize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(240, container.clientWidth);
    const h = Math.max(200, container.clientHeight);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  updateSize();

  const ro = new ResizeObserver(updateSize);
  ro.observe(container);

  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let rotY = 0;
  let rotX = 0;

  const onDown = (e: PointerEvent) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  };
  const onMove = (e: PointerEvent) => {
    if (!dragging) return;
    rotY += (e.clientX - lastX) * 0.009;
    rotX = Math.max(-0.85, Math.min(0.85, rotX + (e.clientY - lastY) * 0.007));
    lastX = e.clientX;
    lastY = e.clientY;
  };
  const onUp = () => {
    dragging = false;
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    camZ = Math.max(4.5, Math.min(14, camZ + e.deltaY * 0.005));
  };

  canvas.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });

  // Deterministic stars
  const stars = Array.from({ length: 70 }, (_, i) => ({
    x: ((i * 73) % 100) / 100,
    y: ((i * 41) % 100) / 100,
    r: 0.8 + (i % 3) * 0.5,
  }));

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const startMs = performance.now();
  let rafId = 0;

  const rotEuler = new THREE.Euler();
  const rotMat = new THREE.Matrix4();

  const projectPoint = (p: THREE.Vector3, w: number, h: number) => {
    const v = p.clone().applyMatrix4(rotMat).project(camera);
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
      z: v.z,
      dist: p.clone().applyMatrix4(rotMat).distanceTo(camera.position),
    };
  };

  const drawFrame = () => {
    rafId = requestAnimationFrame(drawFrame);
    const t = reducedMotion ? 0 : (performance.now() - startMs) / 1000;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;

    camera.position.set(0, camY, camZ);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    const autoSpin = !dragging && blueprint.entities.every((e) => !e.orbitSpeed) ? Math.sin(t * 0.4) * 0.14 : 0;
    rotEuler.set(rotX, rotY + autoSpin, 0);
    rotMat.makeRotationFromEuler(rotEuler);

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Starfield
    ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
    for (const st of stars) {
      ctx.beginPath();
      ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Orbit rings
    for (const ring of blueprint.orbitRings) {
      ctx.strokeStyle = ring.dimmed ? "rgba(51,65,85,0.3)" : "rgba(148,163,184,0.38)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const segs = 48;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const pt = projectPoint(new THREE.Vector3(Math.cos(a) * ring.r, 0, Math.sin(a) * ring.r), w, h);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }

    // Arrows
    for (const arr of blueprint.arrows) {
      const p1 = projectPoint(arr.from, w, h);
      const p2 = projectPoint(arr.to, w, h);
      ctx.strokeStyle = arr.color;
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      ctx.fillStyle = arr.color;
      ctx.beginPath();
      ctx.moveTo(p2.x, p2.y);
      ctx.lineTo(p2.x - 10 * Math.cos(ang - 0.4), p2.y - 10 * Math.sin(ang - 0.4));
      ctx.lineTo(p2.x - 10 * Math.cos(ang + 0.4), p2.y - 10 * Math.sin(ang + 0.4));
      ctx.closePath();
      ctx.fill();
      if (arr.label) {
        ctx.font = "bold 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(arr.label, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2 - 10);
      }
    }

    // Project & depth-sort 3D entities (painter's algorithm)
    const projected = blueprint.entities.map((ent) => {
      const worldPos = ent.pos.clone();
      if (ent.orbitRadius && ent.orbitSpeed) {
        const ang = (ent.orbitAngle ?? 0) + t * ent.orbitSpeed;
        worldPos.set(Math.cos(ang) * ent.orbitRadius, worldPos.y, Math.sin(ang) * ent.orbitRadius);
      }
      if (ent.bob) {
        worldPos.y += Math.sin(t * 2.4 + (ent.bobPhase ?? 0)) * 0.12;
      }
      const p = projectPoint(worldPos, w, h);
      const pxPerUnit = (h * 0.85) / Math.max(1, p.dist);
      return { ent, p, pxR: ent.radius * pxPerUnit };
    });

    projected.sort((a, b) => b.p.dist - a.p.dist);

    for (const { ent, p, pxR } of projected) {
      ctx.save();
      ctx.globalAlpha = ent.dimmed ? 0.28 : 1;

      if (ent.emissive) {
        const glow = ctx.createRadialGradient(p.x, p.y, pxR * 0.3, p.x, p.y, pxR * 2.1);
        glow.addColorStop(0, ent.color);
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, pxR * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      if (ent.kind === "box") {
        const bw = Math.max(12, pxR * 1.65);
        const bh = Math.max(10, pxR * 0.9);
        const g = ctx.createLinearGradient(p.x - bw / 2, p.y - bh / 2, p.x + bw / 2, p.y + bh / 2);
        g.addColorStop(0, ent.color);
        g.addColorStop(1, "#0f172a");
        ctx.fillStyle = g;
        ctx.strokeStyle = "rgba(255,255,255,0.25)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(p.x - bw / 2, p.y - bh / 2, bw, bh, 6);
        ctx.fill();
        ctx.stroke();
      } else if (ent.kind === "cone") {
        ctx.fillStyle = ent.color;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - pxR * 1.1);
        ctx.lineTo(p.x - pxR, p.y + pxR * 0.8);
        ctx.lineTo(p.x + pxR, p.y + pxR * 0.8);
        ctx.closePath();
        ctx.fill();
      } else {
        // 3D-shaded sphere / cylinder
        const r = Math.max(6, pxR);
        const grad = ctx.createRadialGradient(
          p.x - r * 0.32,
          p.y - r * 0.32,
          r * 0.1,
          p.x,
          p.y,
          r
        );
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.28, ent.color);
        grad.addColorStop(1, "#090d16");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();

        if (ent.texture === "earth") {
          ctx.fillStyle = "rgba(34, 197, 94, 0.72)";
          ctx.beginPath();
          ctx.ellipse(p.x - r * 0.2, p.y - r * 0.1, r * 0.32, r * 0.22, 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(p.x + r * 0.28, p.y + r * 0.18, r * 0.22, r * 0.16, -0.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (ent.texture === "banded") {
          ctx.strokeStyle = "rgba(255, 237, 213, 0.45)";
          ctx.lineWidth = Math.max(1.5, r * 0.12);
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, r * 0.9, r * 0.22, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (ent.texture === "pizza") {
          ctx.strokeStyle = "#b45309";
          ctx.lineWidth = Math.max(2, r * 0.14);
          ctx.stroke();
        }

        if (ent.ringColor) {
          ctx.strokeStyle = ent.ringColor;
          ctx.lineWidth = Math.max(2.5, r * 0.22);
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, r * 1.85, r * 0.48, -0.25, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (ent.label) {
        ctx.globalAlpha = 1;
        ctx.font = "bold 12px system-ui, sans-serif";
        const tw = ctx.measureText(ent.label).width + 14;
        const ly = p.y - Math.max(10, pxR) - 14;
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.beginPath();
        ctx.roundRect(p.x - tw / 2, ly - 11, tw, 20, 8);
        ctx.fill();
        ctx.strokeStyle = "rgba(245, 158, 11, 0.65)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = "#fef3c7";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(ent.label, p.x, ly - 1);
      }

      ctx.restore();
    }

    if (blueprint.title) {
      ctx.font = "bold 16px system-ui, sans-serif";
      ctx.fillStyle = "#fef3c7";
      ctx.textAlign = "center";
      ctx.fillText(blueprint.title, w / 2, 26);
    }

    ctx.restore();
  };

  drawFrame();

  return () => {
    cancelAnimationFrame(rafId);
    ro.disconnect();
    canvas.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    canvas.removeEventListener("wheel", onWheel);
  };
}

// ---------------------------------------------------------------------------
// Main Component (WebGL first, seamless Three.js Software-3D fallback)
// ---------------------------------------------------------------------------

export function ThreeScene({ spec, onFallback }: ThreeSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const blueprint = specToBlueprint(spec);

    // If WebGL is disabled in browser, use Three.js PerspectiveCamera + Vector3.project()
    // Software 3D renderer directly — no console errors, full 3D drag/zoom intact!
    if (!hasWebGL()) {
      return runSoftware3D(container, blueprint);
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      onFallback?.();
      return runSoftware3D(container, blueprint);
    }

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(200, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(...blueprint.cameraPos);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.3);
    dirLight.position.set(5, 8, 6);
    scene.add(dirLight);
    scene.add(new THREE.PointLight(0xfffbeb, 2.2, 24));

    // Stars
    const starPositions = new Float32Array(160 * 3);
    for (let i = 0; i < 160; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 28;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 18;
      starPositions[i * 3 + 2] = -6 - Math.random() * 10;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    scene.add(
      new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ color: 0x94a3b8, size: 0.08 })
      )
    );

    const root = new THREE.Group();
    scene.add(root);

    // Rings
    for (const r of blueprint.orbitRings) {
      const ringMesh = new THREE.Mesh(
        new THREE.TorusGeometry(r.r, 0.016, 8, 72),
        new THREE.MeshBasicMaterial({
          color: r.dimmed ? 0x1e293b : 0x475569,
          transparent: true,
          opacity: r.dimmed ? 0.35 : 0.75,
        })
      );
      ringMesh.rotation.x = Math.PI / 2;
      root.add(ringMesh);
    }

    const orbiters: Array<{ pivot: THREE.Group; speed: number }> = [];
    const bobbers: Array<{ mesh: THREE.Object3D; baseY: number; phase: number }> = [];

    for (const ent of blueprint.entities) {
      const geo =
        ent.kind === "box"
          ? new THREE.BoxGeometry(ent.scale[0], ent.scale[1], ent.scale[2])
          : ent.kind === "cylinder"
          ? new THREE.CylinderGeometry(ent.radius, ent.radius, ent.scale[1], 28)
          : ent.kind === "cone"
          ? new THREE.ConeGeometry(ent.radius, ent.scale[1] * 1.4, 16)
          : ent.kind === "torus"
          ? new THREE.TorusGeometry(ent.radius, 0.14, 16, 48)
          : new THREE.SphereGeometry(ent.radius, 28, 28);

      const tex =
        ent.texture && ent.texture !== "solid" && ent.texture !== "glow"
          ? makeProceduralTexture(ent.texture, ent.color)
          : undefined;

      const mat = ent.emissive
        ? new THREE.MeshBasicMaterial({ color: ent.color, map: tex })
        : new THREE.MeshStandardMaterial({
            color: tex ? 0xffffff : ent.color,
            map: tex,
            roughness: 0.45,
            transparent: Boolean(ent.dimmed),
            opacity: ent.dimmed ? 0.32 : 1,
          });

      const mesh = new THREE.Mesh(geo, mat);
      if (ent.kind === "sphere") mesh.scale.set(...ent.scale);

      const holder = new THREE.Group();
      holder.add(mesh);

      if (ent.ringColor) {
        const satRing = new THREE.Mesh(
          new THREE.RingGeometry(ent.radius * 1.35, ent.radius * 2.1, 36),
          new THREE.MeshStandardMaterial({
            color: ent.ringColor,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: ent.dimmed ? 0.3 : 0.85,
          })
        );
        satRing.rotation.x = Math.PI / 2.4;
        holder.add(satRing);
      }

      if (ent.label) {
        const sp = makeTextSprite(ent.label);
        sp.position.set(0, ent.radius + 0.55, 0);
        holder.add(sp);
      }

      if (ent.orbitRadius && ent.orbitSpeed) {
        const pivot = new THREE.Group();
        pivot.rotation.y = ent.orbitAngle ?? 0;
        holder.position.set(ent.orbitRadius, ent.pos.y, 0);
        pivot.add(holder);
        root.add(pivot);
        orbiters.push({ pivot, speed: ent.orbitSpeed });
      } else {
        holder.position.copy(ent.pos);
        root.add(holder);
        if (ent.bob) {
          bobbers.push({ mesh: holder, baseY: ent.pos.y, phase: ent.bobPhase ?? 0 });
        }
      }
    }

    for (const arr of blueprint.arrows) {
      const dir = new THREE.Vector3().subVectors(arr.to, arr.from);
      const len = dir.length();
      if (len > 0.05) {
        const arrow = new THREE.ArrowHelper(
          dir.clone().normalize(),
          arr.from,
          len,
          arr.color,
          0.35,
          0.2
        );
        root.add(arrow);
      }
      if (arr.label) {
        const sp = makeTextSprite(arr.label, arr.color);
        sp.position.copy(arr.from).lerp(arr.to, 0.5).add(new THREE.Vector3(0, 0.45, 0));
        root.add(sp);
      }
    }

    if (blueprint.title) {
      const titleSp = makeTextSprite(blueprint.title);
      titleSp.position.set(0, 2.4, 0);
      root.add(titleSp);
    }

    // Pointer orbit
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let rotY = 0;
    let rotX = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      rotY += (e.clientX - lastX) * 0.008;
      rotX = Math.max(-0.85, Math.min(0.85, rotX + (e.clientY - lastY) * 0.006));
      lastX = e.clientX;
      lastY = e.clientY;
      root.rotation.y = rotY;
      root.rotation.x = rotX;
    };
    const onUp = () => {
      dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camera.position.z = Math.max(4.5, Math.min(14, camera.position.z + e.deltaY * 0.005));
    };

    const dom = renderer.domElement;
    dom.style.touchAction = "none";
    dom.style.cursor = "grab";
    dom.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    dom.addEventListener("wheel", onWheel, { passive: false });

    const ro = new ResizeObserver(() => {
      const w = Math.max(240, container.clientWidth);
      const h = Math.max(200, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = clock.getDelta();
      const elapsed = clock.elapsedTime;

      if (!reducedMotion) {
        for (const o of orbiters) o.pivot.rotation.y += o.speed * dt;
        for (const b of bobbers) b.mesh.position.y = b.baseY + Math.sin(elapsed * 2.4 + b.phase) * 0.1;
        if (!dragging && orbiters.length === 0) {
          root.rotation.y = rotY + Math.sin(elapsed * 0.35) * 0.12;
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      dom.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      dom.removeEventListener("wheel", onWheel);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [spec, onFallback]);

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height: "100%",
        minHeight: "220px",
        position: "relative",
      }}
      aria-label={spec ? `3D visual: ${spec.type}` : "3D interactive globe"}
    />
  );
}
