import type { Settings } from '../types';

export const THEME_PRESETS = [
  { name: 'Midnight', backgroundColor: '#0E0F13', textColor: '#E6E8EE' },
  { name: 'Light', backgroundColor: '#FFFFFF', textColor: '#1F2937' },
  { name: 'Ocean', backgroundColor: '#102538', textColor: '#E0F2FE' },
  { name: 'Amethyst', backgroundColor: '#292338', textColor: '#F1EDF8' },
  { name: 'Slate', backgroundColor: '#334155', textColor: '#F8FAFC' },
  { name: 'Charcoal', backgroundColor: '#24272E', textColor: '#F3F4F6' },
];
const rgb = (hex: string) => [1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16));
export function themeVariables(settings: Settings): Record<string, string> {
  const bg = rgb(settings.backgroundColor);
  const fg = rgb(settings.textColor);
  const light = (bg[0]! * 299 + bg[1]! * 587 + bg[2]! * 114) / 1000 > 150;
  const mix = (weight: number) => bg.map((c, i) => Math.round(c * (1 - weight) + fg[i]! * weight)).join(' ');
  return {
    '--base': bg.join(' '), '--ink': fg.join(' '),
    '--surface': mix(0.04), '--raised': mix(0.08), '--hairline': mix(0.22),
    '--muted': mix(0.9), '--faint': mix(0.78),
    '--accent': light ? '49 77 191' : '153 176 255',
    '--danger': light ? '176 35 48' : '255 145 145',
    colorScheme: light ? 'light' : 'dark',
  };
}
export function contrastRatio(background: string, foreground: string): number {
  const lum = (hex: string) => rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i]!, 0);
  const a = lum(background), b = lum(foreground);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
