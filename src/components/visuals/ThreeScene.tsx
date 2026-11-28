"use client";
// components/visuals/ThreeScene.tsx — interactive Three.js 3D renderer for all VisualSpecs + idle globe

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import type { VisualSpec } from "@/lib/types";
import { clampVisualSpec } from "@/lib/lessons/schema";

export interface ThreeSceneProps {
  spec: VisualSpec | null; // null = idle 3D Earth & starfield
  onFallback?: () => void;
}

function makeTextSprite(text: string, color = "#fef3c7"): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
    ctx.beginPath();
    ctx.roundRect(16, 16, 224, 64, 18);
    ctx.fill();
    ctx.strokeStyle = "rgba(245, 158, 11, 0.7)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = "bold 36px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 50);
  }
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.2, 0.85, 1);
  return sprite;
}

function buildPizzaScene(
  root: THREE.Group,
  spec: Extract<VisualSpec, { type: "pizza" }>,
  animatedParts: Array<{ obj: THREE.Object3D; baseY: number; phase: number }>
) {
  const radius = 2.6;
  const height = 0.24;
  const stepAngle = (Math.PI * 2) / spec.slices;
  const litSet = new Set(spec.lit);

  // Crust plate base
  const plateGeo = new THREE.CylinderGeometry(radius + 0.22, radius + 0.25, 0.1, 48);
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
  const plate = new THREE.Mesh(plateGeo, plateMat);
  plate.position.y = -0.18;
  root.add(plate);

  if (spec.slices === 1) {
    const geo = new THREE.CylinderGeometry(radius, radius, height, 48);
    const mat = new THREE.MeshStandardMaterial({
      color: litSet.has(0) ? 0xf59e0b : 0xfcd34d,
      roughness: 0.55,
    });
    const whole = new THREE.Mesh(geo, mat);
    root.add(whole);

    const crustGeo = new THREE.TorusGeometry(radius, 0.16, 16, 48);
    const crustMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 });
    const crust = new THREE.Mesh(crustGeo, crustMat);
    crust.rotation.x = Math.PI / 2;
    root.add(crust);
  } else {
    for (let i = 0; i < spec.slices; i++) {
      const start = i * stepAngle;
      const len = stepAngle - 0.04;
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.absarc(0, 0, radius, start, start + len, false);
      shape.lineTo(0, 0);

      const extrude = new THREE.ExtrudeGeometry(shape, {
        depth: height,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.03,
        bevelSegments: 2,
      });
      extrude.rotateX(-Math.PI / 2);

      const isLit = litSet.has(i);
      const mat = new THREE.MeshStandardMaterial({
        color: isLit ? 0xf59e0b : 0xfde68a,
        emissive: isLit ? 0x78350f : 0x000000,
        roughness: 0.45,
      });
      const slice = new THREE.Mesh(extrude, mat);

      if (isLit) {
        const mid = start + len / 2;
        slice.position.set(Math.cos(mid) * 0.25, 0.35, -Math.sin(mid) * 0.25);
        animatedParts.push({ obj: slice, baseY: 0.35, phase: i * 0.6 });
      }
      root.add(slice);
    }
  }

  if (spec.label) {
    const labelSprite = makeTextSprite(spec.label);
    labelSprite.position.set(0, 2.1, 0);
    root.add(labelSprite);
  }
}

function buildBarScene(
  root: THREE.Group,
  spec: Extract<VisualSpec, { type: "bar" }>,
  animatedParts: Array<{ obj: THREE.Object3D; baseY: number; phase: number }>
) {
  const litSet = new Set(spec.lit);
  const cols = spec.parts <= 8 ? spec.parts : Math.ceil(spec.parts / 2);
  const rows = spec.parts <= 8 ? 1 : 2;
  const cellW = Math.min(0.85, 5.4 / cols);
  const gap = 0.08;
  const totalW = cols * cellW + (cols - 1) * gap;
  const totalD = rows * 0.9 + (rows - 1) * gap;

  const tray = new THREE.Mesh(
    new THREE.BoxGeometry(totalW + 0.4, 0.16, totalD + 0.4),
    new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.8 })
  );
  tray.position.y = -0.25;
  root.add(tray);

  for (let idx = 0; idx < spec.parts; idx++) {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = -totalW / 2 + cellW / 2 + c * (cellW + gap);
    const z = -totalD / 2 + 0.45 + r * (0.9 + gap);
    const isLit = litSet.has(idx);

    const block = new THREE.Mesh(
      new THREE.BoxGeometry(cellW, 0.35, 0.82),
      new THREE.MeshStandardMaterial({
        color: isLit ? 0xf59e0b : 0x6b3e26,
        emissive: isLit ? 0x78350f : 0x000000,
        roughness: 0.45,
      })
    );
    const baseY = isLit ? 0.35 : 0;
    block.position.set(x, baseY, z);
    if (isLit) {
      animatedParts.push({ obj: block, baseY, phase: idx * 0.5 });
    }
    root.add(block);
  }

  if (spec.label) {
    const labelSprite = makeTextSprite(spec.label);
    labelSprite.position.set(0, 1.85, 0);
    root.add(labelSprite);
  }
}

function buildNumberLineScene(
  root: THREE.Group,
  spec: Extract<VisualSpec, { type: "numberline" }>,
  animatedParts: Array<{ obj: THREE.Object3D; baseY: number; phase: number }>
) {
  const width = 6.2;
  const x0 = -width / 2;
  const step = width / spec.divisions;

  const bar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, width, 16),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8 })
  );
  bar.rotation.z = Math.PI / 2;
  root.add(bar);

  for (let i = 0; i <= spec.divisions; i++) {
    const tx = x0 + i * step;
    const isEnd = i === 0 || i === spec.divisions;
    const tick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, isEnd ? 0.65 : 0.38, 12),
      new THREE.MeshStandardMaterial({
        color: spec.hopTo !== undefined && i <= spec.hopTo ? 0xfbbf24 : 0x64748b,
      })
    );
    tick.position.set(tx, 0, 0);
    root.add(tick);
  }

  const zeroLbl = makeTextSprite("0", "#e2e8f0");
  zeroLbl.scale.set(1.2, 0.5, 1);
  zeroLbl.position.set(x0, -0.75, 0);
  root.add(zeroLbl);

  const oneLbl = makeTextSprite("1", "#e2e8f0");
  oneLbl.scale.set(1.2, 0.5, 1);
  oneLbl.position.set(-x0, -0.75, 0);
  root.add(oneLbl);

  if (spec.hopTo !== undefined) {
    const targetX = x0 + spec.hopTo * step;
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 24, 24),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0x92400e,
        roughness: 0.3,
      })
    );
    marker.position.set(targetX, 0.45, 0);
    animatedParts.push({ obj: marker, baseY: 0.45, phase: 0 });
    root.add(marker);

    for (let i = 0; i < spec.hopTo; i++) {
      const mx = x0 + (i + 0.5) * step;
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(step / 2, 0.035, 10, 24, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8 })
      );
      arc.position.set(mx, 0.1, 0);
      root.add(arc);
    }

    if (spec.label) {
      const lbl = makeTextSprite(spec.label);
      lbl.position.set(targetX, 1.45, 0);
      root.add(lbl);
    }
  }
}

function buildOrbitScene(
  root: THREE.Group,
  spec: Extract<VisualSpec, { type: "orbit" }>,
  orbiters: Array<{ pivot: THREE.Group; speed: number }>
) {
  const planets = [
    { name: "Mercury", r: 1.15, size: 0.14, color: 0xcbd5e1, speed: 1.5, angle: 0.5 },
    { name: "Venus", r: 1.55, size: 0.2, color: 0xfde68a, speed: 1.1, angle: 1.8 },
    { name: "Earth", r: 2.05, size: 0.24, color: 0x38bdf8, speed: 0.85, angle: 3.1 },
    { name: "Mars", r: 2.55, size: 0.18, color: 0xef4444, speed: 0.65, angle: 4.5 },
    { name: "Jupiter", r: 3.25, size: 0.44, color: 0xfb923c, speed: 0.42, angle: 0.9 },
    { name: "Saturn", r: 4.05, size: 0.36, color: 0xfcd34d, speed: 0.3, angle: 2.6, ring: true },
    { name: "Uranus", r: 4.75, size: 0.26, color: 0x67e8f9, speed: 0.22, angle: 4.0 },
    { name: "Neptune", r: 5.35, size: 0.25, color: 0x3b82f6, speed: 0.16, angle: 5.4 },
  ];

  // Glowing Sun
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  );
  root.add(sun);

  const corona = new THREE.Mesh(
    new THREE.SphereGeometry(0.84, 32, 32),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.25,
    })
  );
  root.add(corona);

  const sunLight = new THREE.PointLight(0xfffbeb, 3.5, 22);
  root.add(sunLight);

  if (spec.labels) {
    const sunLbl = makeTextSprite("Sun", "#fde68a");
    sunLbl.scale.set(1.3, 0.5, 1);
    sunLbl.position.set(0, 1.05, 0);
    root.add(sunLbl);
  }

  for (const p of planets) {
    const isDimmed =
      (spec.focus === "sun" && p.name !== "Mercury") ||
      (spec.focus === "earth" && p.name !== "Earth");

    const ringMesh = new THREE.Mesh(
      new THREE.TorusGeometry(p.r, 0.015, 8, 72),
      new THREE.MeshBasicMaterial({
        color: isDimmed ? 0x1e293b : 0x475569,
        transparent: true,
        opacity: isDimmed ? 0.35 : 0.75,
      })
    );
    ringMesh.rotation.x = Math.PI / 2;
    root.add(ringMesh);

    const pivot = new THREE.Group();
    pivot.rotation.y = p.angle;

    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(p.size, 24, 24),
      new THREE.MeshStandardMaterial({
        color: p.color,
        roughness: 0.5,
        transparent: isDimmed,
        opacity: isDimmed ? 0.35 : 1,
      })
    );
    planet.position.set(p.r, 0, 0);
    pivot.add(planet);

    if (p.ring) {
      const satRing = new THREE.Mesh(
        new THREE.RingGeometry(p.size * 1.35, p.size * 2.15, 36),
        new THREE.MeshStandardMaterial({
          color: 0xfde68a,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: isDimmed ? 0.3 : 0.85,
        })
      );
      satRing.position.set(p.r, 0, 0);
      satRing.rotation.x = Math.PI / 2.4;
      pivot.add(satRing);
    }

    if (spec.labels && (!isDimmed || spec.focus === "all")) {
      const lbl = makeTextSprite(p.name, "#f8fafc");
      lbl.scale.set(1.45, 0.55, 1);
      lbl.position.set(p.r, p.size + 0.45, 0);
      pivot.add(lbl);
    }

    root.add(pivot);
    orbiters.push({ pivot, speed: p.speed });
  }
}

function buildLightRayScene(
  root: THREE.Group,
  spec: Extract<VisualSpec, { type: "lightray" }>
) {
  // Torch body
  const torch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.24, 1.1, 24),
    new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.5, roughness: 0.4 })
  );
  torch.rotation.z = Math.PI / 2;
  torch.position.set(-2.8, 0, 0);
  root.add(torch);

  const lens = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  lens.position.set(-2.22, 0, 0);
  root.add(lens);

  if (spec.scene === "straight") {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.32, 5.0, 24),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.65 })
    );
    beam.rotation.z = -Math.PI / 2;
    beam.position.set(0.3, 0, 0);
    root.add(beam);
  } else if (spec.scene === "shadow") {
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 3.2, 3.2),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8 })
    );
    wall.position.set(2.8, 0, 0);
    wall.receiveShadow = true;
    root.add(wall);

    const blocker = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 1.2, 1.0),
      new THREE.MeshStandardMaterial({ color: 0xfb923c })
    );
    blocker.position.set(0.1, 0, 0);
    blocker.castShadow = true;
    root.add(blocker);

    const shadowPatch = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 1.9, 1.5),
      new THREE.MeshBasicMaterial({ color: 0x020617 })
    );
    shadowPatch.position.set(2.65, 0, 0);
    root.add(shadowPatch);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.45, 2.3, 24),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.55 })
    );
    beam.rotation.z = -Math.PI / 2;
    beam.position.set(-1.05, 0, 0);
    root.add(beam);
  } else {
    // Mirror
    const mirror = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.14, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.85, roughness: 0.1 })
    );
    mirror.position.set(0, -1.1, 0);
    root.add(mirror);

    const inRay = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 2.8, 16),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    inRay.position.set(-0.98, -0.1, 0);
    inRay.rotation.z = Math.PI / 4;
    root.add(inRay);

    const outRay = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 2.8, 16),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    outRay.position.set(0.98, -0.1, 0);
    outRay.rotation.z = -Math.PI / 4;
    root.add(outRay);
  }
}

function buildLeafScene(
  root: THREE.Group,
  spec: Extract<VisualSpec, { type: "leaf" }>,
  animatedParts: Array<{ obj: THREE.Object3D; baseY: number; phase: number }>
) {
  const active = new Set(spec.show);

  // Leaf blade
  const leaf = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 32, 24),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45 })
  );
  leaf.scale.set(1.3, 0.18, 0.85);
  root.add(leaf);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, 1.2, 12),
    new THREE.MeshStandardMaterial({ color: 0x15803d })
  );
  stem.rotation.z = Math.PI / 2;
  stem.position.set(-2.3, 0, 0);
  root.add(stem);

  if (active.has("sun")) {
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    sun.position.set(-2.2, 2.1, -0.5);
    root.add(sun);
  }
  if (active.has("water")) {
    const drop = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 20, 20),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8 })
    );
    drop.position.set(-2.2, -0.6, 0.6);
    animatedParts.push({ obj: drop, baseY: -0.6, phase: 0 });
    root.add(drop);
  }
  if (active.has("co2")) {
    const co2 = makeTextSprite("CO₂ →", "#e2e8f0");
    co2.position.set(-1.6, 0.9, 0.9);
    root.add(co2);
  }
  if (active.has("o2")) {
    const o2 = makeTextSprite("→ O₂", "#6ee7b7");
    o2.position.set(1.7, 0.9, 0.9);
    root.add(o2);
  }
  if (active.has("glucose")) {
    const food = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xca8a04 })
    );
    food.position.set(0, 0.5, 0);
    animatedParts.push({ obj: food, baseY: 0.5, phase: 1.2 });
    root.add(food);
  }
}

function buildWaterCycleScene(
  root: THREE.Group,
  spec: Extract<VisualSpec, { type: "watercycle" }>,
  animatedParts: Array<{ obj: THREE.Object3D; baseY: number; phase: number }>
) {
  // Sea
  const sea = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.45, 2.6),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25 })
  );
  sea.position.set(-1.4, -1.2, 0);
  root.add(sea);

  // Mountain
  const hill = new THREE.Mesh(
    new THREE.ConeGeometry(1.5, 2.2, 6),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 })
  );
  hill.position.set(1.6, -0.35, 0);
  root.add(hill);

  // Sun
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  );
  sun.position.set(-2.4, 1.8, -0.5);
  root.add(sun);

  // Cloud
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });
  const cloudGroup = new THREE.Group();
  cloudGroup.position.set(1.3, 1.8, 0);
  for (const [cx, cy, r] of [
    [-0.45, 0, 0.42],
    [0, 0.2, 0.54],
    [0.5, 0, 0.42],
  ] as const) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 18), cloudMat);
    puff.position.set(cx, cy, 0);
    cloudGroup.add(puff);
  }
  root.add(cloudGroup);

  if (spec.stage === "evaporation" || spec.stage === "all") {
    for (let i = 0; i < 4; i++) {
      const vap = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
      );
      vap.position.set(-1.9 + i * 0.45, 0.1, 0.2);
      animatedParts.push({ obj: vap, baseY: 0.2, phase: i * 0.8 });
      root.add(vap);
    }
  }

  if (spec.stage === "rain" || spec.stage === "all") {
    for (let i = 0; i < 5; i++) {
      const drop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 0.28, 8),
        new THREE.MeshBasicMaterial({ color: 0x60a5fa })
      );
      drop.position.set(0.8 + i * 0.28, 0.9, 0.2);
      animatedParts.push({ obj: drop, baseY: 0.9, phase: i * 0.7 });
      root.add(drop);
    }
  }
}

function buildRotiScene(
  root: THREE.Group,
  spec: Extract<VisualSpec, { type: "roti" }>,
  animatedParts: Array<{ obj: THREE.Object3D; baseY: number; phase: number }>
) {
  const roti = new THREE.Mesh(
    new THREE.CylinderGeometry(1.7, 1.7, 0.14, 36),
    new THREE.MeshStandardMaterial({ color: 0xf5d08a, roughness: 0.75 })
  );
  roti.position.set(-1.1, 0, 0);
  root.add(roti);

  for (let i = 0; i < spec.people; i++) {
    const py = ((i - (spec.people - 1) / 2) * 0.9);
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 20, 20),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8 })
    );
    head.position.set(1.8, py, 0);
    animatedParts.push({ obj: head, baseY: py, phase: i * 0.5 });
    root.add(head);
  }
}

function buildIdleGlobe(
  root: THREE.Group,
  orbiters: Array<{ pivot: THREE.Group; speed: number }>
) {
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 36, 36),
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.5,
      metalness: 0.1,
    })
  );
  root.add(earth);

  // Decorative green land rings/blobs
  const landMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 });
  const land1 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 16), landMat);
  land1.position.set(0.95, 0.45, 0.7);
  earth.add(land1);

  const land2 = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 16), landMat);
  land2.position.set(-0.85, -0.35, 0.85);
  earth.add(land2);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.35, 0.025, 10, 64),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.55 })
  );
  ring.rotation.x = Math.PI / 2.6;
  root.add(ring);

  const pivot = new THREE.Group();
  pivot.rotation.z = 0.25;
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 20, 20),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0x78350f })
  );
  moon.position.set(2.35, 0, 0);
  pivot.add(moon);
  root.add(pivot);

  orbiters.push({ pivot, speed: 0.7 });
  orbiters.push({ pivot: earth as unknown as THREE.Group, speed: 0.25 });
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

export function ThreeScene({ spec, onFallback }: ThreeSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Probe WebGL silently first so THREE.WebGLRenderer never logs console.error
    // when Chrome has WebGL disabled (which triggers the Next.js error overlay).
    if (!hasWebGL()) {
      onFallback?.();
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      onFallback?.();
      return;
    }

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(200, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 3.6, 8.2);
    camera.lookAt(0, 0, 0);

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(5, 8, 6);
    scene.add(dirLight);

    // Subtle background stars
    const starPositions = new Float32Array(180 * 3);
    for (let i = 0; i < 180; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 30;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 20;
      starPositions[i * 3 + 2] = -6 - Math.random() * 12;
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

    const orbiters: Array<{ pivot: THREE.Group; speed: number }> = [];
    const animatedParts: Array<{ obj: THREE.Object3D; baseY: number; phase: number }> = [];

    if (!spec) {
      buildIdleGlobe(root, orbiters);
    } else {
      const clamped = clampVisualSpec(spec);
      switch (clamped.type) {
        case "pizza":
          buildPizzaScene(root, clamped, animatedParts);
          break;
        case "bar":
          buildBarScene(root, clamped, animatedParts);
          break;
        case "numberline":
          buildNumberLineScene(root, clamped, animatedParts);
          break;
        case "orbit":
          buildOrbitScene(root, clamped, orbiters);
          camera.position.set(0, 5.2, 9.5);
          camera.lookAt(0, 0, 0);
          break;
        case "lightray":
          buildLightRayScene(root, clamped);
          break;
        case "leaf":
          buildLeafScene(root, clamped, animatedParts);
          break;
        case "watercycle":
          buildWaterCycleScene(root, clamped, animatedParts);
          break;
        case "roti":
          buildRotiScene(root, clamped, animatedParts);
          break;
      }
    }

    // Pointer drag orbit + wheel zoom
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
      rotX = Math.max(-0.8, Math.min(0.8, rotX + (e.clientY - lastY) * 0.006));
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
        for (const o of orbiters) {
          o.pivot.rotation.y += o.speed * dt;
        }
        for (const p of animatedParts) {
          p.obj.position.y = p.baseY + Math.sin(elapsed * 2.4 + p.phase) * 0.1;
        }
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
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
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

