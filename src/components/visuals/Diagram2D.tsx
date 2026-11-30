"use client";
// components/visuals/Diagram2D.tsx
// Generic, high-craft declarative 2D vector diagram renderer (960x540 viewBox).
// Supports BOTH sanitized vector SVG artwork (`spec.svg`) and structured primitives (`spec.elements`),
// with ambient themed backdrops, gradients, Bezier curves, animated flow arrows, and interactive callouts.

import React, { useId, useMemo, useState } from "react";
import type {
  DiagramAnim,
  Diagram2DElement,
  Diagram2DLayoutEdge,
  Diagram2DLayoutElement,
  Diagram2DSpec,
  DiagramTheme,
  Scene3DSpec,
  ZoomRegion,
} from "@/lib/types";
import { clampVisualSpec } from "@/lib/lessons/schema";

export interface Diagram2DProps {
  spec: Diagram2DSpec;
  onSelectLabel?: (label: string) => void;
  activeLayoutId?: string;
  badge?: string;
  zoomRegion?: ZoomRegion;
}

/** Compute clamped CSS transform for smooth step-by-step 2D focal zoom. */
export function computeZoomTransform(zoomRegion?: ZoomRegion): string {
  if (!zoomRegion || zoomRegion.scale <= 1.01) {
    return "scale(1) translate(0%, 0%)";
  }
  const s = Math.max(1, Math.min(3.2, zoomRegion.scale));
  const x = Math.max(0, Math.min(1, zoomRegion.x));
  const y = Math.max(0, Math.min(1, zoomRegion.y));
  const maxShiftPct = ((s - 1) / (2 * s)) * 100;
  const tx = Math.max(-maxShiftPct, Math.min(maxShiftPct, (0.5 - x) * 100));
  const ty = Math.max(-maxShiftPct, Math.min(maxShiftPct, (0.5 - y) * 100));
  return `scale(${s.toFixed(3)}) translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%)`;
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

/** Decode HTML entities that appear in raw SVG source text nodes. */
function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, "\u00a0");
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
      const txt = decodeHtmlEntities(m[3].replace(/\s+/g, " "));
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

interface PillBox {
  cx: number;
  cy: number;
  width: number;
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
    placed?: PillBox[];
  }
) {
  const width = Math.min(265, Math.max(58, text.length * 8.2 + 24));
  const clampedX = Math.max(width / 2 + 10, Math.min(950 - width / 2, x));
  let clampedY = Math.max(22, Math.min(518, y));

  // Nudge vertically if overlapping any previously placed pill
  if (opts?.placed) {
    for (let attempt = 0; attempt < 6; attempt++) {
      const collides = opts.placed.some(
        (prev) =>
          Math.abs(clampedX - prev.cx) < (width + prev.width) / 2 + 6 &&
          Math.abs(clampedY - prev.cy) < 30
      );
      if (!collides) break;
      clampedY = clampedY + 32 <= 512 ? clampedY + 32 : Math.max(28, clampedY - 32);
    }
    opts.placed.push({ cx: clampedX, cy: clampedY, width });
  }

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

// ---------------------------------------------------------------------------
// Auto-Layout Semantic Macros (cycle, layers, flow, compare)
// ---------------------------------------------------------------------------

const MACRO_FALLBACK_COLORS = [
  "#38bdf8",
  "#34d399",
  "#fbbf24",
  "#a78bfa",
  "#f472b6",
  "#fb923c",
];

function renderLayoutElement(
  layout: Diagram2DLayoutElement,
  uid: string,
  activeOverride?: string,
  onSelectLabel?: (label: string) => void,
  placed?: PillBox[]
): React.ReactNode {
  const markerRef = `url(#${uid}-macro-arr)`;

  if (layout.kind === "cycle") {
    const activeId = activeOverride ?? layout.activeId;
    const count = layout.nodes.length;
    const cx = 480;
    const cy = 295;
    const rx = count >= 5 ? 230 : 185;
    const ry = count >= 5 ? 148 : 132;
    const positions = layout.nodes.map((_, i) => {
      const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
      return {
        x: cx + rx * Math.cos(angle),
        y: cy + ry * Math.sin(angle),
      };
    });

    return (
      <g>
        <ellipse
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          fill="none"
          stroke="rgba(148, 163, 184, 0.22)"
          strokeWidth={2}
          strokeDasharray="8 6"
        />
        {positions.map((pos, i) => {
          const nextPos = positions[(i + 1) % count]!;
          const mx = (pos.x + nextPos.x) / 2;
          const my = (pos.y + nextPos.y) / 2;
          // Pull midpoint slightly outward from center for curved arc
          const dx = mx - cx;
          const dy = my - cy;
          const len = Math.max(1, Math.hypot(dx, dy));
          const cpx = mx + (dx / len) * 34;
          const cpy = my + (dy / len) * 34;
          const sx = pos.x + (nextPos.x - pos.x) * 0.22;
          const sy = pos.y + (nextPos.y - pos.y) * 0.22;
          const ex = pos.x + (nextPos.x - pos.x) * 0.78;
          const ey = pos.y + (nextPos.y - pos.y) * 0.78;
          return (
            <path
              key={`arc-${i}`}
              d={`M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cpx.toFixed(1)} ${cpy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={3}
              strokeDasharray="9 6"
              className="bks-diagram-flow"
              markerEnd={markerRef}
            />
          );
        })}

        {layout.nodes.map((node, i) => {
          const pos = positions[i]!;
          const color = node.color ?? MACRO_FALLBACK_COLORS[i % MACRO_FALLBACK_COLORS.length]!;
          const isActive = activeId === node.id;
          const cardW = 166;
          const cardH = 62;
          return (
            <g
              key={node.id}
              className={isActive ? "bks-lit-pulse" : undefined}
              style={{
                transformOrigin: `${pos.x}px ${pos.y}px`,
                cursor: onSelectLabel ? "pointer" : "default",
              }}
              onClick={() => onSelectLabel?.(node.label)}
            >
              <rect
                x={pos.x - cardW / 2}
                y={pos.y - cardH / 2}
                width={cardW}
                height={cardH}
                rx={16}
                fill={isActive ? "rgba(30, 41, 59, 0.98)" : "rgba(15, 23, 42, 0.9)"}
                stroke={isActive ? "#fbbf24" : color}
                strokeWidth={isActive ? 3.5 : 2}
                filter={isActive ? `url(#${uid}-glow)` : undefined}
              />
              <text
                x={pos.x}
                y={pos.y + 5}
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="14.5"
                fontWeight="700"
              >
                {node.icon ? `${node.icon} ${node.label}` : node.label}
              </text>
            </g>
          );
        })}
      </g>
    );
  }

  if (layout.kind === "layers") {
    const activeId = activeOverride ?? layout.activeId;
    const count = layout.layers.length;
    if (layout.variant === "concentric") {
      const cx = 335;
      const cy = 295;
      const maxR = 175;
      const minR = 38;
      // Draw from outermost (last) to innermost (first) so inner sits on top
      const reversed = [...layout.layers].reverse();
      return (
        <g>
          {reversed.map((layer, rIdx) => {
            const origIdx = count - 1 - rIdx;
            const frac = count === 1 ? 1 : (origIdx + 1) / count;
            const r = minR + (maxR - minR) * frac;
            const isActive = activeId === layer.id;
            const ly = 140 + (origIdx / Math.max(1, count - 1)) * 310;
            const edgeX = cx + r * 0.72;
            const edgeY = cy + (ly - cy) * 0.35;
            return (
              <g
                key={layer.id}
                style={{ cursor: onSelectLabel ? "pointer" : "default" }}
                onClick={() => onSelectLabel?.(layer.label)}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill={layer.color}
                  fillOpacity={isActive ? 0.92 : 0.68}
                  stroke={isActive ? "#fef08a" : "#0f172a"}
                  strokeWidth={isActive ? 3.5 : 2}
                  className={isActive ? "bks-lit-pulse" : undefined}
                  style={{ transformOrigin: `${cx}px ${cy}px` }}
                />
                <line
                  x1={edgeX}
                  y1={edgeY}
                  x2={640}
                  y2={ly}
                  stroke={isActive ? "#fbbf24" : "#94a3b8"}
                  strokeWidth={1.8}
                  strokeDasharray="4 4"
                />
                <circle cx={edgeX} cy={edgeY} r={4} fill={layer.color} />
                {renderPill(
                  layer.value ? `${layer.label} (${layer.value})` : layer.label,
                  760,
                  ly,
                  {
                    color: isActive ? "#fef08a" : "#f8fafc",
                    border: isActive ? "#fbbf24" : layer.color,
                    onClick: onSelectLabel ? () => onSelectLabel(layer.label) : undefined,
                    placed,
                  }
                )}
              </g>
            );
          })}
        </g>
      );
    }

    // Stacked variant
    const startY = 105;
    const totalH = 385;
    const gap = 12;
    const bandH = Math.min(72, (totalH - gap * (count - 1)) / count);
    return (
      <g>
        {layout.layers.map((layer, i) => {
          const y = startY + i * (bandH + gap);
          const isActive = activeId === layer.id;
          return (
            <g
              key={layer.id}
              className={isActive ? "bks-lit-pulse" : undefined}
              style={{
                transformOrigin: `480px ${y + bandH / 2}px`,
                cursor: onSelectLabel ? "pointer" : "default",
              }}
              onClick={() => onSelectLabel?.(layer.label)}
            >
              <rect
                x={145}
                y={y}
                width={670}
                height={bandH}
                rx={14}
                fill={layer.color}
                fillOpacity={isActive ? 0.92 : 0.72}
                stroke={isActive ? "#fef08a" : "rgba(255,255,255,0.28)"}
                strokeWidth={isActive ? 3.5 : 1.5}
              />
              <text
                x={175}
                y={y + bandH / 2 + 5}
                fill="#0f172a"
                fontSize="16"
                fontWeight="800"
              >
                {layer.label}
              </text>
              {layer.value && (
                <text
                  x={785}
                  y={y + bandH / 2 + 5}
                  textAnchor="end"
                  fill="#0f172a"
                  fontSize="14"
                  fontWeight="700"
                >
                  {layer.value}
                </text>
              )}
            </g>
          );
        })}
      </g>
    );
  }

  if (layout.kind === "flow") {
    const activeId = activeOverride ?? layout.activeId;
    const nodes = layout.nodes;
    const isTB = layout.direction === "tb";
    const coords = new Map<string, { x: number; y: number; w: number; h: number }>();

    if (isTB) {
      const cardW = 340;
      const cardH = Math.min(62, Math.floor(350 / Math.max(1, nodes.length)));
      const gap = Math.max(22, Math.floor((390 - cardH * nodes.length) / Math.max(1, nodes.length - 1)));
      const startY = 105;
      nodes.forEach((n, i) => {
        coords.set(n.id, {
          x: 480,
          y: startY + cardH / 2 + i * (cardH + gap),
          w: cardW,
          h: cardH,
        });
      });
    } else {
      const count = nodes.length;
      const cardW = count <= 4 ? 170 : 142;
      const cardH = 74;
      const span = 820 - cardW;
      const startX = 70 + cardW / 2;
      nodes.forEach((n, i) => {
        const cx = count === 1 ? 480 : startX + (i / (count - 1)) * span;
        coords.set(n.id, { x: cx, y: 290, w: cardW, h: cardH });
      });
    }

    const edges: Diagram2DLayoutEdge[] =
      layout.edges && layout.edges.length > 0
        ? layout.edges
        : nodes.slice(0, -1).map((n, i) => ({
            from: n.id,
            to: nodes[i + 1]!.id,
            dashed: false,
          }));

    return (
      <g>
        {edges.map((e, i) => {
          const from = coords.get(e.from);
          const to = coords.get(e.to);
          if (!from || !to) return null;
          const x1 = isTB ? from.x : from.x + from.w / 2 + 4;
          const y1 = isTB ? from.y + from.h / 2 + 4 : from.y;
          const x2 = isTB ? to.x : to.x - to.w / 2 - 6;
          const y2 = isTB ? to.y - to.h / 2 - 6 : to.y;
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2;
          return (
            <g key={`edge-${i}`}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#38bdf8"
                strokeWidth={3.2}
                strokeDasharray={e.dashed ? "8 6" : undefined}
                className="bks-diagram-flow"
                markerEnd={markerRef}
              />
              {e.label &&
                renderPill(e.label, mx, isTB ? my : my - 26, {
                  color: "#7dd3fc",
                  border: "#38bdf8",
                  placed,
                })}
            </g>
          );
        })}

        {nodes.map((n, i) => {
          const c = coords.get(n.id)!;
          const color = n.color ?? MACRO_FALLBACK_COLORS[i % MACRO_FALLBACK_COLORS.length]!;
          const isActive = activeId === n.id;
          return (
            <g
              key={n.id}
              className={isActive ? "bks-lit-pulse" : undefined}
              style={{
                transformOrigin: `${c.x}px ${c.y}px`,
                cursor: onSelectLabel ? "pointer" : "default",
              }}
              onClick={() => onSelectLabel?.(n.label)}
            >
              <rect
                x={c.x - c.w / 2}
                y={c.y - c.h / 2}
                width={c.w}
                height={c.h}
                rx={15}
                fill={isActive ? "rgba(30, 41, 59, 0.98)" : "rgba(15, 23, 42, 0.92)"}
                stroke={isActive ? "#fbbf24" : color}
                strokeWidth={isActive ? 3.5 : 2.2}
                filter={isActive ? `url(#${uid}-glow)` : undefined}
              />
              <text
                x={c.x}
                y={c.y + 5}
                textAnchor="middle"
                fill="#f8fafc"
                fontSize={nodes.length >= 5 && !isTB ? "12.5" : "14"}
                fontWeight="700"
              >
                {n.icon ? `${n.icon} ${n.label}` : n.label}
              </text>
            </g>
          );
        })}
      </g>
    );
  }

  // compare
  const hasShared = Boolean(layout.shared && layout.shared.length > 0);
  const cardH = hasShared ? 290 : 370;
  const renderCard = (
    side: typeof layout.left,
    x: number,
    w: number
  ) => (
    <g
      style={{ cursor: onSelectLabel ? "pointer" : "default" }}
      onClick={() => onSelectLabel?.(side.title)}
    >
      <rect
        x={x}
        y={100}
        width={w}
        height={cardH}
        rx={18}
        fill="rgba(15, 23, 42, 0.86)"
        stroke={side.color}
        strokeWidth={2.5}
      />
      <rect x={x} y={100} width={w} height={46} rx={16} fill={side.color} fillOpacity={0.25} />
      <text
        x={x + w / 2}
        y={130}
        textAnchor="middle"
        fill={side.color}
        fontSize="18"
        fontWeight="800"
      >
        {side.title}
      </text>
      {side.points.slice(0, 6).map((pt, i) => (
        <g key={i}>
          <circle cx={x + 26} cy={176 + i * 38} r={4.5} fill={side.color} />
          <text
            x={x + 42}
            y={181 + i * 38}
            fill="#e2e8f0"
            fontSize="14.5"
            fontWeight="600"
          >
            {pt.slice(0, 38)}
          </text>
        </g>
      ))}
    </g>
  );

  return (
    <g>
      {renderCard(layout.left, 55, 400)}
      {renderCard(layout.right, 505, 400)}
      <text x="480" y="255" textAnchor="middle" fill="#94a3b8" fontSize="16" fontWeight="800">
        VS
      </text>
      {hasShared && (
        <g>
          <rect
            x={95}
            y={415}
            width={770}
            height={88}
            rx={16}
            fill="rgba(30, 41, 59, 0.88)"
            stroke="rgba(148, 163, 184, 0.35)"
            strokeWidth={1.8}
          />
          <text
            x={480}
            y={440}
            textAnchor="middle"
            fill="#fbbf24"
            fontSize="13"
            fontWeight="800"
          >
            SHARED / COMMON
          </text>
          <text
            x={480}
            y={472}
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="14.5"
            fontWeight="700"
          >
            {layout.shared!.join("  •  ")}
          </text>
        </g>
      )}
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

export function Diagram2D({ spec, onSelectLabel, activeLayoutId, badge, zoomRegion }: Diagram2DProps) {
  const uid = useId().replace(/:/g, "");
  const safeSpec = useMemo(() => clampVisualSpec(spec) as Diagram2DSpec, [spec]);
  const palette = themeBackdrop(safeSpec.theme);
  const elems = safeSpec.elements ?? [];
  const placedPills: PillBox[] = [];
  const svgMarkupNodes = useMemo(
    () => (safeSpec.svg ? renderSvgMarkupToReact(safeSpec.svg, uid) : null),
    [safeSpec, uid]
  );
  const [imgFailed, setImgFailed] = useState(false);
  const showInternetImg = Boolean(safeSpec.imageUrl && !imgFailed);
  const zoomTransform = computeZoomTransform(zoomRegion);

  const arrowColors = Array.from(
    new Set(
      elems
        .filter((e): e is Extract<Diagram2DElement, { kind: "arrow" }> => e.kind === "arrow")
        .map((e) => e.color)
    )
  );

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        overflow: "hidden",
        borderRadius: "0.9rem",
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        className="bks-zoom-viewport"
        style={{
          width: "100%",
          height: "100%",
          transform: zoomTransform,
          transformOrigin: "50% 50%",
        }}
      >
        {showInternetImg ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={safeSpec.imageUrl}
            alt={safeSpec.title ?? "Educational diagram"}
            onError={() => setImgFailed(true)}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
              display: "block",
            }}
          />
        ) : (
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

        <marker
          id={`${uid}-macro-arr`}
          markerWidth="11"
          markerHeight="11"
          refX="8.5"
          refY="5.5"
          orient="auto-start-reverse"
        >
          <path d="M 1 1.5 L 9.5 5.5 L 1 9.5 z" fill="#38bdf8" />
        </marker>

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

      {/* Custom Vector SVG Artwork */}
      {svgMarkupNodes && <g>{svgMarkupNodes}</g>}

      {/* Auto-Layout Macro (takes precedence over elements[] when present) */}
      {safeSpec.layout ? (
        renderLayoutElement(safeSpec.layout, uid, activeLayoutId, onSelectLabel, placedPills)
      ) : (
        /* Structured Elements */
        elems.map((el, idx) => {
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
                  {el.label &&
                    renderPill(el.label, cx, cy, {
                      onClick: onLabelClick,
                      placed: placedPills,
                    })}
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
                    renderPill(el.label, el.cx, el.cy + el.r + 22, {
                      onClick: onLabelClick,
                      placed: placedPills,
                    })}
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
                    renderPill(el.label, el.cx, el.cy + el.ry + 22, {
                      onClick: onLabelClick,
                      placed: placedPills,
                    })}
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
                  {el.label &&
                    renderPill(el.label, lx, ly, {
                      onClick: onLabelClick,
                      placed: placedPills,
                    })}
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
                  {el.label &&
                    renderPill(el.label, avgX, avgY, {
                      onClick: onLabelClick,
                      placed: placedPills,
                    })}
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
                      placed: placedPills,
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
                    placed: placedPills,
                  })}
                </g>
              );
            }
          }
        })
      )}

      {badge &&
        renderPill(badge, 480, 502, {
          color: "#fef08a",
          bg: "rgba(30, 41, 59, 0.96)",
          border: "#f59e0b",
          placed: placedPills,
        })}
          </svg>
        )}
      </div>
      {/* Title overlay — rendered OUTSIDE the zoom viewport so it never pans or crops */}
      {safeSpec.title && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            background: "rgba(0,0,0,0.52)",
            backdropFilter: "blur(3px)",
            WebkitBackdropFilter: "blur(3px)",
            padding: safeSpec.subtitle ? "6px 12px 8px" : "7px 12px",
            borderRadius: "0.9rem 0.9rem 0 0",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              color: "#f8fafc",
              fontSize: "13px",
              fontWeight: 800,
              lineHeight: 1.3,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {safeSpec.title}
          </div>
          {safeSpec.subtitle && (
            <div
              style={{
                color: "#94a3b8",
                fontSize: "11px",
                fontWeight: 600,
                lineHeight: 1.3,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                marginTop: "2px",
              }}
            >
              {safeSpec.subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
