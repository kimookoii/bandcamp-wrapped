export const TEMPLATES = [
  { id: "cutout", name: "Cut-out" },
  { id: "classic", name: "Classic" },
  { id: "editorial", name: "Editorial" },
] as const;

export type PosterColors = {
  background: string;
  /** Large colored areas. */
  accent: string;
  /** Lettering edge and highlights. */
  pop: string;
};

export type PosterDesign = {
  template: (typeof TEMPLATES)[number]["id"];
  colors: PosterColors;
};

export const PALETTES: { name: string; colors: PosterColors }[] = [
  { name: "Lilac", colors: { background: "#ffffff", accent: "#c6a0d8", pop: "#8fc13e" } },
  { name: "Night", colors: { background: "#202020", accent: "#e9a6c2", pop: "#c7e875" } },
  { name: "Teal", colors: { background: "#f3eee2", accent: "#70b6c1", pop: "#cd6f5f" } },
  { name: "Clay", colors: { background: "#fbdcd8", accent: "#cc8272", pop: "#5d6f9c" } },
  { name: "Sage", colors: { background: "#eeeadd", accent: "#9cba8f", pop: "#d0796b" } },
  { name: "Mustard", colors: { background: "#2b2f3a", accent: "#e6cf86", pop: "#e07a5f" } },
  { name: "Cobalt", colors: { background: "#e8eefc", accent: "#4666d8", pop: "#ffd34d" } },
  { name: "Cherry", colors: { background: "#24141a", accent: "#d9485a", pop: "#ffc39e" } },
];

export const DEFAULT_DESIGN: PosterDesign = { template: "cutout", colors: PALETTES[0].colors };

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function luminance(hex: string) {
  const [r, g, b] = channels(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Blends `a` towards `b`; 0 keeps `a`, 1 gives `b`. */
export function mix(a: string, b: string, amount: number) {
  const other = channels(b);
  return `#${channels(a)
    .map((v, i) => Math.round(v + (other[i] - v) * amount).toString(16).padStart(2, "0"))
    .join("")}`;
}

const inkOn = (hex: string) => (contrast("#000000", hex) >= contrast("#ffffff", hex) ? "#000000" : "#ffffff");

/** CSS variables for a poster, with text kept readable on any chosen color. */
export function posterVars({ background, accent, pop }: PosterColors) {
  const ink = inkOn(background);
  const readable = (color: string) => (contrast(color, background) >= 3 ? color : ink);

  return {
    "--p-bg": background,
    "--p-ink": ink,
    "--p-muted": mix(ink, background, 0.3),
    "--p-accent": accent,
    "--p-accent-text": readable(accent),
    "--p-accent-soft": mix(background, accent, 0.4),
    "--p-on-accent": inkOn(accent),
    "--p-pop": pop,
    "--p-pop-text": readable(pop),
    "--p-pop-soft": mix(background, pop, 0.35),
  } as React.CSSProperties;
}
