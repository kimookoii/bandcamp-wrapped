"use client";

import { useId, useState } from "react";
import { coverUrl, MONTHS } from "@/lib/wrapped";

/** Flat paper colours of the cut-out illustrations: [background, pattern, lettering edge]. */
const PALETTES = {
  lilac: ["#c6a0d8", "#cf8fb8", "#8fc13e"],
  rose: ["#fbdcd8", "#c98a7c", "#5d6f9c"],
  sage: ["#afc4a5", "#eeeadd", "#7fb9c4"],
  aqua: ["#b5d9d6", "#abc3a0", "#d0796b"],
  teal: ["#70b6c1", "#cd8071", "#a9cf4a"],
  clay: ["#cc8272", "#d86f66", "#7fd0c4"],
  mustard: ["#e6cf86", "#d99a6c", "#7a6fb5"],
} as const;

export type Palette = keyof typeof PALETTES;
type Pattern = "dots" | "waves" | "stripes" | "rays" | "lines";
export type Box = [x: number, y: number, w: number, h: number];

export const INK = "#2b2f3a";

/** Ticket-shaped frame: a rectangle with concave corners. */
function plaque([x, y, w, h]: Box, r: number) {
  return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 0 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 0 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 0 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 0 ${x + r} ${y}Z`;
}

/** Frame that swells outwards on every side. */
function cushion([x, y, w, h]: Box) {
  const i = Math.min(w, h) * 0.13;
  return `M${x + i} ${y + i}C${x + w * 0.3} ${y - i * 0.35} ${x + w * 0.7} ${y - i * 0.35} ${x + w - i} ${y + i}C${x + w + i * 0.35} ${y + h * 0.3} ${x + w + i * 0.35} ${y + h * 0.7} ${x + w - i} ${y + h - i}C${x + w * 0.7} ${y + h + i * 0.35} ${x + w * 0.3} ${y + h + i * 0.35} ${x + i} ${y + h - i}C${x - i * 0.35} ${y + h * 0.7} ${x - i * 0.35} ${y + h * 0.3} ${x + i} ${y + i}Z`;
}

export function Background({ pattern, color }: { pattern: Pattern; color: string }) {
  switch (pattern) {
    case "dots":
      return (
        <g fill={color} opacity=".6">
          <circle cx="930" cy="370" r="130" />
          <circle cx="360" cy="960" r="150" />
          <circle cx="1010" cy="890" r="130" />
          <circle cx="1640" cy="760" r="140" />
          <circle cx="60" cy="90" r="90" />
        </g>
      );
    case "waves":
      return (
        <g fill="none" stroke={color} strokeWidth="110">
          <path d="M-80 170C400 60 760 330 1700 60" />
          <path d="M-80 520C420 330 860 700 1700 400" />
          <path d="M-80 880C460 660 900 1010 1700 740" />
        </g>
      );
    case "stripes":
      return (
        <g fill={color}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={110 + i * 270} y="0" width="135" height="900" />
          ))}
        </g>
      );
    case "rays":
      return (
        <g stroke={color} strokeWidth="26">
          <path d="M150 180 310 690M560 150 430 640M1010 0 640 480M1600 230 1240 440M1600 720 830 900M60 900 260 760" />
        </g>
      );
    case "lines":
      return (
        <g stroke={color} strokeWidth="10">
          {Array.from({ length: 15 }, (_, i) => (
            <path key={i} d={`M0 ${40 + i * 62}L1600 ${10 + i * 62}`} />
          ))}
        </g>
      );
  }
}

export function Frame({
  box,
  shape,
  src,
  edge,
}: {
  box: Box;
  shape: "plaque" | "cushion";
  src?: string;
  edge: string;
}) {
  const id = `clip${useId().replace(/\W/g, "")}`;
  const [failed, setFailed] = useState<string | null>(null);
  const [x, y, w, h] = box;
  const d = shape === "plaque" ? plaque(box, Math.min(w, h) * 0.12) : cushion(box);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = Math.min(w, h) * 0.36;

  return (
    <g>
      <clipPath id={id}>
        <path d={d} />
      </clipPath>
      <path d={d} fill={edge} transform="translate(-7 7)" />
      <path d={d} fill="#f3eee2" />
      {src && failed !== src ? (
        <image
          href={src}
          x={x - w * 0.05}
          y={y - h * 0.05}
          width={w * 1.1}
          height={h * 1.1}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${id})`}
          onError={() => setFailed(src)}
        />
      ) : (
        <g>
          <circle cx={cx} cy={cy} r={r} fill={INK} />
          <g fill="none" stroke="#fff" strokeOpacity=".25" strokeWidth="3">
            <circle cx={cx} cy={cy} r={r * 0.85} />
            <circle cx={cx} cy={cy} r={r * 0.68} />
            <circle cx={cx} cy={cy} r={r * 0.52} />
          </g>
          <circle cx={cx} cy={cy} r={r * 0.34} fill={edge} />
          <circle cx={cx} cy={cy} r={r * 0.06} fill="#f3eee2" />
        </g>
      )}
      <path d={d} fill="none" stroke={INK} strokeWidth="4" />
    </g>
  );
}

/** White cut-out lettering with a hard coloured edge, sized to fit its box. */
export function Lettering({
  lines,
  box: [x, y, w, h],
  edge,
  tilt,
}: {
  lines: string[];
  box: Box;
  edge: string;
  tilt: number;
}) {
  const longest = Math.max(...lines.map((l) => l.length));
  const size = Math.min(w / (longest * 0.8), h / (lines.length * 1.02), 210);
  const top = y + (h - size * lines.length * 1.02) / 2 + size * 0.86;

  return (
    <g
      transform={`rotate(${tilt} ${x + w / 2} ${y + h / 2})`}
      fontSize={size}
      textAnchor="middle"
      // Inline, because the PNG export drops class styles inside an SVG.
      style={{ fontFamily: "var(--font-chunky), 'Arial Black', sans-serif" }}
    >
      {lines.map((line, i) => {
        const at = { x: x + w / 2 + (i % 2 ? 1 : -1) * (lines.length > 1 ? 10 : 0), y: top + i * size * 1.02 };
        return (
          <g key={i} strokeLinejoin="round" paintOrder="stroke">
            {[14, 10, 6, 2].map((o) => (
              <text key={o} x={at.x - o} y={at.y + o * 0.6} fill={edge} stroke={o === 14 ? INK : edge} strokeWidth="8">
                {line}
              </text>
            ))}
            <text x={at.x} y={at.y} fill="#fff" stroke={INK} strokeWidth="8">
              {line}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function Badge({ x, y, color, year }: { x: number; y: number; color: string; year: number }) {
  return (
    <g>
      <path d={plaque([x, y, 430, 150], 30)} fill={color} stroke={INK} strokeWidth="4" />
      <g className="art-badge" textAnchor="middle" fill="#fff" stroke={INK} strokeWidth="6" paintOrder="stroke" strokeLinejoin="round">
        <text x={x + 215} y={y + 68}>Unofficial</text>
        <text x={x + 215} y={y + 118}>Wrapped {year}</text>
      </g>
    </g>
  );
}

function Notes() {
  return (
    <g fill={INK} opacity=".85">
      <g transform="translate(800 130) rotate(8)">
        <ellipse cx="0" cy="105" rx="30" ry="22" />
        <path d="M20 105V0h9c4 34 42 42 32 88-6-26-22-32-32-34v51z" />
      </g>
      <g transform="translate(1330 740) rotate(-6)">
        <ellipse cx="0" cy="105" rx="26" ry="19" />
        <ellipse cx="80" cy="95" rx="26" ry="19" />
        <path d="M17 105V8L106-4v99h-9V28L26 38v67z" />
      </g>
    </g>
  );
}

/** Breaks a name into at most three short lines of capitals. */
export function toLines(text: string) {
  const words = text.toUpperCase().split(/\s+/).filter(Boolean);
  const target = Math.max(8, Math.ceil(text.length / 3));
  const lines: string[] = [];
  for (const word of words) {
    const last = lines.length - 1;
    if (last >= 0 && (lines.length === 3 || lines[last].length + word.length < target)) {
      lines[last] += ` ${word}`;
    } else {
      lines.push(word);
    }
  }
  return lines.map((l) => (l.length > 20 ? `${l.slice(0, 19)}…` : l));
}

type Layout = {
  frames: { box: Box; shape: "plaque" | "cushion" }[];
  text: Box;
  tilt: number;
  badge: [number, number];
};

const LAYOUTS = {
  lead: {
    frames: [
      { box: [40, 270, 530, 530], shape: "cushion" },
      { box: [1130, 80, 420, 420], shape: "plaque" },
      { box: [680, 590, 270, 270], shape: "plaque" },
    ],
    text: [600, 250, 820, 400],
    tilt: 7,
    badge: [200, 50],
  },
  left: {
    frames: [{ box: [110, 80, 700, 700], shape: "plaque" }],
    text: [780, 90, 770, 520],
    tilt: 5,
    badge: [980, 700],
  },
  right: {
    frames: [{ box: [830, 90, 690, 690], shape: "cushion" }],
    text: [70, 270, 850, 520],
    tilt: -6,
    badge: [130, 60],
  },
  pair: {
    frames: [
      { box: [60, 60, 580, 580], shape: "cushion" },
      { box: [980, 270, 540, 540], shape: "plaque" },
    ],
    text: [300, 420, 900, 420],
    tilt: 6,
    badge: [1040, 50],
  },
} satisfies Record<string, Layout>;

export function Artwork({
  words,
  covers = [],
  layout,
  palette,
  pattern,
  year,
  label,
  notes = false,
}: {
  words: string;
  covers?: string[];
  layout: keyof typeof LAYOUTS;
  palette: Palette;
  pattern: Pattern;
  year: number;
  label: string;
  notes?: boolean;
}) {
  const [bg, accent, edge] = PALETTES[palette];
  const spec: Layout = LAYOUTS[layout];

  return (
    <svg className="art" viewBox="0 0 1600 900" role="img" aria-label={label}>
      <rect width="1600" height="900" fill={bg} />
      <Background pattern={pattern} color={accent} />
      {notes && <Notes />}
      {spec.frames.map((frame, i) => (
        <Frame key={i} {...frame} edge={edge} src={covers[i] && coverUrl(covers[i], "medium")} />
      ))}
      <Badge x={spec.badge[0]} y={spec.badge[1]} color={palette === "clay" ? "#6f84c4" : "#b7604f"} year={year} />
      <Lettering lines={toLines(words)} box={spec.text} edge={edge} tilt={spec.tilt} />
    </svg>
  );
}

/** The monthly chart, drawn as one of the illustrations. */
export function MonthlyArtwork({ monthly, year }: { monthly: number[]; year: number }) {
  const max = Math.max(...monthly);
  const [bg, , edge] = PALETTES.mustard;

  return (
    <svg
      className="art"
      viewBox="0 0 1600 900"
      role="img"
      aria-label={
        max
          ? `Purchases per month in ${year}: ${monthly.map((n, i) => `${MONTHS[i]} ${n}`).join(", ")}`
          : `No purchase dates available for ${year}`
      }
    >
      <rect width="1600" height="900" fill={bg} />
      {max ? (
        monthly.map((n, i) => {
          const h = (n / max) * 600;
          const x = 80 + i * 122;
          return (
            <g key={i} className="art-axis" textAnchor="middle" fill={INK}>
              {n > 0 && (
                <>
                  <rect x={x - 8} y={780 - h + 8} width="92" height={h} fill={INK} />
                  <rect x={x} y={780 - h} width="92" height={h} fill={n === max ? "#cd6f5f" : edge} stroke={INK} strokeWidth="4" />
                  <text x={x + 46} y={780 - h - 20}>{n}</text>
                </>
              )}
              <text x={x + 46} y="840">{MONTHS[i]}</text>
            </g>
          );
        })
      ) : (
        <>
          <Background pattern="lines" color="#d9b45f" />
          <Lettering lines={["NO DATES", "THIS TIME"]} box={[200, 200, 1200, 500]} edge={edge} tilt={-5} />
        </>
      )}
      <path d="M60 782H1540" stroke={max ? INK : "none"} strokeWidth="6" />
    </svg>
  );
}
