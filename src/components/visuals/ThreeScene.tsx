"use client";
// components/visuals/ThreeScene.tsx
// Dual-backend interactive Three.js 3D visual engine:
//   1) Full THREE.WebGLRenderer with procedural textures when WebGL is enabled.
//   2) Rich Three.js PerspectiveCamera + Vector3.project() 3D Canvas Diorama Renderer
//      when WebGL is disabled in Chrome (zero console errors, realistic 3D scenes + drag rotate!).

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
    } else if (kind === "banded") {
      const bands = ["#ea580c", "#fed7aa", "#c2410c", "#fdba74", "#9a3412", "#fde68a"];
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = bands[i % bands.length]!;
        ctx.fillRect(0, i * 13, 256, 13);
      }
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
// Blueprint Types (for Orbit, scene3d, and WebGL)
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
          radius: 1.45,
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

  if (s.type === "orbit") {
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

  if (s.type === "scene3d") {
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
    return { cameraPos: [0, 3.2, 8.6], entities, arrows, orbitRings: [], title: s.title };
  }

  return { cameraPos: [0, 3.2, 8.2], entities: [], arrows: [], orbitRings: [] };
}

// ---------------------------------------------------------------------------
// Realistic 3D Projected Diorama Renderer (Three.js PerspectiveCamera + Canvas2D)
// ---------------------------------------------------------------------------

type Projector = (x: number, y: number, z: number) => { x: number; y: number; dist: number };

function drawPillLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color = "#fef3c7",
  border = "rgba(245, 158, 11, 0.7)"
) {
  ctx.save();
  ctx.font = "bold 12px system-ui, sans-serif";
  const tw = ctx.measureText(text).width + 16;
  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.beginPath();
  ctx.roundRect(x - tw / 2, y - 12, tw, 24, 9);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawWaterCycleDiorama(
  ctx: CanvasRenderingContext2D,
  proj: Projector,
  w: number,
  h: number,
  t: number,
  stage: "evaporation" | "condensation" | "rain" | "all"
) {
  const showEvap = stage === "evaporation" || stage === "all";
  const showCond = stage === "condensation" || stage === "all";
  const showRain = stage === "rain" || stage === "all";

  // Subtle sky glow
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "rgba(14, 116, 144, 0.22)");
  sky.addColorStop(0.65, "rgba(15, 23, 42, 0.05)");
  sky.addColorStop(1, "rgba(2, 6, 23, 0.45)");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // 3D Ground Slab (left sea + right green land)
  const pFL = proj(-4.2, -1.6, 1.4);
  const pFR = proj(4.2, -1.6, 1.4);
  const pBR = proj(4.2, -1.6, -1.6);
  const pBL = proj(-4.2, -1.6, -1.6);
  const pMidF = proj(0.2, -1.6, 1.4);
  const pMidB = proj(0.2, -1.6, -1.6);

  // Sea polygon
  const seaGrad = ctx.createLinearGradient(pBL.x, pBL.y, pMidF.x, pMidF.y);
  seaGrad.addColorStop(0, "#0369a1");
  seaGrad.addColorStop(1, "#0ea5e9");
  ctx.fillStyle = seaGrad;
  ctx.beginPath();
  ctx.moveTo(pFL.x, pFL.y);
  ctx.lineTo(pMidF.x, pMidF.y);
  ctx.lineTo(pMidB.x, pMidB.y);
  ctx.lineTo(pBL.x, pBL.y);
  ctx.closePath();
  ctx.fill();

  // Sea front thickness
  ctx.fillStyle = "#075985";
  ctx.beginPath();
  ctx.moveTo(pFL.x, pFL.y);
  ctx.lineTo(pMidF.x, pMidF.y);
  ctx.lineTo(pMidF.x, pMidF.y + 22);
  ctx.lineTo(pFL.x, pFL.y + 22);
  ctx.closePath();
  ctx.fill();

  // Animated sea wave highlights
  ctx.strokeStyle = "rgba(186, 230, 253, 0.55)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const wp1 = proj(-3.4 + i * 0.2, -1.55, -0.8 + i * 0.75);
    const wp2 = proj(-0.4, -1.55, -0.8 + i * 0.75);
    const shift = Math.sin(t * 2 + i) * 6;
    ctx.beginPath();
    ctx.moveTo(wp1.x, wp1.y);
    ctx.quadraticCurveTo((wp1.x + wp2.x) / 2, wp1.y - 5 + shift, wp2.x, wp2.y);
    ctx.stroke();
  }

  // Green Valley Base
  const landGrad = ctx.createLinearGradient(pMidB.x, pMidB.y, pFR.x, pFR.y);
  landGrad.addColorStop(0, "#15803d");
  landGrad.addColorStop(1, "#22c55e");
  ctx.fillStyle = landGrad;
  ctx.beginPath();
  ctx.moveTo(pMidF.x, pMidF.y);
  ctx.lineTo(pFR.x, pFR.y);
  ctx.lineTo(pBR.x, pBR.y);
  ctx.lineTo(pMidB.x, pMidB.y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#14532d";
  ctx.beginPath();
  ctx.moveTo(pMidF.x, pMidF.y);
  ctx.lineTo(pFR.x, pFR.y);
  ctx.lineTo(pFR.x, pFR.y + 22);
  ctx.lineTo(pMidF.x, pMidF.y + 22);
  ctx.closePath();
  ctx.fill();

  // Layered 3D Mountain Peaks (lit side + shaded side + snow cap)
  const peaks = [
    { x: 1.9, z: -0.6, h: 2.3, w: 1.5, c1: "#16a34a", c2: "#14532d" },
    { x: 3.0, z: -0.2, h: 2.8, w: 1.65, c1: "#22c55e", c2: "#166534" },
  ];
  for (const pk of peaks) {
    const top = proj(pk.x, -1.6 + pk.h, pk.z);
    const left = proj(pk.x - pk.w, -1.6, pk.z + 0.5);
    const mid = proj(pk.x, -1.6, pk.z + 0.9);
    const right = proj(pk.x + pk.w, -1.6, pk.z + 0.2);

    ctx.fillStyle = pk.c1;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(left.x, left.y);
    ctx.lineTo(mid.x, mid.y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pk.c2;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(mid.x, mid.y);
    ctx.lineTo(right.x, right.y);
    ctx.closePath();
    ctx.fill();

    // Snow cap
    ctx.fillStyle = "#f1f5f9";
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(top.x + (left.x - top.x) * 0.28, top.y + (left.y - top.y) * 0.28);
    ctx.lineTo(top.x + (mid.x - top.x) * 0.24, top.y + (mid.y - top.y) * 0.24);
    ctx.lineTo(top.x + (right.x - top.x) * 0.28, top.y + (right.y - top.y) * 0.28);
    ctx.closePath();
    ctx.fill();
  }

  // Winding river from mountain down to the sea
  const r1 = proj(2.2, -1.5, 0.2);
  const r2 = proj(1.2, -1.55, 0.5);
  const r3 = proj(0.2, -1.58, 0.2);
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(r1.x, r1.y);
  ctx.quadraticCurveTo(r2.x, r2.y, r3.x, r3.y);
  ctx.stroke();

  // Glowing Sun with rays
  const sunP = proj(-2.8, 2.1, -0.5);
  const sunR = Math.max(24, (h * 0.42) / Math.max(1, sunP.dist) * 8);
  const glow = ctx.createRadialGradient(sunP.x, sunP.y, sunR * 0.3, sunP.x, sunP.y, sunR * 2.5);
  glow.addColorStop(0, "rgba(253, 224, 71, 0.9)");
  glow.addColorStop(0.5, "rgba(245, 158, 11, 0.3)");
  glow.addColorStop(1, "rgba(245, 158, 11, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunP.x, sunP.y, sunR * 2.5, 0, Math.PI * 2);
  ctx.fill();

  const sunBall = ctx.createRadialGradient(sunP.x - sunR * 0.25, sunP.y - sunR * 0.25, 4, sunP.x, sunP.y, sunR);
  sunBall.addColorStop(0, "#fef9c3");
  sunBall.addColorStop(0.5, "#fbbf24");
  sunBall.addColorStop(1, "#ea580c");
  ctx.fillStyle = sunBall;
  ctx.beginPath();
  ctx.arc(sunP.x, sunP.y, sunR, 0, Math.PI * 2);
  ctx.fill();

  // Fluffy multi-puff 3D Cloud
  const cloudPuffs = [
    [-0.9, 1.9, 0, 0.55],
    [-0.35, 2.25, 0.1, 0.72],
    [0.3, 2.2, 0.05, 0.68],
    [0.9, 1.9, 0, 0.54],
    [0.0, 1.85, 0.2, 0.62],
  ];
  const cloudBaseColor = showRain ? "#94a3b8" : "#e2e8f0";
  const cloudAlpha = showCond || showRain ? 1 : 0.65;
  ctx.save();
  ctx.globalAlpha = cloudAlpha;
  for (const [cx, cy, cz, cr] of cloudPuffs) {
    const cp = proj(cx + 1.5, cy, cz);
    const pr = (h * 0.52) / Math.max(1, cp.dist) * cr * 2.2;
    const cg = ctx.createRadialGradient(cp.x - pr * 0.25, cp.y - pr * 0.3, pr * 0.1, cp.x, cp.y, pr);
    cg.addColorStop(0, "#ffffff");
    cg.addColorStop(0.7, cloudBaseColor);
    cg.addColorStop(1, "#64748b");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cp.x, cp.y, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Animated Evaporation wisps rising from sea
  if (showEvap) {
    for (let i = 0; i < 4; i++) {
      const phase = (t * 0.6 + i * 0.25) % 1;
      const wx = -2.6 + i * 0.7;
      const wy = -1.3 + phase * 2.8;
      const wp = proj(wx, wy, 0);
      ctx.save();
      ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.85;
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wp.x, wp.y + 18);
      ctx.quadraticCurveTo(wp.x - 8, wp.y + 8, wp.x + 4, wp.y - 6);
      ctx.quadraticCurveTo(wp.x + 10, wp.y - 16, wp.x, wp.y - 24);
      ctx.stroke();
      ctx.restore();
    }
    const lbl = proj(-1.7, 0.3, 0);
    drawPillLabel(ctx, "Evaporation ↑", lbl.x, lbl.y, "#7dd3fc", "#0284c7");
  }

  // Condensation flow arrow
  if (showCond) {
    const c1 = proj(-0.6, 1.9, 0);
    const c2 = proj(0.55, 2.0, 0);
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(c1.x, c1.y);
    ctx.lineTo(c2.x, c2.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const lbl = proj(1.5, 2.8, 0);
    drawPillLabel(ctx, "Condensation (Clouds)", lbl.x, lbl.y, "#fef08a", "#eab308");
  }

  // Animated Rain streaks falling onto mountains
  if (showRain) {
    ctx.strokeStyle = "#60a5fa";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    for (let i = 0; i < 10; i++) {
      const phase = (t * 1.4 + i * 0.17) % 1;
      const rx = 0.7 + (i % 5) * 0.42;
      const ry = 1.4 - phase * 2.4;
      const rp = proj(rx, ry, 0.2);
      ctx.save();
      ctx.globalAlpha = Math.sin(phase * Math.PI);
      ctx.beginPath();
      ctx.moveTo(rp.x, rp.y);
      ctx.lineTo(rp.x - 4, rp.y + 16);
      ctx.stroke();
      ctx.restore();
    }
    const lbl = proj(1.7, 0.4, 0.4);
    drawPillLabel(ctx, "Rain ↓", lbl.x, lbl.y, "#93c5fd", "#3b82f6");
  }

  const seaLbl = proj(-1.9, -1.65, 1.1);
  drawPillLabel(ctx, "Sea", seaLbl.x, seaLbl.y + 12, "#bae6fd", "#0284c7");
}

function drawPizzaDiorama(
  ctx: CanvasRenderingContext2D,
  proj: Projector,
  t: number,
  slices: number,
  lit: number[],
  label?: string
) {
  const litSet = new Set(lit);
  const r = 2.35;
  const boardR = 2.75;

  // Wooden board shadow & disc
  ctx.fillStyle = "#451a03";
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const pt = proj(Math.cos(a) * boardR, -0.25, Math.sin(a) * boardR);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.closePath();
  ctx.fill();

  const drawSector = (idx: number, yOff: number, pull: number) => {
    const start = (idx / slices) * Math.PI * 2;
    const end = ((idx + 1) / slices) * Math.PI * 2;
    const mid = (start + end) / 2;
    const dx = Math.cos(mid) * pull;
    const dz = Math.sin(mid) * pull;
    const isLit = litSet.has(idx);

    const center = proj(dx, yOff, dz);
    const segs = slices === 1 ? 36 : Math.max(8, Math.ceil(36 / slices));

    // Extruded crust outer skirt
    ctx.fillStyle = isLit ? "#d97706" : "#92400e";
    ctx.beginPath();
    for (let s = 0; s <= segs; s++) {
      const a = start + (s / segs) * (end - start);
      const pt = proj(dx + Math.cos(a) * r, yOff - 0.16, dz + Math.sin(a) * r);
      if (s === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    for (let s = segs; s >= 0; s--) {
      const a = start + (s / segs) * (end - start);
      const pt = proj(dx + Math.cos(a) * r, yOff, dz + Math.sin(a) * r);
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    ctx.fill();

    // Top cheese wedge
    ctx.fillStyle = isLit ? "#fbbf24" : "#fde68a";
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (slices > 1) ctx.moveTo(center.x, center.y);
    for (let s = 0; s <= segs; s++) {
      const a = start + (s / segs) * (end - start);
      const pt = proj(dx + Math.cos(a) * r, yOff, dz + Math.sin(a) * r);
      if (slices === 1 && s === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    if (slices > 1) ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crust rim highlight
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 7;
    ctx.beginPath();
    for (let s = 0; s <= segs; s++) {
      const a = start + (s / segs) * (end - start);
      const pt = proj(dx + Math.cos(a) * (r * 0.94), yOff, dz + Math.sin(a) * (r * 0.94));
      if (s === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();

    // Pepperoni toppings
    const pepOffsets = slices === 1 ? [0.45, 0.6, 0.35, 0.55] : [0.55];
    pepOffsets.forEach((frac, k) => {
      const pAng = slices === 1 ? k * 1.55 + 0.4 : mid;
      const pp = proj(dx + Math.cos(pAng) * r * frac, yOff + 0.02, dz + Math.sin(pAng) * r * frac);
      ctx.fillStyle = isLit ? "#b91c1c" : "#dc2626";
      ctx.beginPath();
      ctx.ellipse(pp.x, pp.y, 11, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  // Draw unlit slices first, then lifted lit slices on top
  for (let i = 0; i < slices; i++) {
    if (!litSet.has(i)) drawSector(i, 0, 0);
  }
  for (let i = 0; i < slices; i++) {
    if (litSet.has(i)) {
      const lift = 0.45 + Math.sin(t * 2.5 + i * 0.4) * 0.08;
      drawSector(i, lift, 0.25);
    }
  }

  if (label) {
    const lblP = proj(0, 1.9, 0);
    drawPillLabel(ctx, label, lblP.x, lblP.y, "#fef3c7", "#f59e0b");
  }
}

function drawBarDiorama(
  ctx: CanvasRenderingContext2D,
  proj: Projector,
  t: number,
  parts: number,
  lit: number[],
  label?: string
) {
  const litSet = new Set(lit);
  const cols = parts <= 8 ? parts : Math.ceil(parts / 2);
  const rows = parts <= 8 ? 1 : 2;
  const cw = Math.min(0.85, 5.2 / cols);
  const gap = 0.1;
  const totalW = cols * cw + (cols - 1) * gap;
  const totalD = rows * 1.0 + (rows - 1) * gap;

  const drawBlock = (idx: number) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = -totalW / 2 + cw / 2 + c * (cw + gap);
    const z = -totalD / 2 + 0.5 + r * (1.0 + gap);
    const isLit = litSet.has(idx);
    const y = isLit ? 0.45 + Math.sin(t * 2.5 + idx * 0.4) * 0.06 : 0;
    const hw = cw / 2;
    const hd = 0.44;
    const hh = 0.24;

    const tl = proj(x - hw, y + hh, z - hd);
    const tr = proj(x + hw, y + hh, z - hd);
    const br = proj(x + hw, y + hh, z + hd);
    const bl = proj(x - hw, y + hh, z + hd);
    const fbl = proj(x - hw, y - hh, z + hd);
    const fbr = proj(x + hw, y - hh, z + hd);

    // Front face
    ctx.fillStyle = isLit ? "#b45309" : "#3b2314";
    ctx.beginPath();
    ctx.moveTo(bl.x, bl.y);
    ctx.lineTo(br.x, br.y);
    ctx.lineTo(fbr.x, fbr.y);
    ctx.lineTo(fbl.x, fbl.y);
    ctx.closePath();
    ctx.fill();

    // Top face
    ctx.fillStyle = isLit ? "#fbbf24" : "#6b3e26";
    ctx.strokeStyle = isLit ? "#fef3c7" : "#4a2a18";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y);
    ctx.lineTo(tr.x, tr.y);
    ctx.lineTo(br.x, br.y);
    ctx.lineTo(bl.x, bl.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  for (let i = 0; i < parts; i++) if (!litSet.has(i)) drawBlock(i);
  for (let i = 0; i < parts; i++) if (litSet.has(i)) drawBlock(i);

  if (label) {
    const lblP = proj(0, 1.6, 0);
    drawPillLabel(ctx, label, lblP.x, lblP.y, "#fef3c7", "#f59e0b");
  }
}

function drawLeafDiorama(
  ctx: CanvasRenderingContext2D,
  proj: Projector,
  t: number,
  show: Array<"sun" | "water" | "co2" | "o2" | "glucose">
) {
  const active = new Set(show);

  // Sun in corner
  if (active.has("sun")) {
    const sp = proj(-2.7, 2.0, -0.4);
    const grad = ctx.createRadialGradient(sp.x, sp.y, 10, sp.x, sp.y, 58);
    grad.addColorStop(0, "#fef08a");
    grad.addColorStop(0.5, "rgba(251, 191, 36, 0.5)");
    grad.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, 58, 0, Math.PI * 2);
    ctx.fill();
    drawPillLabel(ctx, "Sunlight", sp.x, sp.y - 36, "#fef08a", "#eab308");
  }

  // Realistic 3D curved leaf projected
  const tip = proj(2.2, 0.1, 0);
  const base = proj(-1.8, -0.2, 0);
  const topCtrl = proj(0.2, 1.25, -0.8);
  const botCtrl = proj(0.2, -0.7, 1.1);
  const stemEnd = proj(-2.8, -0.8, 0.2);

  // Stem
  ctx.strokeStyle = "#15803d";
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(stemEnd.x, stemEnd.y);
  ctx.lineTo(base.x, base.y);
  ctx.stroke();

  // Leaf blade
  const leafGrad = ctx.createLinearGradient(base.x, base.y, tip.x, tip.y);
  leafGrad.addColorStop(0, "#16a34a");
  leafGrad.addColorStop(1, "#4ade80");
  ctx.fillStyle = leafGrad;
  ctx.strokeStyle = "#14532d";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(base.x, base.y);
  ctx.quadraticCurveTo(topCtrl.x, topCtrl.y, tip.x, tip.y);
  ctx.quadraticCurveTo(botCtrl.x, botCtrl.y, base.x, base.y);
  ctx.fill();
  ctx.stroke();

  // Midrib vein
  ctx.strokeStyle = "#bbf7d0";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(base.x, base.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();

  if (active.has("water")) {
    const wp = proj(-2.2, -0.6 + ((t * 0.5) % 1) * 0.5, 0.3);
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(wp.x, wp.y, 10, 0, Math.PI * 2);
    ctx.fill();
    drawPillLabel(ctx, "Water", wp.x, wp.y + 24, "#bae6fd", "#0284c7");
  }
  if (active.has("co2")) {
    const cp = proj(-1.5, 1.1, 0.6);
    drawPillLabel(ctx, "CO₂ →", cp.x, cp.y, "#e2e8f0", "#64748b");
  }
  if (active.has("o2")) {
    const op = proj(1.9, 1.2, 0.3);
    drawPillLabel(ctx, "→ O₂", op.x, op.y, "#6ee7b7", "#10b981");
  }
  if (active.has("glucose")) {
    const gp = proj(0.1, 0.2, 0.2);
    drawPillLabel(ctx, "Food (Glucose)", gp.x, gp.y, "#fef08a", "#f59e0b");
  }
}

function drawLightRayDiorama(
  ctx: CanvasRenderingContext2D,
  proj: Projector,
  scene: "straight" | "shadow" | "mirror"
) {
  const t1 = proj(-3.1, 0, 0);
  const t2 = proj(-2.1, 0, 0);
  ctx.strokeStyle = "#64748b";
  ctx.lineWidth = 22;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(t1.x, t1.y);
  ctx.lineTo(t2.x, t2.y);
  ctx.stroke();

  if (scene === "straight") {
    const end = proj(3.0, 0, 0);
    ctx.strokeStyle = "rgba(253, 224, 71, 0.45)";
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(t2.x, t2.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(t2.x, t2.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    drawPillLabel(ctx, "Straight Light Ray →", (t2.x + end.x) / 2, t2.y - 34, "#fef08a", "#eab308");
  } else if (scene === "shadow") {
    const wt = proj(2.7, 1.6, 0);
    const wb = proj(2.7, -1.6, 0);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(wt.x, wt.y);
    ctx.lineTo(wb.x, wb.y);
    ctx.stroke();

    const hand = proj(0, 0, 0);
    ctx.fillStyle = "rgba(253, 224, 71, 0.25)";
    ctx.beginPath();
    ctx.moveTo(t2.x, t2.y);
    ctx.lineTo(wt.x, wt.y);
    ctx.lineTo(wb.x, wb.y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#020617";
    ctx.beginPath();
    ctx.moveTo(hand.x, hand.y - 30);
    ctx.lineTo(wt.x, (wt.y + wb.y) / 2 - 55);
    ctx.lineTo(wb.x, (wt.y + wb.y) / 2 + 55);
    ctx.lineTo(hand.x, hand.y + 30);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#fb923c";
    ctx.beginPath();
    ctx.roundRect(hand.x - 14, hand.y - 32, 28, 64, 12);
    ctx.fill();
    drawPillLabel(ctx, "Hand", hand.x, hand.y - 48, "#fed7aa", "#ea580c");
    drawPillLabel(ctx, "Shadow", wt.x - 10, (wt.y + wb.y) / 2, "#cbd5e1", "#475569");
  } else {
    const m1 = proj(-1.8, -1.1, 0);
    const m2 = proj(1.8, -1.1, 0);
    const hit = proj(0, -1.1, 0);
    const src = proj(-2.2, 1.4, 0);
    const dst = proj(2.2, 1.4, 0);

    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(m1.x, m1.y);
    ctx.lineTo(m2.x, m2.y);
    ctx.stroke();

    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(src.x, src.y);
    ctx.lineTo(hit.x, hit.y);
    ctx.stroke();

    ctx.strokeStyle = "#f59e0b";
    ctx.beginPath();
    ctx.moveTo(hit.x, hit.y);
    ctx.lineTo(dst.x, dst.y);
    ctx.stroke();

    drawPillLabel(ctx, "Mirror (Reflection)", hit.x, hit.y + 28, "#bae6fd", "#0284c7");
  }
}

// ---------------------------------------------------------------------------
// Software 3D Canvas Renderer powered by Three.js PerspectiveCamera + Vector3.project
// ---------------------------------------------------------------------------

function runSoftware3D(
  container: HTMLElement,
  spec: VisualSpec | null,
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

  const clampedSpec = spec ? clampVisualSpec(spec) : null;

  const drawFrame = () => {
    rafId = requestAnimationFrame(drawFrame);
    const t = reducedMotion ? 0 : (performance.now() - startMs) / 1000;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;

    camera.position.set(0, camY, camZ);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    const autoSpin =
      !dragging && blueprint.entities.every((e) => !e.orbitSpeed)
        ? Math.sin(t * 0.35) * 0.1
        : 0;
    rotEuler.set(rotX, rotY + autoSpin, 0);
    rotMat.makeRotationFromEuler(rotEuler);

    const projectPoint = (x: number, y: number, z: number) => {
      const vec = new THREE.Vector3(x, y, z).applyMatrix4(rotMat);
      const dist = vec.distanceTo(camera.position);
      vec.project(camera);
      return {
        x: (vec.x * 0.5 + 0.5) * w,
        y: (-vec.y * 0.5 + 0.5) * h,
        dist,
      };
    };

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Specialized rich 3D dioramas for lesson visuals
    if (clampedSpec?.type === "watercycle") {
      drawWaterCycleDiorama(ctx, projectPoint, w, h, t, clampedSpec.stage);
      ctx.restore();
      return;
    }
    if (clampedSpec?.type === "pizza") {
      drawPizzaDiorama(ctx, projectPoint, t, clampedSpec.slices, clampedSpec.lit, clampedSpec.label);
      ctx.restore();
      return;
    }
    if (clampedSpec?.type === "bar") {
      drawBarDiorama(ctx, projectPoint, t, clampedSpec.parts, clampedSpec.lit, clampedSpec.label);
      ctx.restore();
      return;
    }
    if (clampedSpec?.type === "leaf") {
      drawLeafDiorama(ctx, projectPoint, t, clampedSpec.show);
      ctx.restore();
      return;
    }
    if (clampedSpec?.type === "lightray") {
      drawLightRayDiorama(ctx, projectPoint, clampedSpec.scene);
      ctx.restore();
      return;
    }

    // Starfield for space / scene3d / idle globe
    ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
    for (const st of stars) {
      ctx.beginPath();
      ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const ring of blueprint.orbitRings) {
      ctx.strokeStyle = ring.dimmed ? "rgba(51,65,85,0.3)" : "rgba(148,163,184,0.38)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const pt = projectPoint(Math.cos(a) * ring.r, 0, Math.sin(a) * ring.r);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }

    for (const arr of blueprint.arrows) {
      const p1 = projectPoint(arr.from.x, arr.from.y, arr.from.z);
      const p2 = projectPoint(arr.to.x, arr.to.y, arr.to.z);
      ctx.strokeStyle = arr.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      if (arr.label) {
        drawPillLabel(ctx, arr.label, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2 - 14, arr.color);
      }
    }

    const projected = blueprint.entities.map((ent) => {
      const wp = ent.pos.clone();
      if (ent.orbitRadius && ent.orbitSpeed) {
        const ang = (ent.orbitAngle ?? 0) + t * ent.orbitSpeed;
        wp.set(Math.cos(ang) * ent.orbitRadius, wp.y, Math.sin(ang) * ent.orbitRadius);
      }
      if (ent.bob) wp.y += Math.sin(t * 2.4 + (ent.bobPhase ?? 0)) * 0.12;
      const p = projectPoint(wp.x, wp.y, wp.z);
      const pxPerUnit = (h * 0.85) / Math.max(1, p.dist);
      return { ent, p, pxR: ent.radius * pxPerUnit, pxPerUnit };
    });

    projected.sort((a, b) => b.p.dist - a.p.dist);

    for (const { ent, p, pxR, pxPerUnit } of projected) {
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

      const r = Math.max(6, pxR);
      if (ent.kind === "box") {
        const bw = Math.max(18, ent.scale[0] * pxPerUnit);
        const bh = Math.max(18, ent.scale[1] * pxPerUnit);
        const bg = ctx.createLinearGradient(p.x - bw / 2, p.y - bh / 2, p.x + bw / 2, p.y + bh / 2);
        bg.addColorStop(0, ent.color);
        bg.addColorStop(1, "#0f172a");
        ctx.fillStyle = bg;
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(p.x - bw / 2, p.y - bh / 2, bw, bh, 8);
        ctx.fill();
        ctx.stroke();
      } else if (ent.kind === "cylinder") {
        const cw = Math.max(14, ent.radius * 2 * ent.scale[0] * pxPerUnit);
        const ch = Math.max(22, ent.scale[1] * pxPerUnit * 1.4);
        const cg = ctx.createLinearGradient(p.x - cw / 2, p.y, p.x + cw / 2, p.y);
        cg.addColorStop(0, "#1e293b");
        cg.addColorStop(0.35, ent.color);
        cg.addColorStop(1, "#0f172a");
        ctx.fillStyle = cg;
        ctx.strokeStyle = "rgba(255,255,255,0.28)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(p.x - cw / 2, p.y - ch / 2, cw, ch, 6);
        ctx.fill();
        ctx.stroke();
      } else if (ent.kind === "cone") {
        const cr = Math.max(16, pxR * ent.scale[0]);
        const ch = Math.max(24, pxR * ent.scale[1] * 1.6);
        ctx.fillStyle = ent.color;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - ch / 2);
        ctx.lineTo(p.x - cr, p.y + ch / 2);
        ctx.lineTo(p.x + cr, p.y + ch / 2);
        ctx.closePath();
        ctx.fill();
      } else {
        const grad = ctx.createRadialGradient(p.x - r * 0.32, p.y - r * 0.32, r * 0.1, p.x, p.y, r);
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
        } else if (ent.texture === "banded") {
          ctx.strokeStyle = "rgba(255, 237, 213, 0.45)";
          ctx.lineWidth = Math.max(1.5, r * 0.12);
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, r * 0.9, r * 0.22, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (ent.ringColor) {
        ctx.strokeStyle = ent.ringColor;
        ctx.lineWidth = Math.max(2.5, r * 0.22);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r * 1.85, r * 0.48, -0.25, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (ent.label) {
        ctx.globalAlpha = 1;
        drawPillLabel(ctx, ent.label, p.x, p.y - Math.max(12, pxR) - 16);
      }

      ctx.restore();
    }

    if (blueprint.title) {
      drawPillLabel(ctx, blueprint.title, w / 2, 24);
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
// Main Component (WebGL first, seamless Three.js Software-3D Diorama fallback)
// ---------------------------------------------------------------------------

export function ThreeScene({ spec, onFallback }: ThreeSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const blueprint = specToBlueprint(spec);

    // If WebGL is disabled in Chrome, or for rich landscape dioramas, render via
    // Three.js PerspectiveCamera + Software 3D Canvas cleanly without errors.
    if (!hasWebGL() || blueprint.entities.length === 0) {
      return runSoftware3D(container, spec, blueprint);
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      onFallback?.();
      return runSoftware3D(container, spec, blueprint);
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

    const root = new THREE.Group();
    scene.add(root);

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

    if (blueprint.title) {
      const titleSp = makeTextSprite(blueprint.title);
      titleSp.position.set(0, 2.4, 0);
      root.add(titleSp);
    }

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
