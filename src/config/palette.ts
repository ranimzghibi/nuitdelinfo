/**
 * "Swell Editorial" palette (from the user's reference): white paper, turquoise
 * water, black ink. Mirrors the tokens in `src/app/globals.css`.
 */
export const palette = {
  canvas: "#FFFFFF",
  paper: "#F3F4F3",
  ink: "#0D1316",
  muted: "#5B6870",
  teal: "#0E6F80",
  tealBright: "#1592A6",
  water: "#0C6E80",
  waterDeep: "#08495A",
  coral: "#B93A27",
  gold: "#94620A",
  white: "#FFFFFF",
} as const;

function channelToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const value = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16));
  return 0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b);
}

/** WCAG 2.x contrast ratio between two hex colours (1 – 21). */
export function contrastRatio(foreground: string, background: string): number {
  const [light, dark] = [relativeLuminance(foreground), relativeLuminance(background)].sort(
    (a, b) => b - a,
  );
  return (light + 0.05) / (dark + 0.05);
}
