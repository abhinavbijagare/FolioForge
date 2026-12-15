import type { CSSProperties } from "react";
import type { PortfolioDesign, TemplateId } from "./types";

export interface FontOption {
  key: string;
  label: string;
  css: string;
  google: string; // Google Fonts family query fragment
}

export const FONT_OPTIONS: FontOption[] = [
  { key: "inter", label: "Inter", css: '"Inter", system-ui, sans-serif', google: "Inter:wght@300;400;500;600;700;800" },
  { key: "manrope", label: "Manrope", css: '"Manrope", system-ui, sans-serif', google: "Manrope:wght@300;400;500;600;700;800" },
  { key: "jakarta", label: "Plus Jakarta Sans", css: '"Plus Jakarta Sans", system-ui, sans-serif', google: "Plus+Jakarta+Sans:wght@300;400;500;600;700;800" },
  { key: "space-grotesk", label: "Space Grotesk", css: '"Space Grotesk", system-ui, sans-serif', google: "Space+Grotesk:wght@300;400;500;600;700" },
  { key: "dm-sans", label: "DM Sans", css: '"DM Sans", system-ui, sans-serif', google: "DM+Sans:wght@300;400;500;600;700" },
  { key: "playfair", label: "Playfair Display", css: '"Playfair Display", Georgia, serif', google: "Playfair+Display:wght@400;500;600;700;800" },
  { key: "instrument-serif", label: "Instrument Serif", css: '"Instrument Serif", Georgia, serif', google: "Instrument+Serif" },
  { key: "source-serif", label: "Source Serif 4", css: '"Source Serif 4", Georgia, serif', google: "Source+Serif+4:wght@400;500;600;700" },
  { key: "jetbrains-mono", label: "JetBrains Mono", css: '"JetBrains Mono", ui-monospace, monospace', google: "JetBrains+Mono:wght@400;500;600;700" },
  { key: "ibm-plex-mono", label: "IBM Plex Mono", css: '"IBM Plex Mono", ui-monospace, monospace', google: "IBM+Plex+Mono:wght@400;500;600" },
];

export function fontCss(key: string): string {
  return (FONT_OPTIONS.find((f) => f.key === key) ?? FONT_OPTIONS[0]).css;
}

/** Google Fonts stylesheet URL for the fonts a design uses (or every font when `all`). */
export function googleFontsHref(design?: Pick<PortfolioDesign, "headingFont" | "bodyFont">): string {
  const keys = design ? new Set([design.headingFont, design.bodyFont]) : null;
  const families = FONT_OPTIONS.filter((f) => !keys || keys.has(f.key)).map((f) => `family=${f.google}`);
  return `https://fonts.googleapis.com/css2?${families.join("&")}&display=swap`;
}

export function designToStyle(design: PortfolioDesign): CSSProperties {
  const vars: Record<string, string | number> = {
    "--pf-heading-font": fontCss(design.headingFont),
    "--pf-body-font": fontCss(design.bodyFont),
    "--pf-h-scale": design.headingScale,
    "--pf-body-size": `${design.bodySize}px`,
    "--pf-h-weight": design.headingWeight,
    "--pf-b-weight": design.bodyWeight,
    "--pf-line": design.lineHeight,
    "--pf-tracking": `${design.letterSpacing}em`,
    "--pf-primary": design.colors.primary,
    "--pf-secondary": design.colors.secondary,
    "--pf-accent": design.colors.accent,
    "--pf-bg": design.colors.background,
    "--pf-text": design.colors.text,
    "--pf-surface": design.colors.surface,
    "--pf-border": design.colors.border,
    "--pf-width": `${design.contentWidth}px`,
    "--pf-space": `${design.sectionSpacing}px`,
    "--pf-radius": `${design.radius}px`,
  };
  return vars as CSSProperties;
}

const base = {
  headingScale: 1,
  bodySize: 16,
  headingWeight: 700,
  bodyWeight: 400,
  lineHeight: 1.65,
  letterSpacing: 0,
  contentWidth: 1080,
  sectionSpacing: 96,
  radius: 12,
  cardStyle: "outline" as const,
  navStyle: "bar" as const,
  heroLayout: "left" as const,
  projectGrid: "2" as const,
  imageStyle: "circle" as const,
};

export const TEMPLATE_DESIGNS: Record<TemplateId, PortfolioDesign> = {
  "developer-pro": {
    ...base,
    headingFont: "space-grotesk",
    bodyFont: "inter",
    headingScale: 1.05,
    letterSpacing: -0.01,
    radius: 10,
    heroLayout: "split",
    projectGrid: "2",
    imageStyle: "rounded",
    colors: { primary: "#58e6a9", secondary: "#8aa0b8", accent: "#f5b84b", background: "#0b0f14", text: "#e6edf3", surface: "#121922", border: "#1f2a37" },
  },
  minimal: {
    ...base,
    headingFont: "instrument-serif",
    bodyFont: "inter",
    headingWeight: 400,
    headingScale: 1.1,
    contentWidth: 720,
    sectionSpacing: 88,
    radius: 4,
    cardStyle: "flat",
    navStyle: "minimal",
    heroLayout: "left",
    projectGrid: "list",
    imageStyle: "circle",
    colors: { primary: "#1a1a1a", secondary: "#6b6b66", accent: "#b4451f", background: "#fbfaf7", text: "#1a1a1a", surface: "#f3f1eb", border: "#e4e1d8" },
  },
  corporate: {
    ...base,
    headingFont: "source-serif",
    bodyFont: "inter",
    headingWeight: 600,
    contentWidth: 1180,
    sectionSpacing: 64,
    radius: 6,
    cardStyle: "outline",
    heroLayout: "left",
    projectGrid: "2",
    imageStyle: "rounded",
    colors: { primary: "#12355b", secondary: "#51657d", accent: "#b8892b", background: "#ffffff", text: "#1b2430", surface: "#f4f6f9", border: "#dde3ea" },
  },
  executive: {
    ...base,
    headingFont: "source-serif",
    bodyFont: "inter",
    headingWeight: 600,
    contentWidth: 1180,
    sectionSpacing: 68,
    radius: 5,
    cardStyle: "outline",
    heroLayout: "left",
    projectGrid: "2",
    imageStyle: "rounded",
    colors: { primary: "#172d46", secondary: "#526477", accent: "#b38a4a", background: "#fbfaf7", text: "#202a35", surface: "#f1f3f5", border: "#d9dfe5" },
  },
  editorial: {
    ...base,
    headingFont: "instrument-serif",
    bodyFont: "inter",
    headingWeight: 400,
    headingScale: 1.12,
    contentWidth: 860,
    sectionSpacing: 82,
    radius: 3,
    cardStyle: "flat",
    navStyle: "minimal",
    heroLayout: "left",
    projectGrid: "list",
    imageStyle: "circle",
    colors: { primary: "#193e43", secondary: "#596763", accent: "#a47745", background: "#fbfaf6", text: "#202725", surface: "#f1efe8", border: "#dedbd1" },
  },
  bento: {
    ...base,
    headingFont: "manrope",
    bodyFont: "inter",
    headingWeight: 700,
    headingScale: 1.08,
    contentWidth: 1120,
    sectionSpacing: 76,
    radius: 20,
    cardStyle: "raised",
    heroLayout: "left",
    projectGrid: "2",
    imageStyle: "rounded",
    colors: { primary: "#192944", secondary: "#566780", accent: "#3569e8", background: "#f3f6fb", text: "#202b3c", surface: "#ffffff", border: "#dce4ef" },
  },
  studio: {
    ...base,
    headingFont: "space-grotesk",
    bodyFont: "dm-sans",
    headingWeight: 700,
    headingScale: 1.2,
    letterSpacing: -0.035,
    contentWidth: 1160,
    sectionSpacing: 104,
    radius: 16,
    cardStyle: "outline",
    heroLayout: "left",
    projectGrid: "2",
    imageStyle: "rounded",
    colors: { primary: "#f4f0e9", secondary: "#a6a4b4", accent: "#c5ff5a", background: "#15151d", text: "#f3f1f8", surface: "#20202b", border: "#383844" },
  },
  consultant: {
    ...base,
    headingFont: "source-serif",
    bodyFont: "dm-sans",
    headingWeight: 600,
    headingScale: 1.08,
    contentWidth: 1080,
    sectionSpacing: 80,
    radius: 14,
    cardStyle: "raised",
    heroLayout: "split",
    projectGrid: "2",
    imageStyle: "circle",
    colors: { primary: "#24463e", secondary: "#64766e", accent: "#c07a4b", background: "#f8f7f2", text: "#252d29", surface: "#ffffff", border: "#e1e3d9" },
  },
  creative: {
    ...base,
    headingFont: "playfair",
    bodyFont: "dm-sans",
    headingScale: 1.2,
    headingWeight: 800,
    letterSpacing: -0.02,
    radius: 24,
    cardStyle: "flat",
    heroLayout: "center",
    projectGrid: "2",
    imageStyle: "rounded",
    colors: { primary: "#16130f", secondary: "#5c5346", accent: "#ff5a36", background: "#f6efe3", text: "#16130f", surface: "#ffe9b8", border: "#16130f" },
  },
  student: {
    ...base,
    headingFont: "jakarta",
    bodyFont: "jakarta",
    headingWeight: 700,
    radius: 16,
    cardStyle: "raised",
    heroLayout: "split",
    projectGrid: "3",
    imageStyle: "circle",
    colors: { primary: "#0f766e", secondary: "#475569", accent: "#f59e0b", background: "#f8fafc", text: "#0f172a", surface: "#ffffff", border: "#e2e8f0" },
  },
  freelancer: {
    ...base,
    headingFont: "manrope",
    bodyFont: "manrope",
    headingWeight: 800,
    letterSpacing: -0.02,
    radius: 18,
    cardStyle: "raised",
    heroLayout: "left",
    projectGrid: "2",
    imageStyle: "rounded",
    colors: { primary: "#1d1d1f", secondary: "#5f6368", accent: "#e8552d", background: "#ffffff", text: "#1d1d1f", surface: "#f5f3ef", border: "#e7e2d9" },
  },
};

/** WCAG contrast ratio between two hex colours (returns 1 when either is not a valid hex). */
export function contrastRatio(fg: string, bg: string): number {
  const lum = (hex: string): number | null => {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
    if (!m) return null;
    const n = parseInt(m[1], 16);
    const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const a = lum(fg);
  const b = lum(bg);
  if (a === null || b === null) return 1;
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}
