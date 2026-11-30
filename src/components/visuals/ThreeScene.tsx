"use client";
// components/visuals/ThreeScene.tsx
// Generic Dual-Backend Interactive Three.js 3D Engine (zero topic-specific presets):
//   1) Full THREE.WebGLRenderer with procedural textures, rotated meshes, tubes, & particles.
//   2) True Perspective-Projected Software 3D Canvas Renderer powered by Three.js Matrix4 +
//      Vector3.project() with face depth sorting & lighting when WebGL is disabled.

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { MeshBVH, acceleratedRaycast } from "three-mesh-bvh";
import type {
  Diagram2DSpec,
  Scene3DObject,
  Scene3DParticleSystem,
  Scene3DSpec,
  StepControl,
  VisualPatch,
  VisualSpec,
} from "@/lib/types";
import { clampVisualSpec } from "@/lib/lessons/schema";

export interface ThreeSceneProps {
  spec: VisualSpec | null;
  onFallback?: () => void;
  onSelectLabel?: (label: string) => void;
  highlightIds?: string[];
  visualPatch?: VisualPatch;
  control?: StepControl;
  controlValue?: number;
}

// ---------------------------------------------------------------------------
// Procedural Textures for WebGL
// ---------------------------------------------------------------------------

function makeProceduralTexture(kind: string, baseHex: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    if (kind === "earth") {
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "#22c55e";
      for (const [x, y, rx, ry] of [
        [60, 80, 28, 18],
        [155, 72, 34, 22],
        [185, 130, 22, 16],
        [95, 148, 20, 14],
        [110, 50, 24, 15],
        [210, 160, 18, 12],
      ] as const) {
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fillRect(0, 0, 256, 14);
      ctx.fillRect(0, 242, 256, 14);
    } else if (kind === "sun") {
      // Centered radial gradient on square canvas — no directional shading
      const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 140);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.18, "#fffbeb");
      grad.addColorStop(0.52, "#fde047");
      grad.addColorStop(0.82, "#fbbf24");
      grad.addColorStop(1, "#f59e0b");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      // Subtle bright granule flecks
      ctx.fillStyle = "rgba(255, 251, 235, 0.32)";
      for (let i = 0; i < 18; i++) {
        ctx.beginPath();
        ctx.arc((i * 47 + 20) % 256, (i * 37 + 10) % 256, 6 + (i % 4) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === "banded") {
      const bands = ["#ea580c", "#fed7aa", "#c2410c", "#fdba74", "#9a3412", "#fde68a"];
      for (let i = 0; i < 20; i++) {
        ctx.fillStyle = bands[i % bands.length]!;
        ctx.fillRect(0, i * 13, 256, 13);
      }
    } else if (kind === "striped") {
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      for (let i = 0; i < 8; i++) {
        ctx.fillRect(i * 32, 0, 12, 256);
      }
    } else if (kind === "metallic") {
      const grad = ctx.createLinearGradient(0, 0, 256, 0);
      grad.addColorStop(0, "#334155");
      grad.addColorStop(0.45, baseHex);
      grad.addColorStop(0.7, "#f8fafc");
      grad.addColorStop(1, "#1e293b");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlowTexture(colorHex: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    const col = new THREE.Color(colorHex);
    const r = Math.round(col.r * 255);
    const g = Math.round(col.g * 255);
    const b = Math.round(col.b * 255);
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 64);
    grad.addColorStop(0, `rgba(255, 251, 235, 0.85)`);
    grad.addColorStop(0.32, `rgba(${r}, ${g}, ${b}, 0.55)`);
    grad.addColorStop(0.68, `rgba(249, 115, 22, 0.18)`);
    grad.addColorStop(1, `rgba(0, 0, 0, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTextSprite(text: string, color = "#fffbeb"): THREE.Sprite {
  const shortText = text.slice(0, 24);
  const canvas = document.createElement("canvas");
  canvas.width = 340;
  canvas.height = 84;
  const ctx = canvas.getContext("2d");
  let pillW = 240;
  if (ctx) {
    ctx.font = "bold 26px system-ui, sans-serif";
    const measured = ctx.measureText(shortText).width;
    pillW = Math.min(324, Math.max(96, Math.ceil(measured + 40)));
    const rx = (340 - pillW) / 2;

    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.beginPath();
    ctx.roundRect(rx, 10, pillW, 64, 18);
    ctx.fill();
    ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(shortText, 170, 42);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
  );
  sprite.scale.set(1.65, 0.41, 1);
  sprite.renderOrder = 999;
  sprite.userData.label = text;
  sprite.userData.pillRatio = pillW / 340;
  return sprite;
}

function createWedgeGeometry(sx: number, sy: number, sz: number): THREE.BufferGeometry {
  const hx = sx * 0.5;
  const hy = sy * 0.5;
  const hz = sz * 0.5;
  const v = [
    [-hx, -hy, -hz], // 0: back-bottom-left
    [hx, -hy, -hz],  // 1: back-bottom-right
    [hx, -hy, hz],   // 2: front-bottom-right
    [-hx, -hy, hz],  // 3: front-bottom-left
    [-hx, hy, -hz],  // 4: back-top-left
    [hx, hy, -hz],   // 5: back-top-right
  ] as const;

  const tris = [
    // bottom
    v[0], v[1], v[2],
    v[0], v[2], v[3],
    // back vertical
    v[0], v[4], v[5],
    v[0], v[5], v[1],
    // sloped top
    v[3], v[2], v[5],
    v[3], v[5], v[4],
    // left triangle
    v[0], v[3], v[4],
    // right triangle
    v[1], v[5], v[2],
  ];

  const pos = new Float32Array(tris.length * 3);
  tris.forEach((pt, idx) => {
    pos[idx * 3] = pt[0];
    pos[idx * 3 + 1] = pt[1];
    pos[idx * 3 + 2] = pt[2];
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

function sampleWavePoints(
  amplitude = 0.45,
  frequency = 2.2,
  lengthScale = 1,
  count = 36
): THREE.Vector3[] {
  const span = Math.max(1.8, lengthScale * 3.2);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= count; i++) {
    const u = i / count;
    const x = (u - 0.5) * span;
    const y = Math.sin(u * Math.PI * 2 * frequency) * amplitude;
    pts.push(new THREE.Vector3(x, y, 0));
  }
  return pts;
}

function sampleHelixPoints(
  radius = 0.45,
  turns = 2.5,
  heightScale = 1,
  count = 44
): THREE.Vector3[] {
  const height = Math.max(1.4, heightScale * 2.2);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= count; i++) {
    const u = i / count;
    const ang = u * Math.PI * 2 * turns;
    const y = (u - 0.5) * height;
    pts.push(new THREE.Vector3(Math.cos(ang) * radius, y, Math.sin(ang) * radius));
  }
  return pts;
}

// ---------------------------------------------------------------------------
// Generic Blueprint Builder
// ---------------------------------------------------------------------------

interface RenderEntity {
  id: string;
  kind: Scene3DObject["shape"];
  pos: THREE.Vector3;
  rot: THREE.Euler;
  radius: number;
  scale: [number, number, number];
  points?: THREE.Vector3[];
  amplitude?: number;
  frequency?: number;
  turns?: number;
  gridW?: number;
  gridH?: number;
  color: string;
  texture?: string;
  ringColor?: string;
  label?: string;
  assetQuery?: string;
  assetUrl?: string;
  assetMeta?: {
    title?: string;
    author?: string;
    license?: string;
    sourceUrl?: string;
    provider?: string;
  };
  emissive?: boolean;
  bob?: boolean;
  bobPhase?: number;
  spin?: number;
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
  particles: Scene3DParticleSystem[];
  orbitRings: Array<{ r: number }>;
  title?: string;
  theme: "space" | "sky" | "lab" | "studio";
  cameraPos: [number, number, number];
}

function diagram2dToScene3D(d2: Diagram2DSpec): Scene3DSpec {
  const toX = (px: number) => ((px - 480) / 960) * 6.8;
  const toY = (py: number) => -((py - 270) / 540) * 4.0;
  const objects: Scene3DObject[] = [];
  const arrows: Scene3DSpec["arrows"] = [];

  if (d2.layout) {
    const l = d2.layout;
    if (l.kind === "cycle") {
      const n = l.nodes.length;
      l.nodes.forEach((node, i) => {
        const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
        objects.push({
          id: node.id,
          shape: "sphere",
          position: [Math.cos(ang) * 2.1, Math.sin(ang) * 1.15, 0],
          radius: 0.44,
          color: node.color ?? "#38bdf8",
          texture: l.activeId === node.id ? "glow" : "solid",
          bob: l.activeId === node.id,
          label: node.label,
        });
      });
    } else if (l.kind === "layers") {
      l.layers.forEach((layer, i) => {
        objects.push({
          id: layer.id,
          shape: l.variant === "concentric" ? "sphere" : "box",
          position: l.variant === "concentric" ? [0, 0, -i * 0.4] : [0, 1.3 - i * 0.72, 0],
          radius: l.variant === "concentric" ? 0.4 + i * 0.28 : 0.5,
          scale: l.variant === "concentric" ? [1, 1, 1] : [3.2, 0.46, 1.4],
          color: layer.color,
          texture: l.variant === "concentric" ? "glass" : "solid",
          label: layer.label,
        });
      });
    } else if (l.kind === "flow") {
      const n = l.nodes.length;
      l.nodes.forEach((node, i) => {
        const x = n === 1 ? 0 : -2.6 + (i / (n - 1)) * 5.2;
        objects.push({
          id: node.id,
          shape: "box",
          position: [x, 0, 0],
          scale: [1.0, 0.72, 0.7],
          color: node.color ?? "#38bdf8",
          bob: l.activeId === node.id,
          label: node.label,
        });
        if (i < n - 1) {
          const nextX = -2.6 + ((i + 1) / (n - 1)) * 5.2;
          arrows.push({
            from: [x + 0.55, 0, 0.2],
            to: [nextX - 0.55, 0, 0.2],
            color: "#fbbf24",
          });
        }
      });
    } else if (l.kind === "compare") {
      objects.push(
        {
          id: "compare-left",
          shape: "box",
          position: [-1.7, 0, 0],
          scale: [2.0, 1.8, 0.8],
          color: l.left.color,
          label: l.left.title,
        },
        {
          id: "compare-right",
          shape: "box",
          position: [1.7, 0, 0],
          scale: [2.0, 1.8, 0.8],
          color: l.right.color,
          label: l.right.title,
        }
      );
    }
  }

  (d2.elements ?? []).slice(0, 20).forEach((el, idx) => {
    if (el.kind === "rect") {
      objects.push({
        id: `d2-r-${idx}`,
        shape: "box",
        position: [toX(el.x + el.w / 2), toY(el.y + el.h / 2), 0],
        scale: [Math.max(0.35, (el.w / 960) * 6.5), Math.max(0.3, (el.h / 540) * 3.8), 0.5],
        color: el.fill,
        label: el.label,
      });
    } else if (el.kind === "circle" || el.kind === "ellipse") {
      const r = el.kind === "circle" ? el.r : (el.rx + el.ry) / 2;
      objects.push({
        id: `d2-c-${idx}`,
        shape: "sphere",
        position: [toX(el.cx), toY(el.cy), 0.1],
        radius: Math.max(0.18, (r / 540) * 3.2),
        color: el.fill === "none" ? el.stroke ?? "#64748b" : el.fill,
        texture: el.kind === "circle" && el.glow ? "glow" : "solid",
        label: el.label,
      });
    } else if (el.kind === "wedge") {
      objects.push({
        id: `d2-w-${idx}`,
        shape: "cylinder",
        position: [toX(el.cx), toY(el.cy), 0],
        radius: Math.max(0.25, (el.r / 540) * 2.6),
        scale: [1, 0.25, 1],
        color: el.fill,
        label: el.label,
      });
    } else if (el.kind === "arrow") {
      arrows.push({
        from: [toX(el.x1), toY(el.y1), 0.25],
        to: [toX(el.x2), toY(el.y2), 0.25],
        color: el.color,
        label: el.label,
      });
    }
  });

  if (objects.length === 0) {
    objects.push({
      id: "d2-fallback",
      shape: "sphere",
      position: [0, 0, 0],
      radius: 0.9,
      color: "#6366f1",
      label: d2.title ?? "Concept",
    });
  }

  return {
    type: "scene3d",
    theme: d2.theme === "warm" || d2.theme === "blueprint" ? "studio" : d2.theme ?? "studio",
    title: d2.title,
    objects,
    arrows,
  };
}

function extractScene3D(spec: VisualSpec | null): Scene3DSpec | null {
  if (!spec) return null;
  const clamped = clampVisualSpec(spec);
  if (clamped.type === "bundle") return clamped.scene3d;
  if (clamped.type === "scene3d") return clamped;
  return diagram2dToScene3D(clamped);
}

function specToBlueprint(spec: VisualSpec | null): BuiltBlueprint {
  const s3d = extractScene3D(spec);
  if (!s3d) {
    // Idle stage globe when no lesson is active yet
    return {
      cameraPos: [0, 2.4, 7.2],
      theme: "space",
      orbitRings: [{ r: 2.3 }],
      particles: [],
      entities: [
        {
          id: "globe",
          kind: "sphere",
          pos: new THREE.Vector3(0, 0, 0),
          rot: new THREE.Euler(0.15, 0, 0),
          radius: 1.4,
          scale: [1, 1, 1],
          color: "#0284c7",
          texture: "earth",
          spin: 0.4,
          label: "BolKeSeekho 3D",
        },
        {
          id: "moon",
          kind: "sphere",
          pos: new THREE.Vector3(2.3, 0.25, 0),
          rot: new THREE.Euler(0, 0, 0),
          radius: 0.28,
          scale: [1, 1, 1],
          color: "#fef3c7",
          emissive: true,
          orbitRadius: 2.3,
          orbitSpeed: 0.65,
          orbitAngle: 0.5,
        },
      ],
      arrows: [],
    };
  }

  const orbitRingsMap = new Map<number, { r: number }>();
  const entities: RenderEntity[] = s3d.objects.map((o: Scene3DObject, idx: number) => {
    if (o.orbitRadius && o.orbitRadius > 0.1) {
      const key = Number(o.orbitRadius.toFixed(2));
      if (!orbitRingsMap.has(key)) orbitRingsMap.set(key, { r: o.orbitRadius });
    }
    return {
      id: o.id,
      kind: o.shape,
      pos: new THREE.Vector3(o.position[0], o.position[1], o.position[2]),
      rot: new THREE.Euler(
        o.rotation?.[0] ?? 0,
        o.rotation?.[1] ?? 0,
        o.rotation?.[2] ?? 0
      ),
      radius: o.radius ?? 0.55,
      scale: o.scale ?? [1, 1, 1],
      points: o.points?.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
      amplitude: o.amplitude,
      frequency: o.frequency,
      turns: o.turns,
      gridW: o.gridW,
      gridH: o.gridH,
      color: o.color,
      texture: o.texture,
      ringColor: o.ringColor,
      label: o.label,
      assetQuery: o.assetQuery,
      assetUrl: o.assetUrl,
      assetMeta: o.assetMeta,
      spin: o.spin,
      bob: o.bob,
      bobPhase: idx * 0.6,
      emissive: o.texture === "sun" || o.texture === "glow",
      orbitRadius: o.orbitRadius,
      orbitSpeed: o.orbitSpeed,
      orbitAngle: idx * 1.15,
    };
  });

  const arrows: RenderArrow[] = (s3d.arrows ?? []).map((a) => ({
    from: new THREE.Vector3(a.from[0], a.from[1], a.from[2]),
    to: new THREE.Vector3(a.to[0], a.to[1], a.to[2]),
    color: a.color ?? "#fbbf24",
    label: a.label,
  }));

  return {
    cameraPos: [0, 2.35, 7.6],
    theme: s3d.theme ?? "studio",
    orbitRings: Array.from(orbitRingsMap.values()),
    particles: s3d.particles ?? [],
    entities,
    arrows,
    title: s3d.title,
  };
}

// ---------------------------------------------------------------------------
// Color & Lighting Helpers for True Software 3D Projection
// ---------------------------------------------------------------------------

function shadeHex(hex: string, factor: number): string {
  const c = new THREE.Color(hex);
  const f = Math.max(0.18, Math.min(1.35, factor));
  const r = Math.min(255, Math.round(c.r * 255 * f));
  const g = Math.min(255, Math.round(c.g * 255 * f));
  const b = Math.min(255, Math.round(c.b * 255 * f));
  return `rgb(${r},${g},${b})`;
}

const LIGHT_DIR = new THREE.Vector3(0.45, 0.78, 0.55).normalize();

function drawPillLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color = "#fffbeb",
  border = "rgba(251, 191, 36, 0.85)",
  lightTheme = false,
  anchor?: { x: number; y: number }
) {
  ctx.save();
  if (anchor && Math.hypot(anchor.x - x, anchor.y - y) > 10) {
    ctx.strokeStyle = lightTheme ? "rgba(59, 54, 49, 0.65)" : "rgba(254, 243, 199, 0.72)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(anchor.x, anchor.y);
    ctx.lineTo(x, y + 13);
    ctx.stroke();

    ctx.fillStyle = lightTheme ? "#3B3631" : "#fbbf24";
    ctx.beginPath();
    ctx.arc(anchor.x, anchor.y, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = "bold 13.5px system-ui, sans-serif";
  const tw = Math.min(240, ctx.measureText(text).width + 20);
  const clampedX = Math.max(tw / 2 + 10, Math.min(ctx.canvas.width / (window.devicePixelRatio || 1) - tw / 2 - 10, x));
  ctx.fillStyle = lightTheme ? "rgba(255, 253, 245, 0.96)" : "rgba(15, 23, 42, 0.94)";
  ctx.beginPath();
  ctx.roundRect(clampedX - tw / 2, y - 13, tw, 26, 10);
  ctx.fill();
  ctx.strokeStyle = lightTheme ? "#3B3631" : border;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = lightTheme ? "#3B3631" : color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text.slice(0, 28), clampedX, y);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Software 3D Canvas Renderer (True Polyhedron Faces, Elliptical Caps & Tubes)
// ---------------------------------------------------------------------------

const BOX_FACES: Array<[number, number, number, number]> = [
  [0, 1, 2, 3], // back
  [4, 5, 6, 7], // front
  [0, 3, 7, 4], // left
  [1, 2, 6, 5], // right
  [3, 2, 6, 7], // top
  [0, 1, 5, 4], // bottom
];

const WEDGE_FACES: number[][] = [
  [0, 1, 2, 3], // bottom
  [0, 1, 5, 4], // back vertical
  [3, 2, 5, 4], // sloped top
  [0, 3, 4], // left triangle
  [1, 2, 5], // right triangle
];

interface LiveSceneParams {
  focusIds: string[];
  hiddenIds: string[];
  selectedComponentId: string | null;
  hiddenComponentIds: string[];
  dimOthers: boolean;
  control?: StepControl;
  controlValue?: number;
}

function resolveControlScalar(control: StepControl, value: number | undefined): number {
  if (control.kind === "toggle") {
    const on = value !== undefined ? value > 0.5 : control.defaultOn ?? true;
    return on ? 1 : 0;
  }
  const min = control.min ?? 0;
  const max = control.max ?? 100;
  const v = value ?? control.default ?? (min + max) / 2;
  if (max <= min) return 0.5;
  return Math.max(0, Math.min(1, (v - min) / (max - min)));
}

function runSoftware3D(
  container: HTMLElement,
  blueprint: BuiltBlueprint,
  onSelectLabel?: (label: string) => void,
  liveRef?: React.MutableRefObject<LiveSceneParams>
): () => void {
  const canvas = document.createElement("canvas");
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.touchAction = "none";
  canvas.style.cursor = "grab";
  container.innerHTML = "";
  container.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) return () => { };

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
  let moved = false;
  let lastX = 0;
  let lastY = 0;
  let rotY = 0.25;
  let rotX = 0.12;

  const hitBoxes: Array<{ label: string; x: number; y: number; r: number }> = [];

  const onDown = (e: PointerEvent) => {
    dragging = true;
    moved = false;
    lastX = e.clientX;
    lastY = e.clientY;
  };
  const onMove = (e: PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
    rotY += dx * 0.009;
    rotX = Math.max(-0.9, Math.min(0.9, rotX + dy * 0.007));
    lastX = e.clientX;
    lastY = e.clientY;
    if (reducedMotion) drawFrame();
  };
  const onUp = (e: PointerEvent) => {
    if (dragging && !moved && onSelectLabel) {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      for (let i = hitBoxes.length - 1; i >= 0; i--) {
        const hb = hitBoxes[i]!;
        if (Math.hypot(px - hb.x, py - hb.y) <= hb.r + 18) {
          onSelectLabel(hb.label);
          break;
        }
      }
    }
    dragging = false;
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    camZ = Math.max(4.5, Math.min(14, camZ + e.deltaY * 0.005));
    if (reducedMotion) drawFrame();
  };

  canvas.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });

  const stars = Array.from({ length: 75 }, (_, i) => ({
    x: ((i * 73) % 100) / 100,
    y: ((i * 41) % 100) / 100,
    r: 0.7 + (i % 3) * 0.45,
  }));

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const startMs = performance.now();
  let rafId = 0;
  const sceneRotEuler = new THREE.Euler();
  const sceneRotMat = new THREE.Matrix4();

  const drawFrame = () => {
    if (!reducedMotion) {
      rafId = requestAnimationFrame(drawFrame);
    }
    const t = reducedMotion ? 0 : (performance.now() - startMs) / 1000;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;

    camera.position.set(0, camY, camZ);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    const idleSpin =
      !dragging && blueprint.entities.every((e) => !e.orbitSpeed)
        ? Math.sin(t * 0.4) * 0.14
        : 0;
    sceneRotEuler.set(rotX, rotY + idleSpin, 0);
    sceneRotMat.makeRotationFromEuler(sceneRotEuler);

    const projectVec = (v: THREE.Vector3) => {
      const vec = v.clone().applyMatrix4(sceneRotMat);
      const dist = vec.distanceTo(camera.position);
      const p = vec.clone().project(camera);
      return {
        x: (p.x * 0.5 + 0.5) * w,
        y: (-p.y * 0.5 + 0.5) * h,
        dist,
        world: vec,
      };
    };

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Theme background + ambient studio aura
    const isLightTheme = blueprint.theme !== "space";
    if (!isLightTheme) {
      const auraGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
      auraGrad.addColorStop(0, "rgba(99, 102, 241, 0.16)");
      auraGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = auraGrad;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
      for (const st of stars) {
        ctx.beginPath();
        ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = "rgba(59, 54, 49, 0.12)";
      ctx.lineWidth = 1;
      for (let gx = -5; gx <= 5; gx += 1) {
        const a = projectVec(new THREE.Vector3(gx, -2.1, -5));
        const b = projectVec(new THREE.Vector3(gx, -2.1, 5));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      for (let gz = -5; gz <= 5; gz += 1) {
        const a = projectVec(new THREE.Vector3(-5, -2.1, gz));
        const b = projectVec(new THREE.Vector3(5, -2.1, gz));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    // Orbit rings
    for (const ring of blueprint.orbitRings) {
      ctx.strokeStyle = isLightTheme ? "rgba(59, 54, 49, 0.32)" : "rgba(148,163,184,0.44)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const pt = projectVec(new THREE.Vector3(Math.cos(a) * ring.r, 0, Math.sin(a) * ring.r));
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }

    // Entities sorted back-to-front; collect labels for top-most post-pass above particles
    hitBoxes.length = 0;
    const pendingLabels: Array<{
      text: string;
      x: number;
      y: number;
      anchor?: { x: number; y: number };
      color?: string;
      border?: string;
    }> = [];
    const sorted = blueprint.entities
      .map((ent) => {
        const wp = ent.pos.clone();
        if (ent.orbitRadius && ent.orbitSpeed) {
          const ang = (ent.orbitAngle ?? 0) + t * ent.orbitSpeed;
          wp.set(Math.cos(ang) * ent.orbitRadius, wp.y, Math.sin(ang) * ent.orbitRadius);
        }
        if (ent.bob) wp.y += Math.sin(t * 2.3 + (ent.bobPhase ?? 0)) * 0.12;
        const centerProj = projectVec(wp);
        return { ent, wp, centerProj };
      })
      .sort((a, b) => b.centerProj.dist - a.centerProj.dist);

    const drawRotatedPoly = (
      vertsLocal: THREE.Vector3[],
      faces: number[][],
      wp: THREE.Vector3,
      rot: THREE.Euler,
      color: string,
      glass = false
    ) => {
      const m = new THREE.Matrix4().makeRotationFromEuler(rot);
      const worldVerts = vertsLocal.map((lv) => lv.clone().applyMatrix4(m).add(wp));
      const projVerts = worldVerts.map(projectVec);

      const faceList = faces
        .map((idxs) => {
          const pts = idxs.map((i) => projVerts[i]!);
          const avgDist = pts.reduce((s, p) => s + p.dist, 0) / pts.length;
          const v0 = pts[0]!.world;
          const v1 = pts[1]!.world;
          const v2 = pts[2]!.world;
          const n = new THREE.Vector3()
            .subVectors(v1, v0)
            .cross(new THREE.Vector3().subVectors(v2, v0))
            .normalize();
          const light = 0.48 + Math.abs(n.dot(LIGHT_DIR)) * 0.58;
          return { pts, avgDist, light };
        })
        .sort((a, b) => b.avgDist - a.avgDist);

      for (const f of faceList) {
        ctx.save();
        ctx.globalAlpha = glass ? 0.45 : 0.96;
        ctx.fillStyle = shadeHex(color, f.light);
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        f.pts.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    };

    for (const { ent, wp, centerProj } of sorted) {
      const live = liveRef?.current;
      const focusIds = live?.focusIds ?? [];
      const hasFocus = focusIds.length > 0;
      const isFocused = !hasFocus || focusIds.includes(ent.id);
      const ctrl = live?.control;
      const isCtrlTarget = Boolean(ctrl && ctrl.bind.targetId === ent.id);
      const ctrlScalar = ctrl ? resolveControlScalar(ctrl, live?.controlValue) : 1;

      const sizeMult = isCtrlTarget && ctrl?.bind.property === "size" ? 0.5 + ctrlScalar * 1.1 : 1;
      const spinMult =
        isCtrlTarget && ctrl?.bind.property === "spin"
          ? ctrlScalar * 2.2
          : isCtrlTarget && ctrl?.bind.property === "active"
            ? ctrlScalar
            : 1;
      const opacityCtrl =
        isCtrlTarget && (ctrl?.bind.property === "opacity" || ctrl?.bind.property === "active")
          ? 0.15 + ctrlScalar * 0.85
          : 1;

      const focusBoost = hasFocus && isFocused ? 1 + Math.sin(t * 4) * 0.06 : 1;
      const pxPerUnit = ((h * 0.85) / Math.max(1, centerProj.dist)) * sizeMult * focusBoost;
      const pxR = ent.radius * pxPerUnit;
      const objRot = new THREE.Euler(
        ent.rot.x,
        ent.rot.y + (ent.spin ? t * ent.spin * spinMult : 0),
        ent.rot.z
      );

      ctx.save();
      const baseAlpha = hasFocus && !isFocused ? 0.25 : 1;
      ctx.globalAlpha = baseAlpha * opacityCtrl;

      if (ent.emissive) {
        const glow = ctx.createRadialGradient(
          centerProj.x,
          centerProj.y,
          pxR * 0.25,
          centerProj.x,
          centerProj.y,
          pxR * 2.1
        );
        glow.addColorStop(0, ent.color);
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(centerProj.x, centerProj.y, pxR * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      if (ent.kind === "box" || ent.kind === "plane") {
        const hx = (ent.scale[0] || 1) * 0.5;
        const hy = ent.kind === "plane" ? 0.04 : (ent.scale[1] || 1) * 0.5;
        const hz = (ent.scale[2] || 1) * 0.5;
        const local = [
          new THREE.Vector3(-hx, -hy, -hz),
          new THREE.Vector3(hx, -hy, -hz),
          new THREE.Vector3(hx, hy, -hz),
          new THREE.Vector3(-hx, hy, -hz),
          new THREE.Vector3(-hx, -hy, hz),
          new THREE.Vector3(hx, -hy, hz),
          new THREE.Vector3(hx, hy, hz),
          new THREE.Vector3(-hx, hy, hz),
        ];
        drawRotatedPoly(local, BOX_FACES, wp, objRot, ent.color, ent.texture === "glass");
      } else if (ent.kind === "wedge") {
        const hx = (ent.scale[0] || 1) * 0.5;
        const hy = (ent.scale[1] || 1) * 0.5;
        const hz = (ent.scale[2] || 1) * 0.5;
        const local = [
          new THREE.Vector3(-hx, -hy, -hz),
          new THREE.Vector3(hx, -hy, -hz),
          new THREE.Vector3(hx, -hy, hz),
          new THREE.Vector3(-hx, -hy, hz),
          new THREE.Vector3(-hx, hy, -hz),
          new THREE.Vector3(hx, hy, -hz),
        ];
        drawRotatedPoly(local, WEDGE_FACES, wp, objRot, ent.color, ent.texture === "glass");
      } else if (ent.kind === "cylinder" || ent.kind === "cone") {
        const hh = (ent.scale[1] || 1) * 0.65;
        const rad = ent.radius * (ent.scale[0] || 1);
        const rotMatObj = new THREE.Matrix4().makeRotationFromEuler(objRot);
        const topC = projectVec(new THREE.Vector3(0, hh, 0).applyMatrix4(rotMatObj).add(wp));
        const botC = projectVec(new THREE.Vector3(0, -hh, 0).applyMatrix4(rotMatObj).add(wp));
        const segs = 14;
        const topRing: Array<{ x: number; y: number }> = [];
        const botRing: Array<{ x: number; y: number }> = [];
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          const rTop = ent.kind === "cone" ? 0.02 : rad;
          const vt = new THREE.Vector3(Math.cos(a) * rTop, hh, Math.sin(a) * rTop)
            .applyMatrix4(rotMatObj)
            .add(wp);
          const vb = new THREE.Vector3(Math.cos(a) * rad, -hh, Math.sin(a) * rad)
            .applyMatrix4(rotMatObj)
            .add(wp);
          topRing.push(projectVec(vt));
          botRing.push(projectVec(vb));
        }

        // Curved quads
        for (let i = 0; i < segs; i++) {
          const shade = 0.45 + 0.55 * Math.sin((i / segs) * Math.PI);
          ctx.fillStyle = shadeHex(ent.color, shade);
          ctx.beginPath();
          ctx.moveTo(topRing[i]!.x, topRing[i]!.y);
          ctx.lineTo(topRing[i + 1]!.x, topRing[i + 1]!.y);
          ctx.lineTo(botRing[i + 1]!.x, botRing[i + 1]!.y);
          ctx.lineTo(botRing[i]!.x, botRing[i]!.y);
          ctx.closePath();
          ctx.fill();
        }
        // Top cap
        if (ent.kind === "cylinder" && topC.dist <= botC.dist + 0.5) {
          ctx.fillStyle = shadeHex(ent.color, 1.15);
          ctx.strokeStyle = "rgba(255,255,255,0.28)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          topRing.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (ent.kind === "torus") {
        const rotMatObj = new THREE.Matrix4().makeRotationFromEuler(objRot);
        ctx.strokeStyle = ent.color;
        ctx.lineWidth = Math.max(5, pxPerUnit * 0.24);
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const a = (i / 40) * Math.PI * 2;
          const v = new THREE.Vector3(Math.cos(a) * ent.radius, Math.sin(a) * ent.radius, 0)
            .applyMatrix4(rotMatObj)
            .add(wp);
          const pt = projectVec(v);
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.closePath();
        ctx.stroke();
      } else if (ent.kind === "wave") {
        const wavePts = sampleWavePoints(
          ent.amplitude ?? 0.45,
          ent.frequency ?? 2.2,
          ent.scale[0] || 1,
          36
        );
        const rotMatObj = new THREE.Matrix4().makeRotationFromEuler(objRot);
        const tubeW = Math.max(4, ent.radius * pxPerUnit * 0.34);
        ctx.strokeStyle = ent.color;
        ctx.lineWidth = tubeW;
        ctx.lineCap = "round";
        ctx.beginPath();
        wavePts.forEach((p3, i) => {
          const pp = projectVec(p3.clone().applyMatrix4(rotMatObj).add(wp));
          if (i === 0) ctx.moveTo(pp.x, pp.y);
          else ctx.lineTo(pp.x, pp.y);
        });
        ctx.stroke();
      } else if (ent.kind === "helix") {
        const helixPts = sampleHelixPoints(
          ent.radius || 0.45,
          ent.turns ?? 2.5,
          ent.scale[1] || 1,
          44
        );
        const rotMatObj = new THREE.Matrix4().makeRotationFromEuler(objRot);
        const tubeW = Math.max(4, pxPerUnit * 0.14);
        ctx.strokeStyle = ent.color;
        ctx.lineWidth = tubeW;
        ctx.lineCap = "round";
        ctx.beginPath();
        helixPts.forEach((p3, i) => {
          const pp = projectVec(p3.clone().applyMatrix4(rotMatObj).add(wp));
          if (i === 0) ctx.moveTo(pp.x, pp.y);
          else ctx.lineTo(pp.x, pp.y);
        });
        ctx.stroke();
      } else if (ent.kind === "grid") {
        const gw = (ent.gridW ?? (ent.scale[0] || 1) * 2.8) * 0.5;
        const divs = Math.max(2, Math.min(14, ent.gridH ?? 6));
        const rotMatObj = new THREE.Matrix4().makeRotationFromEuler(objRot);
        ctx.strokeStyle = ent.color;
        ctx.lineWidth = 1.4;
        for (let i = 0; i <= divs; i++) {
          const offset = -gw + (i / divs) * gw * 2;
          const a = projectVec(new THREE.Vector3(offset, 0, -gw).applyMatrix4(rotMatObj).add(wp));
          const b = projectVec(new THREE.Vector3(offset, 0, gw).applyMatrix4(rotMatObj).add(wp));
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          const c = projectVec(new THREE.Vector3(-gw, 0, offset).applyMatrix4(rotMatObj).add(wp));
          const d = projectVec(new THREE.Vector3(gw, 0, offset).applyMatrix4(rotMatObj).add(wp));
          ctx.beginPath();
          ctx.moveTo(c.x, c.y);
          ctx.lineTo(d.x, d.y);
          ctx.stroke();
        }
      } else if (ent.kind === "tube" && ent.points && ent.points.length >= 2) {
        const worldPts = ent.points.map((pt3) => pt3.clone().add(wp));
        const sampled =
          worldPts.length >= 2
            ? new THREE.CatmullRomCurve3(worldPts).getPoints(28)
            : worldPts;
        const tubeW = Math.max(5, ent.radius * pxPerUnit * 0.42);
        // Subtle outer glow
        ctx.strokeStyle = shadeHex(ent.color, 0.75);
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = tubeW * 2.1;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        sampled.forEach((p3, i) => {
          const pp = projectVec(p3);
          if (i === 0) ctx.moveTo(pp.x, pp.y);
          else ctx.lineTo(pp.x, pp.y);
        });
        ctx.stroke();
        // Crisp bright tube core
        ctx.globalAlpha = 1;
        ctx.strokeStyle = ent.color;
        ctx.lineWidth = tubeW;
        ctx.beginPath();
        sampled.forEach((p3, i) => {
          const pp = projectVec(p3);
          if (i === 0) ctx.moveTo(pp.x, pp.y);
          else ctx.lineTo(pp.x, pp.y);
        });
        ctx.stroke();
      } else if (ent.emissive) {
        const r = Math.max(8, pxR);
        const coreGrad = ctx.createRadialGradient(
          centerProj.x,
          centerProj.y,
          r * 0.08,
          centerProj.x,
          centerProj.y,
          r
        );
        coreGrad.addColorStop(0, "#fffbeb");
        coreGrad.addColorStop(0.45, "#fde047");
        coreGrad.addColorStop(0.82, ent.color);
        coreGrad.addColorStop(1, "#f97316");
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(centerProj.x, centerProj.y, r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const r = Math.max(6, pxR);
        const grad = ctx.createRadialGradient(
          centerProj.x - r * 0.25,
          centerProj.y - r * 0.25,
          r * 0.1,
          centerProj.x,
          centerProj.y,
          r
        );
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.32, ent.color);
        grad.addColorStop(1, shadeHex(ent.color, 0.38));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(centerProj.x, centerProj.y, r, 0, Math.PI * 2);
        ctx.fill();

        if (ent.texture === "earth") {
          ctx.fillStyle = "rgba(34, 197, 94, 0.72)";
          ctx.beginPath();
          ctx.ellipse(
            centerProj.x - r * 0.2,
            centerProj.y - r * 0.1,
            r * 0.32,
            r * 0.22,
            0.4,
            0,
            Math.PI * 2
          );
          ctx.fill();
        } else if (ent.texture === "banded") {
          ctx.strokeStyle = "rgba(255, 237, 213, 0.45)";
          ctx.lineWidth = Math.max(1.5, r * 0.12);
          ctx.beginPath();
          ctx.ellipse(centerProj.x, centerProj.y, r * 0.9, r * 0.22, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (ent.ringColor) {
        const r = Math.max(8, pxR);
        ctx.strokeStyle = ent.ringColor;
        ctx.lineWidth = Math.max(2.5, r * 0.2);
        ctx.beginPath();
        ctx.ellipse(centerProj.x, centerProj.y, r * 1.85, r * 0.46, -0.25, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (ent.label) {
        const outerR = ent.emissive ? Math.max(24, pxR * 1.48) : Math.max(16, pxR * 1.15);
        let ly = centerProj.y - outerR - 22;
        let lx = centerProj.x;
        // Nudge overlapping pills apart cleanly so labels never collide with rings or other pills
        for (const prev of pendingLabels) {
          if (Math.abs(lx - prev.x) < 130 && Math.abs(ly - prev.y) < 32) {
            ly -= 32;
            lx += lx >= w * 0.5 ? 28 : -28;
          }
        }
        ly = Math.max(64, Math.min(h - 32, ly));
        lx = Math.max(76, Math.min(w - 76, lx));
        pendingLabels.push({
          text: ent.label,
          x: lx,
          y: ly,
          anchor: { x: centerProj.x, y: centerProj.y - Math.max(6, pxR) - 2 },
        });
        hitBoxes.push({ label: ent.label, x: centerProj.x, y: centerProj.y, r: Math.max(16, pxR) });
      }

      ctx.restore();
    }

    // 3D Particle Systems
    const liveP = liveRef?.current;
    const rateMult =
      liveP?.control && liveP.control.bind.property === "rate"
        ? 0.25 + resolveControlScalar(liveP.control, liveP.controlValue) * 1.9
        : liveP?.control && liveP.control.bind.property === "active"
          ? resolveControlScalar(liveP.control, liveP.controlValue)
          : 1;

    for (const ps of blueprint.particles) {
      if (rateMult <= 0.02) continue;
      const count = ps.count ?? 12;
      const spread = ps.spread ?? 1.0;
      for (let i = 0; i < count; i++) {
        const phase = (t * 0.7 * rateMult + i / count) % 1;
        const angle = (i * 2.399) % (Math.PI * 2);
        let px = ps.origin[0] + Math.cos(angle) * spread * 0.45;
        let py = ps.origin[1];
        let pz = ps.origin[2] + Math.sin(angle) * spread * 0.45;

        if (ps.kind === "rising") py += phase * 1.9;
        else if (ps.kind === "falling") py += (1 - phase) * 1.9 - 1.0;
        else if (ps.kind === "orbit") {
          const oa = t * 1.8 + (i / count) * Math.PI * 2;
          px = ps.origin[0] + Math.cos(oa) * spread;
          pz = ps.origin[2] + Math.sin(oa) * spread;
        } else {
          px += Math.cos(angle) * phase * spread;
          py += Math.sin(angle) * phase * spread;
        }

        const pp = projectVec(new THREE.Vector3(px, py, pz));
        ctx.save();
        ctx.globalAlpha = 0.85 * (ps.kind === "rising" || ps.kind === "spark" ? 1 - phase * 0.7 : 1);
        ctx.fillStyle = ps.color;
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 3D Arrows with Arrowheads
    for (const arr of blueprint.arrows) {
      const p1 = projectVec(arr.from);
      const p2 = projectVec(arr.to);
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy);
      ctx.save();
      ctx.strokeStyle = arr.color;
      ctx.fillStyle = arr.color;
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      if (len > 10) {
        const ang = Math.atan2(dy, dx);
        const head = 11;
        ctx.beginPath();
        ctx.moveTo(p2.x, p2.y);
        ctx.lineTo(p2.x - head * Math.cos(ang - 0.42), p2.y - head * Math.sin(ang - 0.42));
        ctx.lineTo(p2.x - head * Math.cos(ang + 0.42), p2.y - head * Math.sin(ang + 0.42));
        ctx.closePath();
        ctx.fill();
      }

      if (arr.label) {
        pendingLabels.push({
          text: arr.label,
          x: (p1.x + p2.x) / 2,
          y: (p1.y + p2.y) / 2 - 18,
          color: arr.color,
          border: arr.color,
        });
      }
      ctx.restore();
    }

    // De-overlap and draw all labels in final top pass so particles never obscure them
    const placedLabelBoxes: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    ctx.font = "bold 13.5px system-ui, sans-serif";
    for (const lbl of pendingLabels) {
      const tw = Math.min(240, ctx.measureText(lbl.text).width + 20);
      const cx = Math.max(tw / 2 + 10, Math.min(w - tw / 2 - 10, lbl.x));
      let cy = Math.max(22, Math.min(h - 22, lbl.y));
      const padX = 6;
      const halfH = 15;
      const overlaps = (testY: number) =>
        placedLabelBoxes.some(
          (b) =>
            cx - tw / 2 - padX < b.x2 &&
            cx + tw / 2 + padX > b.x1 &&
            testY - halfH < b.y2 &&
            testY + halfH > b.y1
        );
      if (overlaps(cy)) {
        for (let step = 1; step <= 6; step++) {
          const downY = cy + step * 30;
          if (downY <= h - 22 && !overlaps(downY)) {
            cy = downY;
            break;
          }
          const upY = cy - step * 30;
          if (upY >= 22 && !overlaps(upY)) {
            cy = upY;
            break;
          }
        }
      }
      placedLabelBoxes.push({
        x1: cx - tw / 2,
        y1: cy - halfH,
        x2: cx + tw / 2,
        y2: cy + halfH,
      });
      drawPillLabel(ctx, lbl.text, cx, cy, lbl.color, lbl.border, isLightTheme, lbl.anchor);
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
// WebGL Capability Detection
// ---------------------------------------------------------------------------

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Main Component (WebGL first, True Software-3D Projection Fallback)
// ---------------------------------------------------------------------------

interface ModelAttribution {
  title: string;
  author: string;
  license: string;
  sourceUrl?: string;
}

interface ModelComponentInfo {
  id: string;
  name: string;
  parentEntityId: string;
}

interface ComponentHandle {
  id: string;
  name: string;
  mesh: THREE.Mesh;
  mats: Array<{ mat: THREE.Material; baseOpacity: number; baseTransparent: boolean }>;
}

const MAX_GLB_BYTES = 15 * 1024 * 1024;
const BVH_MIN_VERTICES = 1500;

async function readArrayBufferWithProgress(
  resp: Response,
  signal: AbortSignal,
  onProgress: (pct: number) => void
): Promise<ArrayBuffer> {
  const totalHeader = Number(resp.headers.get("content-length"));
  const expectedTotal =
    Number.isFinite(totalHeader) && totalHeader > 0 ? totalHeader : 0;

  if (!resp.body) {
    const buf = await resp.arrayBuffer();
    onProgress(100);
    return buf;
  }

  const reader = resp.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;

  while (true) {
    if (signal.aborted) {
      await reader.cancel().catch(() => {});
      throw new DOMException("Aborted", "AbortError");
    }
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    loaded += value.byteLength;
    if (loaded > MAX_GLB_BYTES) {
      await reader.cancel().catch(() => {});
      throw new Error("asset_too_large");
    }
    chunks.push(value);
    if (expectedTotal > 0) {
      onProgress(Math.min(99, Math.round((loaded / expectedTotal) * 100)));
    }
  }

  const merged = new Uint8Array(loaded);
  let offset = 0;
  for (const ch of chunks) {
    merged.set(ch, offset);
    offset += ch.byteLength;
  }
  onProgress(100);
  return merged.buffer;
}

function cleanComponentLabel(raw: string, fallback: string): string {
  const cleaned = raw
    .replace(/[_-]+/g, " ")
    .replace(/\b(mesh|node|primitive|object|group)\s*\d*\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length >= 2 ? cleaned.slice(0, 32) : fallback;
}

function disposeMaterialMaps(mat: THREE.Material) {
  const rec = mat as unknown as Record<string, unknown>;
  for (const key of [
    "map",
    "normalMap",
    "roughnessMap",
    "metalnessMap",
    "aoMap",
    "emissiveMap",
    "alphaMap",
  ]) {
    const tex = rec[key];
    if (tex instanceof THREE.Texture) {
      tex.dispose();
    }
  }
  mat.dispose();
}

function disposeObjectResources(rootObj: THREE.Object3D) {
  rootObj.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh ||
      obj instanceof THREE.Points ||
      obj instanceof THREE.Line
    ) {
      if (obj.geometry && "boundsTree" in obj.geometry) {
        (obj.geometry as { boundsTree?: unknown }).boundsTree = undefined;
      }
      obj.geometry?.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach(disposeMaterialMaps);
      else if (obj.material) disposeMaterialMaps(obj.material);
    } else if (obj instanceof THREE.Sprite) {
      disposeMaterialMaps(obj.material);
    }
  });
}

function collectMaterials(rootObj: THREE.Object3D): Array<{
  mat: THREE.Material;
  baseOpacity: number;
  baseTransparent: boolean;
}> {
  const seen = new Set<THREE.Material>();
  const out: Array<{ mat: THREE.Material; baseOpacity: number; baseTransparent: boolean }> = [];
  rootObj.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (m && !seen.has(m)) {
        seen.add(m);
        out.push({
          mat: m,
          baseOpacity: typeof m.opacity === "number" ? m.opacity : 1,
          baseTransparent: Boolean(m.transparent),
        });
      }
    }
  });
  return out;
}

export function ThreeScene({
  spec,
  onFallback,
  onSelectLabel,
  highlightIds,
  visualPatch,
  control,
  controlValue,
}: ThreeSceneProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const renderNowRef = useRef<(() => void) | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [assetUi, setAssetUi] = useState<{
    forSpec: VisualSpec | null;
    loadingCount: number;
    progressPct: number | null;
    attributions: ModelAttribution[];
    failedLabels: string[];
    components: ModelComponentInfo[];
    selectedComponentId: string | null;
    hiddenComponentIds: string[];
    partsOpen: boolean;
  }>({
    forSpec: null,
    loadingCount: 0,
    progressPct: null,
    attributions: [],
    failedLabels: [],
    components: [],
    selectedComponentId: null,
    hiddenComponentIds: [],
    partsOpen: false,
  });
  const liveRef = useRef<LiveSceneParams>({
    focusIds: [],
    hiddenIds: [],
    selectedComponentId: null,
    hiddenComponentIds: [],
    dimOthers: true,
  });

  const activeSelectedComponentId =
    assetUi.forSpec === spec ? assetUi.selectedComponentId : null;
  const activeHiddenComponentIds = React.useMemo(
    () => (assetUi.forSpec === spec ? assetUi.hiddenComponentIds : []),
    [assetUi.forSpec, assetUi.hiddenComponentIds, spec]
  );

  useEffect(() => {
    liveRef.current = {
      focusIds:
        highlightIds && highlightIds.length > 0
          ? highlightIds
          : visualPatch?.focusIds ?? [],
      hiddenIds: visualPatch?.hiddenIds ?? [],
      selectedComponentId: activeSelectedComponentId,
      hiddenComponentIds: activeHiddenComponentIds,
      dimOthers: visualPatch?.dimOthers ?? true,
      control,
      controlValue,
    };
    renderNowRef.current?.();
  }, [activeSelectedComponentId, activeHiddenComponentIds, visualPatch, highlightIds, control, controlValue]);

  useEffect(() => {
    const container = stageRef.current;
    if (!container) return;

    const blueprint = specToBlueprint(spec);
    if (visualPatch?.cameraHint) {
      blueprint.cameraPos = visualPatch.cameraHint;
    }

    if (!hasWebGL() || blueprint.entities.length === 0) {
      return runSoftware3D(container, blueprint, onSelectLabel, liveRef);
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      onFallback?.();
      return runSoftware3D(container, blueprint, onSelectLabel, liveRef);
    }

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(200, container.clientHeight);
    const isCoarseMobile = window.matchMedia?.("(pointer: coarse)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarseMobile ? 1.5 : 2));
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(...blueprint.cameraPos);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.95));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.35);
    dirLight.position.set(5, 8, 6);
    scene.add(dirLight);
    scene.add(new THREE.PointLight(0xfffbeb, 2.0, 24));

    if (blueprint.theme === "space") {
      const starPositions = new Float32Array(160 * 3);
      for (let i = 0; i < 160; i++) {
        starPositions[i * 3] = (Math.random() - 0.5) * 28;
        starPositions[i * 3 + 1] = (Math.random() - 0.5) * 18;
        starPositions[i * 3 + 2] = -6 - Math.random() * 10;
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
      scene.add(
        new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0x94a3b8, size: 0.08 }))
      );
    } else {
      const grid = new THREE.GridHelper(12, 12, 0x6b645c, 0x9aa396);
      grid.position.y = -2.2;
      scene.add(grid);
    }

    const root = new THREE.Group();
    scene.add(root);

    for (const r of blueprint.orbitRings) {
      const ringMesh = new THREE.Mesh(
        new THREE.TorusGeometry(r.r, 0.018, 8, 72),
        new THREE.MeshBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.72 })
      );
      ringMesh.rotation.x = Math.PI / 2;
      root.add(ringMesh);
    }

    const orbiters: Array<{ pivot: THREE.Group; speed: number }> = [];
    const bobbers: Array<{ mesh: THREE.Object3D; baseY: number; phase: number }> = [];
    const spinners: Array<{ id: string; mesh: THREE.Object3D; speed: number }> = [];
    const labelSprites: Array<{ sprite: THREE.Sprite; baseY: number; leader?: THREE.Line }> = [];
    const entityHandles: Array<{
      id: string;
      holder: THREE.Group;
      mats: Array<{ mat: THREE.Material; baseOpacity: number; baseTransparent: boolean }>;
      components?: ComponentHandle[];
      baseScale: THREE.Vector3;
    }> = [];
    const pendingAssetLoads: Array<{
      ent: RenderEntity;
      holder: THREE.Group;
      fallbackMesh: THREE.Mesh;
      handle: {
        id: string;
        holder: THREE.Group;
        mats: Array<{ mat: THREE.Material; baseOpacity: number; baseTransparent: boolean }>;
        components?: ComponentHandle[];
        baseScale: THREE.Vector3;
      };
    }> = [];

    for (const ent of blueprint.entities) {
      if (ent.kind === "grid") {
        const gw = ent.gridW ?? (ent.scale[0] || 1) * 3.0;
        const divs = Math.max(2, Math.min(20, ent.gridH ?? 8));
        const gridObj = new THREE.GridHelper(gw, divs, ent.color, ent.color);
        gridObj.rotation.copy(ent.rot);
        gridObj.position.copy(ent.pos);
        if (ent.label) {
          gridObj.userData.label = ent.label;
          const sp = makeTextSprite(ent.label);
          sp.position.set(0, 0.5, 0);
          gridObj.add(sp);
        }
        root.add(gridObj);
        continue;
      }

      let geo: THREE.BufferGeometry;
      if (ent.kind === "box") {
        geo = new THREE.BoxGeometry(ent.scale[0], ent.scale[1], ent.scale[2]);
      } else if (ent.kind === "wedge") {
        geo = createWedgeGeometry(ent.scale[0], ent.scale[1], ent.scale[2]);
      } else if (ent.kind === "plane") {
        geo = new THREE.BoxGeometry(ent.scale[0], 0.08, ent.scale[2]);
      } else if (ent.kind === "cylinder") {
        geo = new THREE.CylinderGeometry(ent.radius, ent.radius, ent.scale[1] * 1.3, 28);
      } else if (ent.kind === "cone") {
        geo = new THREE.ConeGeometry(ent.radius, ent.scale[1] * 1.4, 24);
      } else if (ent.kind === "torus") {
        geo = new THREE.TorusGeometry(
          ent.radius,
          Math.min(0.055, Math.max(0.024, ent.radius * 0.04)),
          16,
          64
        );
      } else if (ent.kind === "wave") {
        const curve = new THREE.CatmullRomCurve3(
          sampleWavePoints(ent.amplitude ?? 0.45, ent.frequency ?? 2.2, ent.scale[0] || 1, 36)
        );
        geo = new THREE.TubeGeometry(curve, 40, Math.max(0.05, ent.radius * 0.16), 10, false);
      } else if (ent.kind === "helix") {
        const curve = new THREE.CatmullRomCurve3(
          sampleHelixPoints(ent.radius || 0.45, ent.turns ?? 2.5, ent.scale[1] || 1, 44)
        );
        geo = new THREE.TubeGeometry(curve, 48, Math.max(0.045, ent.radius * 0.14), 10, false);
      } else if (ent.kind === "tube" && ent.points && ent.points.length >= 2) {
        const curve = new THREE.CatmullRomCurve3(ent.points);
        geo = new THREE.TubeGeometry(curve, 24, Math.max(0.05, ent.radius * 0.25), 10, false);
      } else {
        geo = new THREE.SphereGeometry(ent.radius, 28, 28);
      }

      const tex =
        ent.texture && ent.texture !== "solid" && ent.texture !== "glow"
          ? makeProceduralTexture(ent.texture, ent.color)
          : undefined;

      const baseTransparent = ent.texture === "glass";
      const baseOpacity = ent.texture === "glass" ? 0.52 : 1;

      const mat = ent.emissive
        ? new THREE.MeshBasicMaterial({
          color: tex ? 0xffffff : ent.color,
          ...(tex ? { map: tex } : {}),
          transparent: baseTransparent,
          opacity: baseOpacity,
        })
        : new THREE.MeshStandardMaterial({
          color: tex ? 0xffffff : ent.color,
          ...(tex ? { map: tex } : {}),
          roughness: ent.texture === "metallic" ? 0.22 : 0.45,
          metalness: ent.texture === "metallic" ? 0.65 : 0.05,
          transparent: baseTransparent,
          opacity: baseOpacity,
          side: ent.kind === "wedge" ? THREE.DoubleSide : THREE.FrontSide,
        });

      const mesh = new THREE.Mesh(geo, mat);
      if (ent.kind === "sphere") mesh.scale.set(...ent.scale);
      mesh.rotation.copy(ent.rot);
      if (ent.label) mesh.userData.label = ent.label;

      const holder = new THREE.Group();
      holder.add(mesh);

      if (ent.emissive && ent.kind === "sphere") {
        const glowSprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: makeGlowTexture(ent.color),
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            opacity: 0.9,
          })
        );
        const gs = ent.radius * 3.8;
        glowSprite.scale.set(gs, gs, 1);
        glowSprite.renderOrder = 0;
        holder.add(glowSprite);
      }

      if (ent.ringColor) {
        const satRing = new THREE.Mesh(
          new THREE.RingGeometry(ent.radius * 1.35, ent.radius * 2.1, 36),
          new THREE.MeshStandardMaterial({
            color: ent.ringColor,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.85,
          })
        );
        satRing.rotation.x = Math.PI / 2.4;
        holder.add(satRing);
      }

      if (ent.label) {
        const labelY = ent.emissive ? ent.radius * 1.48 + 0.55 : ent.radius + 0.68;
        const leaderGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, ent.radius * 1.04, 0),
          new THREE.Vector3(0, labelY - 0.24, 0),
        ]);
        const leaderLine = new THREE.Line(
          leaderGeo,
          new THREE.LineBasicMaterial({
            color: 0xfef3c7,
            transparent: true,
            opacity: 0.72,
          })
        );
        holder.add(leaderLine);

        const sp = makeTextSprite(ent.label);
        sp.position.set(0, labelY, 0);
        holder.add(sp);
        labelSprites.push({ sprite: sp, baseY: labelY, leader: leaderLine });
      }

      const handle = {
        id: ent.id,
        holder,
        mats: [{ mat, baseOpacity, baseTransparent }],
        baseScale: holder.scale.clone(),
      };
      entityHandles.push(handle);

      if (ent.assetQuery || ent.assetUrl) {
        // Show primitive fallback while external GLB downloads so stage is never blank.
        mesh.visible = true;
        pendingAssetLoads.push({ ent, holder, fallbackMesh: mesh, handle });
      }

      if (ent.spin) spinners.push({ id: ent.id, mesh, speed: ent.spin });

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

    // WebGL Particle Systems (rising, falling, orbit, spark)
    interface WebglParticleSystem {
      spec: Scene3DParticleSystem;
      geo: THREE.BufferGeometry;
      mat: THREE.PointsMaterial;
      positions: Float32Array;
      angles: Float32Array;
      count: number;
      spread: number;
    }
    const particleSystems: WebglParticleSystem[] = [];
    for (const ps of blueprint.particles) {
      const count = ps.count ?? 12;
      const spread = ps.spread ?? 1.0;
      const positions = new Float32Array(count * 3);
      const angles = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        angles[i] = (i * 2.399) % (Math.PI * 2);
        positions[i * 3] = ps.origin[0] + Math.cos(angles[i]!) * spread * 0.45;
        positions[i * 3 + 1] = ps.origin[1];
        positions[i * 3 + 2] = ps.origin[2] + Math.sin(angles[i]!) * spread * 0.45;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const pMat = new THREE.PointsMaterial({
        color: ps.color,
        size: 0.12,
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      });
      const pointsObj = new THREE.Points(pGeo, pMat);
      pointsObj.renderOrder = 1;
      root.add(pointsObj);
      particleSystems.push({ spec: ps, geo: pGeo, mat: pMat, positions, angles, count, spread });
    }

    for (const arr of blueprint.arrows) {
      const dir = new THREE.Vector3().subVectors(arr.to, arr.from);
      const len = dir.length();
      if (len > 0.05) {
        root.add(
          new THREE.ArrowHelper(dir.clone().normalize(), arr.from, len, arr.color, 0.35, 0.2)
        );
      }
      if (arr.label) {
        const sp = makeTextSprite(arr.label, arr.color);
        sp.position.copy(arr.from).lerp(arr.to, 0.5).add(new THREE.Vector3(0, 0.45, 0));
        root.add(sp);
      }
    }

    let dragging = false;
    let moved = false;
    let lastX = 0;
    let lastY = 0;
    let rotY = 0;
    let rotX = 0;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;

    const raycaster = new THREE.Raycaster();
    raycaster.firstHitOnly = true;
    const pointerNdc = new THREE.Vector2();

    const onDown = (e: PointerEvent) => {
      dragging = true;
      moved = false;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
      rotY += dx * 0.008;
      rotX = Math.max(-0.85, Math.min(0.85, rotX + dy * 0.006));
      lastX = e.clientX;
      lastY = e.clientY;
      root.rotation.y = rotY;
      root.rotation.x = rotX;
      if (reducedMotion) renderNowRef.current?.();
    };
    const onUp = (e: PointerEvent) => {
      if (dragging && !moved) {
        const rect = dom.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(pointerNdc, camera);
          const hits = raycaster.intersectObjects(root.children, true);
          for (const hit of hits) {
            if (!hit.object.visible) continue;
            const compId = hit.object?.userData?.componentId as string | undefined;
            const hitLabel =
              (hit.object?.userData?.componentName as string | undefined) ??
              (hit.object?.userData?.label as string | undefined);
            if (compId) {
              setAssetUi((prev) =>
                prev.forSpec === spec
                  ? {
                      ...prev,
                      selectedComponentId:
                        prev.selectedComponentId === compId ? null : compId,
                    }
                  : prev
              );
            }
            if (hitLabel && onSelectLabel) {
              onSelectLabel(hitLabel);
            }
            if (compId || hitLabel) break;
          }
        }
      }
      dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camera.position.z = Math.max(4.5, Math.min(14, camera.position.z + e.deltaY * 0.005));
      if (reducedMotion) renderNowRef.current?.();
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
      if (reducedMotion) renderNowRef.current?.();
    });
    ro.observe(container);

    let cancelled = false;
    const assetAbort = new AbortController();
    let dracoLoader: DRACOLoader | null = null;
    let startAssetsTimer: number | null = null;

    if (pendingAssetLoads.length > 0) {
      dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath("/api/assets/draco/");
      const gltfLoader = new GLTFLoader();
      gltfLoader.setDRACOLoader(dracoLoader);

      const expectedCount = pendingAssetLoads.length;
      const pctMap = new Map<string, number>();
      const pushProgress = (id: string, pct: number) => {
        pctMap.set(id, pct);
        const total = Array.from(pctMap.values()).reduce((a, b) => a + b, 0);
        const avg = Math.round(total / expectedCount);
        setAssetUi((prev) =>
          prev.forSpec === spec ? { ...prev, progressPct: avg } : prev
        );
      };

      // Defer one tick so React Strict Mode's dev unmount cancels cleanly before network fetches.
      startAssetsTimer = window.setTimeout(() => {
        if (cancelled) return;
        setAssetUi({
          forSpec: spec,
          loadingCount: expectedCount,
          progressPct: 0,
          attributions: [],
          failedLabels: [],
          components: [],
          selectedComponentId: null,
          hiddenComponentIds: [],
          partsOpen: false,
        });

        for (const item of pendingAssetLoads) {
        (async () => {
          let glbAttached = false;
          try {
            let fetchUrl: string | null = null;
            let metaTitle: string | undefined;
            let metaAuthor: string | undefined;
            let metaLicense: string | undefined;
            let metaSourceUrl: string | undefined;

            if (item.ent.assetUrl) {
              fetchUrl =
                item.ent.assetUrl.startsWith("/api/assets/file?") ||
                item.ent.assetUrl.startsWith("/models/")
                  ? item.ent.assetUrl
                  : `/api/assets/file?url=${encodeURIComponent(item.ent.assetUrl)}`;
              metaTitle =
                item.ent.assetMeta?.title || item.ent.label || "External 3D Model";
              metaAuthor =
                item.ent.assetMeta?.author ||
                item.ent.assetMeta?.provider ||
                "External Source";
              metaLicense = item.ent.assetMeta?.license || "External GLB";
              metaSourceUrl =
                item.ent.assetMeta?.sourceUrl ||
                (item.ent.assetUrl.startsWith("https://")
                  ? item.ent.assetUrl
                  : undefined);
            } else if (item.ent.assetQuery) {
              const resolveResp = await fetch("/api/assets/resolve", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                signal: assetAbort.signal,
                body: JSON.stringify({ objectName: item.ent.assetQuery }),
              });
              if (!resolveResp.ok) return;

              const resolved = (await resolveResp.json()) as {
                found?: boolean;
                assetUrl?: string;
                title?: string;
                author?: string;
                license?: string;
                sourceUrl?: string;
              };
              if (
                !resolved.found ||
                typeof resolved.assetUrl !== "string" ||
                !resolved.assetUrl.startsWith("/api/assets/file?")
              ) {
                return;
              }
              fetchUrl = resolved.assetUrl;
              metaTitle = resolved.title;
              metaAuthor = resolved.author;
              metaLicense = resolved.license;
              metaSourceUrl = resolved.sourceUrl;
            }

            if (!fetchUrl) {
              throw new Error("External 3D model could not be resolved");
            }

            // Load optional Meshopt decoder without blocking standard/Draco GLB models on chunk failures.
            const meshoptPromise = import("three/examples/jsm/libs/meshopt_decoder.module.js")
              .then(async (m) => {
                await m.MeshoptDecoder.ready;
                return m.MeshoptDecoder;
              })
              .catch(() => null);

            let buffer: ArrayBuffer | null = null;
            let lastFetchErr: unknown = null;
            for (let attempt = 0; attempt < 2; attempt++) {
              try {
                const fileResp = await fetch(fetchUrl, { signal: assetAbort.signal });
                if (!fileResp.ok) {
                  throw new Error(`HTTP ${fileResp.status}`);
                }
                const nextBuf = await readArrayBufferWithProgress(
                  fileResp,
                  assetAbort.signal,
                  (pct) => {
                    if (!cancelled) pushProgress(item.ent.id, pct);
                  }
                );
                if (nextBuf.byteLength === 0 || nextBuf.byteLength > MAX_GLB_BYTES) {
                  throw new Error("Invalid GLB size");
                }
                buffer = nextBuf;
                break;
              } catch (fetchErr) {
                lastFetchErr = fetchErr;
                if (cancelled || assetAbort.signal.aborted) throw fetchErr;
                if (attempt === 0) {
                  await new Promise((r) => setTimeout(r, 450));
                }
              }
            }
            if (!buffer) {
              throw lastFetchErr ?? new Error("GLB download failed");
            }
            if (cancelled) return;

            const meshoptDecoder = await meshoptPromise;
            if (meshoptDecoder) {
              gltfLoader.setMeshoptDecoder(meshoptDecoder);
            }

            const gltf = await gltfLoader.parseAsync(buffer, "");
            if (cancelled) {
              disposeObjectResources(gltf.scene);
              return;
            }

            const box = new THREE.Box3().setFromObject(gltf.scene);
            const size = new THREE.Vector3();
            box.getSize(size);
            const maxDim = Math.max(size.x, size.y, size.z);
            if (!Number.isFinite(maxDim) || maxDim <= 0.0001) {
              disposeObjectResources(gltf.scene);
              return;
            }

            const center = new THREE.Vector3();
            box.getCenter(center);

            const targetSize = Math.max(0.8, item.ent.radius * 2.2);
            const wrapper = new THREE.Group();
            gltf.scene.position.sub(center);
            wrapper.add(gltf.scene);
            wrapper.scale.setScalar(targetSize / maxDim);
            wrapper.rotation.copy(item.ent.rot);

            // Isolate per-component materials, build BVH on dense meshes, and index named parts
            const seenMat = new Set<THREE.Material>();
            const components: ComponentHandle[] = [];
            let partIdx = 0;

            wrapper.traverse((obj) => {
              if (!(obj instanceof THREE.Mesh)) return;
              partIdx += 1;
              const fallbackName = item.ent.label
                ? `${item.ent.label} Part ${partIdx}`
                : `Part ${partIdx}`;
              const rawName = obj.name || obj.parent?.name || "";
              const compName = cleanComponentLabel(rawName, fallbackName);
              const compId = `${item.ent.id}::part-${partIdx}`;

              const rawMats = Array.isArray(obj.material) ? obj.material : [obj.material];
              const clonedMats = rawMats.map((m) => {
                if (!m) return m;
                if (!seenMat.has(m)) {
                  seenMat.add(m);
                  return m;
                }
                return m.clone();
              });
              obj.material = Array.isArray(obj.material) ? clonedMats : clonedMats[0]!;

              const compMats = clonedMats
                .filter((m): m is THREE.Material => Boolean(m))
                .map((m) => ({
                  mat: m,
                  baseOpacity: typeof m.opacity === "number" ? m.opacity : 1,
                  baseTransparent: Boolean(m.transparent),
                }));

              const posAttr = obj.geometry?.getAttribute("position");
              if (posAttr && posAttr.count >= BVH_MIN_VERTICES && !obj.geometry.boundsTree) {
                try {
                  obj.geometry.boundsTree = new MeshBVH(obj.geometry);
                  obj.raycast = acceleratedRaycast;
                } catch {
                  // Continue without BVH acceleration if a mesh uses non-standard topology
                }
              }

              obj.userData.componentId = compId;
              obj.userData.componentName = compName;
              obj.userData.label = compName;
              components.push({ id: compId, name: compName, mesh: obj, mats: compMats });
            });

            const mats = collectMaterials(wrapper);
            if (mats.length === 0) {
              disposeObjectResources(wrapper);
              return;
            }

            item.holder.remove(item.fallbackMesh);
            disposeObjectResources(item.fallbackMesh);
            item.holder.add(wrapper);
            glbAttached = true;
            item.handle.mats = mats;
            item.handle.components = components.length > 0 ? components : undefined;

            const spinEntry = spinners.find((s) => s.id === item.ent.id);
            if (spinEntry) spinEntry.mesh = wrapper;

            if (reducedMotion) renderNowRef.current?.();

            setAssetUi((prev) => {
              const base =
                prev.forSpec === spec
                  ? prev
                  : {
                      forSpec: spec,
                      loadingCount: 0,
                      progressPct: null,
                      attributions: [],
                      failedLabels: [],
                      components: [],
                      selectedComponentId: null,
                      hiddenComponentIds: [],
                      partsOpen: false,
                    };
              const nextComps =
                components.length > 1
                  ? [
                      ...base.components,
                      ...components.map((c) => ({
                        id: c.id,
                        name: c.name,
                        parentEntityId: item.ent.id,
                      })),
                    ]
                  : base.components;
              const nextAttrs =
                metaTitle && metaAuthor && metaLicense
                  ? [
                      ...base.attributions,
                      {
                        title: metaTitle,
                        author: metaAuthor,
                        license: metaLicense,
                        sourceUrl: metaSourceUrl,
                      },
                    ]
                  : base.attributions;
              return {
                ...base,
                components: nextComps,
                attributions: nextAttrs,
              };
            });
          } catch (err) {
            if (!cancelled) {
              item.fallbackMesh.visible = true;
              const failLabel =
                item.ent.assetMeta?.title || item.ent.label || item.ent.assetQuery || "3D model";
              setAssetUi((prev) =>
                prev.forSpec === spec
                  ? {
                      ...prev,
                      failedLabels: prev.failedLabels.includes(failLabel)
                        ? prev.failedLabels
                        : [...prev.failedLabels, failLabel],
                    }
                  : prev
              );
              console.warn("[ThreeScene] GLB asset load failed:", item.ent.id, err);
            }
          } finally {
            if (!cancelled && !glbAttached) {
              item.fallbackMesh.visible = true;
            }
            if (!cancelled) {
              setAssetUi((prev) =>
                prev.forSpec === spec
                  ? {
                      ...prev,
                      loadingCount: Math.max(0, prev.loadingCount - 1),
                      progressPct: prev.loadingCount <= 1 ? null : prev.progressPct,
                    }
                  : prev
              );
            }
          }
        })();
        }
      }, 0);
    }

    const startTimeMs = performance.now();
    let lastTimeMs = startTimeMs;

    const applyAndRender = (advanceAnimations: boolean) => {
      const nowMs = performance.now();
      const dt = Math.min(0.1, Math.max(0, (nowMs - lastTimeMs) / 1000));
      lastTimeMs = nowMs;
      const elapsed = (nowMs - startTimeMs) / 1000;
      const live = liveRef.current;
      const focusIds = live.focusIds;
      const hasFocus = focusIds.length > 0;
      const hiddenAll = new Set([...live.hiddenIds, ...live.hiddenComponentIds]);
      const ctrl = live.control;
      const ctrlScalar = ctrl ? resolveControlScalar(ctrl, live.controlValue) : 1;

      // Apply focusPerSentence / visualPatch highlight, component selection & visibility, and controls
      for (const h of entityHandles) {
        const entityHidden = hiddenAll.has(h.id);
        h.holder.visible = !entityHidden;
        if (entityHidden) continue;

        const isFocused = !hasFocus || focusIds.includes(h.id);
        const isCtrlTarget = Boolean(ctrl && ctrl.bind.targetId === h.id);

        if (h.components && h.components.length > 0) {
          const selectedInThisEntity =
            live.selectedComponentId !== null &&
            h.components.some((c) => c.id === live.selectedComponentId);

          for (const comp of h.components) {
            const compHidden = hiddenAll.has(comp.id) || hiddenAll.has(comp.name);
            comp.mesh.visible = !compHidden;
            if (compHidden) continue;

            const compFocused = selectedInThisEntity
              ? comp.id === live.selectedComponentId
              : !hasFocus || isFocused || focusIds.includes(comp.id) || focusIds.includes(comp.name);

            for (const entry of comp.mats) {
              let targetOpacity = entry.baseOpacity;
              if ((selectedInThisEntity || (hasFocus && live.dimOthers)) && !compFocused) {
                targetOpacity = Math.min(entry.baseOpacity, 0.22);
              }
              if (
                isCtrlTarget &&
                (ctrl?.bind.property === "opacity" || ctrl?.bind.property === "active")
              ) {
                targetOpacity = 0.12 + ctrlScalar * 0.88;
              }
              const shouldBeTransparent = entry.baseTransparent || targetOpacity < 0.99;
              if (entry.mat.transparent !== shouldBeTransparent) {
                entry.mat.transparent = shouldBeTransparent;
                entry.mat.needsUpdate = true;
              }
              entry.mat.opacity = targetOpacity;
            }
          }
        } else {
          for (const entry of h.mats) {
            let targetOpacity = entry.baseOpacity;
            if (hasFocus && !isFocused && live.dimOthers) {
              targetOpacity = Math.min(entry.baseOpacity, 0.24);
            }
            if (
              isCtrlTarget &&
              (ctrl?.bind.property === "opacity" || ctrl?.bind.property === "active")
            ) {
              targetOpacity = 0.12 + ctrlScalar * 0.88;
            }

            const shouldBeTransparent = entry.baseTransparent || targetOpacity < 0.99;
            if (entry.mat.transparent !== shouldBeTransparent) {
              entry.mat.transparent = shouldBeTransparent;
              entry.mat.needsUpdate = true;
            }
            entry.mat.opacity = targetOpacity;
          }
        }

        let scaleMult = isCtrlTarget && ctrl?.bind.property === "size" ? 0.55 + ctrlScalar * 1.0 : 1;
        if (advanceAnimations && hasFocus && isFocused) {
          scaleMult *= 1 + Math.sin(elapsed * 4.2) * 0.06;
        }
        h.holder.scale.set(
          h.baseScale.x * scaleMult,
          h.baseScale.y * scaleMult,
          h.baseScale.z * scaleMult
        );
      }

      if (advanceAnimations) {
        for (const o of orbiters) o.pivot.rotation.y += o.speed * dt;
        for (const s of spinners) {
          const isCtrlTarget = Boolean(ctrl && ctrl.bind.targetId === s.id);
          const spinMult =
            isCtrlTarget && ctrl?.bind.property === "spin"
              ? ctrlScalar * 2.4
              : isCtrlTarget && ctrl?.bind.property === "active"
                ? ctrlScalar
                : 1;
          s.mesh.rotation.y += s.speed * spinMult * dt;
        }
        for (const b of bobbers) b.mesh.position.y = b.baseY + Math.sin(elapsed * 2.4 + b.phase) * 0.1;

        const rateMult =
          ctrl && ctrl.bind.property === "rate"
            ? 0.25 + ctrlScalar * 2.0
            : ctrl && ctrl.bind.property === "active"
              ? ctrlScalar
              : 1;

        for (const psys of particleSystems) {
          psys.mat.opacity = rateMult <= 0.02 ? 0 : 0.88;
          if (rateMult <= 0.02) continue;
          const { spec: ps, positions, angles, count, spread, geo } = psys;
          for (let i = 0; i < count; i++) {
            const phase = (elapsed * 0.7 * rateMult + i / count) % 1;
            const ang = angles[i]!;
            let px = ps.origin[0] + Math.cos(ang) * spread * 0.45;
            let py = ps.origin[1];
            let pz = ps.origin[2] + Math.sin(ang) * spread * 0.45;

            if (ps.kind === "rising") py += phase * 1.9;
            else if (ps.kind === "falling") py += (1 - phase) * 1.9 - 1.0;
            else if (ps.kind === "orbit") {
              const oa = elapsed * 1.8 * rateMult + (i / count) * Math.PI * 2;
              px = ps.origin[0] + Math.cos(oa) * spread;
              pz = ps.origin[2] + Math.sin(oa) * spread;
            } else {
              px += Math.cos(ang) * phase * spread;
              py += Math.sin(ang) * phase * spread;
            }

            positions[i * 3] = px;
            positions[i * 3 + 1] = py;
            positions[i * 3 + 2] = pz;
          }
          const attr = geo.getAttribute("position") as THREE.BufferAttribute;
          attr.needsUpdate = true;
        }

        if (!dragging && orbiters.length === 0) {
          root.rotation.y = rotY + Math.sin(elapsed * 0.35) * 0.12;
        }
      }

      // De-overlap 3D label sprites in projected screen space
      if (labelSprites.length > 1) {
        for (const entry of labelSprites) {
          entry.sprite.position.y = entry.baseY;
        }
        root.updateMatrixWorld(true);
        const curW = Math.max(240, container.clientWidth);
        const curH = Math.max(200, container.clientHeight);
        const tmpWorld = new THREE.Vector3();
        const projected = labelSprites.map((entry) => {
          entry.sprite.getWorldPosition(tmpWorld);
          const p = tmpWorld.clone().project(camera);
          const ratio = Number(entry.sprite.userData.pillRatio ?? 0.7);
          const boxW = Math.max(58, ratio * 150);
          const boxH = 30;
          return {
            entry,
            sx: (p.x * 0.5 + 0.5) * curW,
            sy: (-p.y * 0.5 + 0.5) * curH,
            ndcZ: p.z,
            boxW,
            boxH,
          };
        });
        projected.sort((a, b) => a.sx - b.sx);
        const placed: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
        for (const item of projected) {
          let sy = item.sy;
          const halfW = item.boxW / 2 + 4;
          const halfH = item.boxH / 2 + 2;
          const hits = (testY: number) =>
            placed.some(
              (b) =>
                item.sx - halfW < b.x2 &&
                item.sx + halfW > b.x1 &&
                testY - halfH < b.y2 &&
                testY + halfH > b.y1
            );
          if (hits(sy)) {
            for (let step = 1; step <= 6; step++) {
              const upY = item.sy - step * 34;
              if (upY >= 24 && !hits(upY)) {
                sy = upY;
                break;
              }
              const downY = item.sy + step * 34;
              if (downY <= curH - 24 && !hits(downY)) {
                sy = downY;
                break;
              }
            }
          }
          placed.push({
            x1: item.sx - halfW,
            y1: sy - halfH,
            x2: item.sx + halfW,
            y2: sy + halfH,
          });
          if (Math.abs(sy - item.sy) > 1) {
            const ndcY = 1 - (sy / curH) * 2;
            const ndcX = (item.sx / curW) * 2 - 1;
            const targetWorld = new THREE.Vector3(ndcX, ndcY, item.ndcZ).unproject(camera);
            if (item.entry.sprite.parent) {
              const localTarget = item.entry.sprite.parent.worldToLocal(targetWorld);
              item.entry.sprite.position.y = localTarget.y;
            }
          }
        }
      }

      renderer.render(scene, camera);
    };

    renderNowRef.current = () => applyAndRender(false);

    if (reducedMotion) {
      applyAndRender(false);
    } else {
      const animate = () => {
        rafId = requestAnimationFrame(animate);
        applyAndRender(true);
      };
      animate();
    }

    return () => {
      cancelled = true;
      if (startAssetsTimer !== null) clearTimeout(startAssetsTimer);
      renderNowRef.current = null;
      assetAbort.abort();
      dracoLoader?.dispose();
      cancelAnimationFrame(rafId);
      ro.disconnect();
      dom.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      dom.removeEventListener("wheel", onWheel);

      disposeObjectResources(scene);
      renderer.dispose();
    };
    // cameraHint is read on initial scene mount; omitting it avoids tearing down & reloading GLBs per step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec, onFallback, onSelectLabel, reloadNonce]);

  const loadingCount = assetUi.forSpec === spec ? assetUi.loadingCount : 0;
  const progressPct = assetUi.forSpec === spec ? assetUi.progressPct : null;
  const attributions = assetUi.forSpec === spec ? assetUi.attributions : [];
  const failedLabels = assetUi.forSpec === spec ? assetUi.failedLabels : [];
  const components = assetUi.forSpec === spec ? assetUi.components : [];
  const partsOpen = assetUi.forSpec === spec ? assetUi.partsOpen : false;

  return (
    <div
      className="bks-three-shell"
      aria-label={spec ? `3D visual: ${spec.type}` : "3D interactive globe"}
    >
      <div ref={stageRef} className="bks-three-canvas" />
      {(loadingCount > 0 ||
        attributions.length > 0 ||
        failedLabels.length > 0 ||
        components.length > 0) && (
        <div className="bks-model-chips">
          {loadingCount > 0 && (
            <span className="bks-model-chip" role="status">
              {progressPct !== null && progressPct > 0
                ? `Loading model... ${progressPct}%`
                : "Loading model..."}
            </span>
          )}
          {failedLabels.length > 0 && (
            <span className="bks-model-chip" role="status">
              <span>3D model unavailable ({failedLabels[0]})</span>
              <button
                type="button"
                className="bks-parts-toggle"
                onClick={() => setReloadNonce((n) => n + 1)}
              >
                Retry 3D
              </button>
            </span>
          )}
          {attributions.map((attr, idx) => (
            <span key={`${attr.title}-${idx}`} className="bks-model-chip">
              <span>
                3D model: {attr.title} by {attr.author} ({attr.license})
              </span>
              {attr.sourceUrl && attr.sourceUrl.startsWith("https://") && (
                <a href={attr.sourceUrl} target="_blank" rel="noopener noreferrer">
                  Source
                </a>
              )}
            </span>
          ))}
          {components.length > 0 && (
            <div className="bks-parts-wrap">
              <button
                type="button"
                className="bks-parts-toggle"
                aria-expanded={partsOpen}
                onClick={() =>
                  setAssetUi((prev) =>
                    prev.forSpec === spec ? { ...prev, partsOpen: !prev.partsOpen } : prev
                  )
                }
              >
                Parts ({components.length})
              </button>
              {partsOpen && (
                <div className="bks-parts-list">
                  {activeHiddenComponentIds.length > 0 && (
                    <span className="bks-part-pill">
                      <button
                        type="button"
                        className="bks-part-btn"
                        onClick={() =>
                          setAssetUi((prev) =>
                            prev.forSpec === spec ? { ...prev, hiddenComponentIds: [] } : prev
                          )
                        }
                      >
                        Show all
                      </button>
                    </span>
                  )}
                  {components.map((comp) => {
                    const isSelected = activeSelectedComponentId === comp.id;
                    const isHidden = activeHiddenComponentIds.includes(comp.id);
                    return (
                      <span
                        key={comp.id}
                        className={`bks-part-pill ${
                          isSelected ? "bks-part-pill--active" : ""
                        } ${isHidden ? "bks-part-pill--hidden" : ""}`.trim()}
                      >
                        <button
                          type="button"
                          className="bks-part-btn"
                          onClick={() => {
                            setAssetUi((prev) =>
                              prev.forSpec === spec
                                ? {
                                    ...prev,
                                    selectedComponentId:
                                      prev.selectedComponentId === comp.id ? null : comp.id,
                                  }
                                : prev
                            );
                            onSelectLabel?.(comp.name);
                          }}
                        >
                          {comp.name}
                        </button>
                        <button
                          type="button"
                          className="bks-part-btn"
                          aria-label={isHidden ? `Show ${comp.name}` : `Hide ${comp.name}`}
                          onClick={() =>
                            setAssetUi((prev) => {
                              if (prev.forSpec !== spec) return prev;
                              const nextHidden = prev.hiddenComponentIds.includes(comp.id)
                                ? prev.hiddenComponentIds.filter((id) => id !== comp.id)
                                : [...prev.hiddenComponentIds, comp.id];
                              return { ...prev, hiddenComponentIds: nextHidden };
                            })
                          }
                        >
                          {isHidden ? "Show" : "Hide"}
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
