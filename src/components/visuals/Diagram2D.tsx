"use client";
// components/visuals/Diagram2D.tsx
// Generic, high-craft declarative 2D vector diagram renderer (960x540 viewBox).
// Supports BOTH sanitized vector SVG artwork (`spec.svg`) and structured primitives (`spec.elements`),
// with ambient themed backdrops, gradients, Bezier curves, animated flow arrows, and interactive callouts.

import React, { useId } from "react";
import type {
  DiagramAnim,
  Diagram2DElement,
  Diagram2DSpec,
  DiagramTheme,
  Scene3DSpec,
} from "@/lib/types";
import { clampVisualSpec } from "@/lib/lessons/schema";

export interface Diagram2DProps {
  spec: Diagram2DSpec;
  onSelectLabel?: (label: string) => void;
}

// ---------------------------------------------------------------------------
// Strict, XSS-free pure TypeScript SVG markup -> React elements renderer
// ---------------------------------------------------------------------------

const ALLOWED_SVG_TAGS = new Set([
  "g",
  "defs",
  "lineargradient",
  "radialgradient",
  "stop",
  "filter",
  "fegaussianblur",
  "fedropshadow",
  "femerge",
  "femergenode",
  "marker",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "path",
  "text",
  "tspan",
]);

const SVG_ATTR_MAP: Record<string, string> = {
  id: "id",
  class: "className",
  x: "x",
  y: "y",
  dx: "dx",
  dy: "dy",
  x1: "x1",
  y1: "y1",
  x2: "x2",
  y2: "y2",
  cx: "cx",
  cy: "cy",
  r: "r",
  rx: "rx",
  ry: "ry",
  fx: "fx",
  fy: "fy",
  width: "width",
  height: "height",
  d: "d",
  points: "points",
  fill: "fill",
  stroke: "stroke",
  "stroke-width": "strokeWidth",
  "stroke-dasharray": "strokeDasharray",
  "stroke-linecap": "strokeLinecap",
  "stroke-linejoin": "strokeLinejoin",
  opacity: "opacity",
  "fill-opacity": "fillOpacity",
  "stroke-opacity": "strokeOpacity",
  transform: "transform",
  offset: "offset",
  "stop-color": "stopColor",
  "stop-opacity": "stopOpacity",
  "font-size": "fontSize",
  "font-weight": "fontWeight",
  "font-family": "fontFamily",
  "letter-spacing": "letterSpacing",
  "text-anchor": "textAnchor",
  "dominant-baseline": "dominantBaseline",
  "marker-end": "markerEnd",
  "marker-start": "markerStart",
  markerwidth: "markerWidth",
  markerheight: "markerHeight",
  refx: "refX",
  refy: "refY",
  orient: "orient",
  viewbox: "viewBox",
  gradientunits: "gradientUnits",
  patternunits: "patternUnits",
  stddeviation: "stdDeviation",
  result: "result",
  in: "in",
  filter: "filter",
};

interface SvgAstNode {
  tag: string;
  props: Record<string, string>;
  children: Array<SvgAstNode | string>;
}

function parseAttributes(rawAttrs: string): Record<string, string> {
  const props: Record<string, string> = {};
  const attrRe = /([a-zA-Z0-9:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m: RegExpExecArray | null;
  while ((m = attrRe.exec(rawAttrs)) !== null) {
    const rawKey = m[1]!.toLowerCase();
    const mapped = SVG_ATTR_MAP[rawKey];
    if (!mapped) continue;
    const val = (m[2] ?? m[3] ?? "").trim();
    if (/javascript:/i.test(val)) continue;
    props[mapped] = val;
  }
  return props;
}

function renderSvgMarkupToReact(markup: string, uid: string): React.ReactNode[] {
  const root: SvgAstNode = { tag: "g", props: {}, children: [] };
  const stack: SvgAstNode[] = [root];
  const tokenRe = /<\/?([a-zA-Z0-9]+)([^>]*)>|([^<]+)/g;
  let m: RegExpExecArray | null;

  while ((m = tokenRe.exec(markup)) !== null) {
    const full = m[0];
    if (m[3]) {
      const txt = m[3].replace(/\s+/g, " ");
      if (txt.trim()) stack[stack.length - 1]!.children.push(txt);
      continue;
    }

    const tagRaw = m[1]!;
    const tagLower = tagRaw.toLowerCase();
    const isClose = full.startsWith("</");
    const isSelfClose = full.endsWith("/>");

    if (!ALLOWED_SVG_TAGS.has(tagLower)) continue;

    if (isClose) {
      for (let i = stack.length - 1; i >= 1; i--) {
        if (stack[i]!.tag.toLowerCase() === tagLower) {
          stack.length = i;
          break;
        }
      }
      continue;
    }

    const reactTag =
      tagLower === "lineargradient"
        ? "linearGradient"
        : tagLower === "radialgradient"
          ? "radialGradient"
          : tagLower === "fegaussianblur"
            ? "feGaussianBlur"
            : tagLower === "fedropshadow"
              ? "feDropShadow"
              : tagLower === "femerge"
                ? "feMerge"
                : tagLower === "femergenode"
                  ? "feMergeNode"
                  : tagLower;

    const props = parseAttributes(m[2] ?? "");
    // Namespace any SVG IDs inside markup so multi-step renders never collide
    if (props.id) props.id = `${uid}-${props.id}`;
    if (props.fill?.startsWith("url(#")) {
      props.fill = props.fill.replace("url(#", `url(#${uid}-`);
    }
    if (props.stroke?.startsWith("url(#")) {
      props.stroke = props.stroke.replace("url(#", `url(#${uid}-`);
    }
    if (props.filter?.startsWith("url(#")) {
      props.filter = props.filter.replace("url(#", `url(#${uid}-`);
    }
    if (props.markerEnd?.startsWith("url(#")) {
      props.markerEnd = props.markerEnd.replace("url(#", `url(#${uid}-`);
    }
    if (props.markerStart?.startsWith("url(#")) {
      props.markerStart = props.markerStart.replace("url(#", `url(#${uid}-`);
    }

    const node: SvgAstNode = { tag: reactTag, props, children: [] };
    stack[stack.length - 1]!.children.push(node);
    if (!isSelfClose) stack.push(node);
  }

  let keyCounter = 0;
  const toReact = (node: SvgAstNode | string): React.ReactNode => {
    if (typeof node === "string") return node;
    const key = `${uid}-n-${keyCounter++}`;
    return React.createElement(
      node.tag,
      { ...node.props, key },
      node.children.length > 0 ? node.children.map(toReact) : undefined
    );
  };

  return root.children.map(toReact);
}

// ---------------------------------------------------------------------------
// Helpers for Structured Elements
// ---------------------------------------------------------------------------

function animClass(anim?: DiagramAnim): string | undefined {
  switch (anim) {
    case "pulse":
      return "bks-lit-pulse";
    case "float":
      return "bks-diagram-float";
    case "flow":
      return "bks-diagram-flow";
    case "spin":
      return "bks-diagram-spin";
    case "pop":
      return "bks-pop-in";
    default:
      return undefined;
  }
}

function wedgePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const span = Math.abs(endDeg - startDeg);
  if (span >= 359.9) {
    return [
      `M ${cx} ${cy - r}`,
      `A ${r} ${r} 0 1 1 ${cx} ${cy + r}`,
      `A ${r} ${r} 0 1 1 ${cx} ${cy - r}`,
      "Z",
    ].join(" ");
  }
  const sRad = ((startDeg - 90) * Math.PI) / 180;
  const eRad = ((endDeg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(sRad);
  const y1 = cy + r * Math.sin(sRad);
  const x2 = cx + r * Math.cos(eRad);
  const y2 = cy + r * Math.sin(eRad);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
}

function themeBackdrop(theme: DiagramTheme = "blueprint"): {
  bgStart: string;
  bgEnd: string;
  aura: string;
  gridColor: string;
  accent: string;
} {
  switch (theme) {
    case "space":
      return {
        bgStart: "#0b1128",
        bgEnd: "#030712",
        aura: "rgba(99, 102, 241, 0.16)",
        gridColor: "rgba(148, 163, 184, 0.06)",
        accent: "#fbbf24",
      };
    case "sky":
      return {
        bgStart: "#0e2a4d",
        bgEnd: "#091529",
        aura: "rgba(56, 189, 248, 0.18)",
        gridColor: "rgba(125, 211, 252, 0.06)",
        accent: "#38bdf8",
      };
    case "lab":
      return {
        bgStart: "#091d2e",
        bgEnd: "#06101c",
        aura: "rgba(16, 185, 129, 0.15)",
        gridColor: "rgba(52, 211, 153, 0.07)",
        accent: "#34d399",
      };
    case "warm":
      return {
        bgStart: "#1f1833",
        bgEnd: "#0d1323",
        aura: "rgba(245, 158, 11, 0.16)",
        gridColor: "rgba(251, 191, 36, 0.06)",
        accent: "#fbbf24",
      };
    default:
      return {
        bgStart: "#101e3a",
        bgEnd: "#070e1d",
        aura: "rgba(99, 102, 241, 0.18)",
        gridColor: "rgba(99, 102, 241, 0.08)",
        accent: "#818cf8",
      };
  }
}

function renderPill(
  text: string,
  x: number,
  y: number,
  opts?: {
    color?: string;
    bg?: string;
    border?: string;
    onClick?: () => void;
  }
) {
  const width = Math.min(265, Math.max(58, text.length * 8.2 + 24));
  const clampedX = Math.max(width / 2 + 10, Math.min(950 - width / 2, x));
  const clampedY = Math.max(22, Math.min(518, y));

  return (
    <g
      onClick={opts?.onClick}
      style={{ cursor: opts?.onClick ? "pointer" : "default" }}
    >
      <rect
        x={clampedX - width / 2}
        y={clampedY - 14.5}
        width={width}
        height={29}
        rx={12}
        fill={opts?.bg ?? "rgba(15, 23, 42, 0.92)"}
        stroke={opts?.border ?? "rgba(248, 250, 252, 0.28)"}
        strokeWidth={1.3}
      />
      <text
        x={clampedX}
        y={clampedY + 4.5}
        textAnchor="middle"
        fill={opts?.color ?? "#f8fafc"}
        fontSize="13.5"
        fontWeight="700"
      >
        {text}
      </text>
    </g>
  );
}

/** Convert standalone Scene3D into a crisp 2D schematic if a step lacks explicit diagram2d. */
export function scene3dToDiagram2D(scene: Scene3DSpec): Diagram2DSpec {
  const clamped = clampVisualSpec(scene) as Scene3DSpec;
  const toX = (x: number) => 480 + x * 92;
  const toY = (y: number, z: number) => 280 - y * 68 + z * 24;

  const elements: Diagram2DElement[] = [];

  for (const obj of clamped.objects) {
    const px = toX(obj.position[0]);
    const py = toY(obj.position[1], obj.position[2]);
    const r = Math.max(14, (obj.radius ?? 0.5) * 72);

    if (obj.orbitRadius && obj.orbitRadius > 0.2) {
      elements.push({
        kind: "ellipse",
        cx: 480,
        cy: 280,
        rx: obj.orbitRadius * 92,
        ry: obj.orbitRadius * 36,
        fill: "none",
        stroke: "rgba(148, 163, 184, 0.35)",
        strokeWidth: 1.5,
        dashed: true,
      });
    }

    if (obj.shape === "box" || obj.shape === "plane" || obj.shape === "cylinder") {
      const bw = Math.max(36, (obj.scale?.[0] ?? (obj.radius ?? 0.5) * 2) * 74);
      const bh = Math.max(28, (obj.scale?.[1] ?? (obj.radius ?? 0.5) * 2) * 74);
      elements.push({
        kind: "rect",
        x: px - bw / 2,
        y: py - bh / 2,
        w: bw,
        h: bh,
        rx: obj.shape === "cylinder" ? 18 : 12,
        fill: obj.color,
        stroke: "rgba(255,255,255,0.4)",
        strokeWidth: 2,
        label: obj.label,
      });
    } else if (obj.shape === "tube" && obj.points && obj.points.length >= 2) {
      const pts = obj.points.map((p) => `${toX(p[0]).toFixed(1)} ${toY(p[1], p[2]).toFixed(1)}`);
      elements.push({
        kind: "path",
        d: `M ${pts[0]} ${pts.slice(1).map((pt) => `L ${pt}`).join(" ")}`,
        fill: "none",
        stroke: obj.color,
        strokeWidth: 6,
        label: obj.label,
      });
    } else {
      elements.push({
        kind: "circle",
        cx: px,
        cy: py,
        r,
        fill: obj.color,
        glow: obj.texture === "sun" || obj.texture === "glow",
        stroke: obj.ringColor ?? "rgba(255,255,255,0.35)",
        strokeWidth: obj.ringColor ? 4 : 1.5,
        animate: obj.bob ? "float" : undefined,
        label: obj.label,
      });
    }
  }

  for (const arr of clamped.arrows ?? []) {
    elements.push({
      kind: "arrow",
      x1: toX(arr.from[0]),
      y1: toY(arr.from[1], arr.from[2]),
      x2: toX(arr.to[0]),
      y2: toY(arr.to[1], arr.to[2]),
      color: arr.color ?? "#fbbf24",
      strokeWidth: 3.5,
      animate: "flow",
      label: arr.label,
    });
  }

  return {
    type: "diagram2d",
    theme: clamped.theme === "studio" ? "blueprint" : clamped.theme ?? "blueprint",
    title: clamped.title,
    elements: elements.length > 0 ? elements : [{ kind: "callout", x: 480, y: 270, text: clamped.title ?? "Diagram" }],
  };
}

export function Diagram2D({ spec, onSelectLabel }: Diagram2DProps) {
  const uid = useId().replace(/:/g, "");
  const safeSpec = clampVisualSpec(spec) as Diagram2DSpec;
  const palette = themeBackdrop(safeSpec.theme);
  const elems = safeSpec.elements ?? [];

  const arrowColors = Array.from(
    new Set(
      elems
        .filter((e): e is Extract<Diagram2DElement, { kind: "arrow" }> => e.kind === "arrow")
        .map((e) => e.color)
    )
  );

  return (
    <svg
      viewBox="0 0 960 540"
      width="100%"
      height="100%"
      role="img"
      aria-label={safeSpec.title ?? "Interactive 2D educational diagram"}
      style={{
        width: "100%",
        height: "100%",
        borderRadius: "0.9rem",
        display: "block",
      }}
    >
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.bgStart} />
          <stop offset="100%" stopColor={palette.bgEnd} />
        </linearGradient>

        <radialGradient id={`${uid}-aura`} cx="50%" cy="46%" r="52%">
          <stop offset="0%" stopColor={palette.aura} />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </radialGradient>

        <pattern id={`${uid}-grid`} width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke={palette.gridColor} strokeWidth="1" />
        </pattern>

        <filter id={`${uid}-glow`} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {arrowColors.map((col, idx) => (
          <marker
            key={`${uid}-m-${idx}`}
            id={`${uid}-m-${idx}`}
            markerWidth="11"
            markerHeight="11"
            refX="8.5"
            refY="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 9.5 5.5 L 1 9.5 z" fill={col} />
          </marker>
        ))}

        {elems.map((el, idx) => {
          if (
            (el.kind === "rect" ||
              el.kind === "circle" ||
              el.kind === "ellipse" ||
              el.kind === "polygon") &&
            el.fillTo
          ) {
            return (
              <linearGradient
                key={`${uid}-grad-${idx}`}
                id={`${uid}-grad-${idx}`}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor={el.fill} />
                <stop offset="100%" stopColor={el.fillTo} />
              </linearGradient>
            );
          }
          return null;
        })}
      </defs>

      {/* Ambient Backdrop */}
      <rect x="0" y="0" width="960" height="540" rx="18" fill={`url(#${uid}-bg)`} />
      <rect x="0" y="0" width="960" height="540" rx="18" fill={`url(#${uid}-grid)`} />
      <rect x="0" y="0" width="960" height="540" rx="18" fill={`url(#${uid}-aura)`} />

      {/* Title Bar */}
      {safeSpec.title && (
        <g>
          <text x="480" y="34" textAnchor="middle" fill="#f8fafc" fontSize="20" fontWeight="800">
            {safeSpec.title}
          </text>
          {safeSpec.subtitle && (
            <text x="480" y="56" textAnchor="middle" fill="#94a3b8" fontSize="13" fontWeight="600">
              {safeSpec.subtitle}
            </text>
          )}
        </g>
      )}

      {/* Custom Vector SVG Artwork */}
      {safeSpec.svg && <g>{renderSvgMarkupToReact(safeSpec.svg, uid)}</g>}

      {/* Structured Elements */}
      {elems.map((el, idx) => {
        const cls = animClass(el.animate);
        const onLabelClick =
          onSelectLabel && "label" in el && el.label
            ? () => onSelectLabel(el.label!)
            : undefined;

        switch (el.kind) {
          case "rect": {
            const fill = el.fillTo ? `url(#${uid}-grad-${idx})` : el.fill;
            const cx = el.x + el.w / 2;
            const cy = el.y + el.h / 2;
            return (
              <g
                key={idx}
                className={cls}
                transform={el.rotate ? `rotate(${el.rotate} ${cx} ${cy})` : undefined}
                style={{ transformOrigin: `${cx}px ${cy}px` }}
              >
                <rect
                  x={el.x}
                  y={el.y}
                  width={el.w}
                  height={el.h}
                  rx={el.rx ?? 14}
                  fill={fill}
                  stroke={el.stroke}
                  strokeWidth={el.strokeWidth ?? (el.stroke ? 2 : 0)}
                  opacity={el.opacity ?? 1}
                />
                {el.label && renderPill(el.label, cx, cy, { onClick: onLabelClick })}
              </g>
            );
          }

          case "circle": {
            const fill = el.fillTo ? `url(#${uid}-grad-${idx})` : el.fill;
            return (
              <g key={idx} className={cls} style={{ transformOrigin: `${el.cx}px ${el.cy}px` }}>
                <circle
                  cx={el.cx}
                  cy={el.cy}
                  r={el.r}
                  fill={fill}
                  stroke={el.stroke}
                  strokeWidth={el.strokeWidth ?? (el.stroke ? 2 : 0)}
                  strokeDasharray={el.dashed ? "6 5" : undefined}
                  opacity={el.opacity ?? 1}
                  filter={el.glow ? `url(#${uid}-glow)` : undefined}
                />
                {el.label &&
                  renderPill(el.label, el.cx, el.cy + el.r + 22, { onClick: onLabelClick })}
              </g>
            );
          }

          case "ellipse": {
            const fill = el.fillTo ? `url(#${uid}-grad-${idx})` : el.fill;
            return (
              <g
                key={idx}
                className={cls}
                transform={el.rotate ? `rotate(${el.rotate} ${el.cx} ${el.cy})` : undefined}
                style={{ transformOrigin: `${el.cx}px ${el.cy}px` }}
              >
                <ellipse
                  cx={el.cx}
                  cy={el.cy}
                  rx={el.rx}
                  ry={el.ry}
                  fill={fill}
                  stroke={el.stroke}
                  strokeWidth={el.strokeWidth ?? (el.stroke ? 2 : 0)}
                  strokeDasharray={el.dashed ? "6 5" : undefined}
                  opacity={el.opacity ?? 1}
                />
                {el.label &&
                  renderPill(el.label, el.cx, el.cy + el.ry + 22, { onClick: onLabelClick })}
              </g>
            );
          }

          case "wedge": {
            const midDeg = ((el.startDeg + el.endDeg) / 2 - 90) * (Math.PI / 180);
            const lx = el.cx + el.r * 0.62 * Math.cos(midDeg);
            const ly = el.cy + el.r * 0.62 * Math.sin(midDeg);
            return (
              <g key={idx} className={cls} style={{ transformOrigin: `${el.cx}px ${el.cy}px` }}>
                <path
                  d={wedgePath(el.cx, el.cy, el.r, el.startDeg, el.endDeg)}
                  fill={el.fill}
                  stroke={el.stroke ?? "#0f172a"}
                  strokeWidth={el.strokeWidth ?? 2.5}
                  opacity={el.opacity ?? 1}
                />
                {el.label && renderPill(el.label, lx, ly, { onClick: onLabelClick })}
              </g>
            );
          }

          case "polygon": {
            const fill = el.fillTo ? `url(#${uid}-grad-${idx})` : el.fill;
            const ptsStr = el.points.map(([x, y]) => `${x},${y}`).join(" ");
            const avgX = el.points.reduce((a, p) => a + p[0], 0) / el.points.length;
            const avgY = el.points.reduce((a, p) => a + p[1], 0) / el.points.length;
            return (
              <g key={idx} className={cls} style={{ transformOrigin: `${avgX}px ${avgY}px` }}>
                <polygon
                  points={ptsStr}
                  fill={fill}
                  stroke={el.stroke}
                  strokeWidth={el.strokeWidth ?? (el.stroke ? 2 : 0)}
                  opacity={el.opacity ?? 1}
                />
                {el.label && renderPill(el.label, avgX, avgY, { onClick: onLabelClick })}
              </g>
            );
          }

          case "path": {
            return (
              <g key={idx}>
                <path
                  d={el.d}
                  className={cls}
                  fill={el.fill ?? "none"}
                  stroke={el.stroke ?? palette.accent}
                  strokeWidth={el.strokeWidth ?? 3.5}
                  strokeDasharray={el.dashed || el.animate === "flow" ? "10 6" : undefined}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={el.opacity ?? 1}
                />
                {el.label && (
                  <text x="480" y="495" textAnchor="middle" fill="#cbd5e1" fontSize="13" fontWeight="700">
                    {el.label}
                  </text>
                )}
              </g>
            );
          }

          case "arrow": {
            const markerIdx = arrowColors.indexOf(el.color);
            const markerUrl = `url(#${uid}-m-${markerIdx >= 0 ? markerIdx : 0})`;
            const d =
              el.cx !== undefined && el.cy !== undefined
                ? `M ${el.x1} ${el.y1} Q ${el.cx} ${el.cy} ${el.x2} ${el.y2}`
                : `M ${el.x1} ${el.y1} L ${el.x2} ${el.y2}`;
            const midX =
              el.cx !== undefined
                ? 0.25 * el.x1 + 0.5 * el.cx + 0.25 * el.x2
                : (el.x1 + el.x2) / 2;
            const midY =
              el.cy !== undefined
                ? 0.25 * el.y1 + 0.5 * el.cy + 0.25 * el.y2
                : (el.y1 + el.y2) / 2;

            return (
              <g key={idx}>
                <path
                  d={d}
                  className={cls}
                  fill="none"
                  stroke={el.color}
                  strokeWidth={el.strokeWidth ?? 3.5}
                  strokeDasharray={el.dashed || el.animate === "flow" ? "9 6" : undefined}
                  strokeLinecap="round"
                  markerEnd={markerUrl}
                  markerStart={el.bidirectional ? markerUrl : undefined}
                />
                {el.label &&
                  renderPill(el.label, midX, midY - 18, {
                    color: el.color,
                    border: el.color,
                    onClick: onLabelClick,
                  })}
              </g>
            );
          }

          case "callout": {
            return (
              <g key={idx} className={cls}>
                {el.targetX !== undefined && el.targetY !== undefined && (
                  <>
                    <line
                      x1={el.x}
                      y1={el.y}
                      x2={el.targetX}
                      y2={el.targetY}
                      stroke={el.color ?? "#94a3b8"}
                      strokeWidth={1.6}
                      strokeDasharray="4 4"
                    />
                    <circle cx={el.targetX} cy={el.targetY} r={4.5} fill={el.color ?? "#fbbf24"} />
                  </>
                )}
                {renderPill(el.text, el.x, el.y, {
                  color: el.color ?? "#fef3c7",
                  bg: el.bg ?? "rgba(15, 23, 42, 0.92)",
                  border: el.color ?? "rgba(245, 158, 11, 0.7)",
                  onClick: onSelectLabel ? () => onSelectLabel(el.text) : undefined,
                })}
              </g>
            );
          }
        }
      })}
    </svg>
  );
}
