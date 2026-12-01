import type { PanelPosition } from '../../src/types';

interface WorkArea { x: number; y: number; width: number; height: number }

/** Electron coordinates are logical pixels, including negative coordinates on secondary displays. */
export function panelBounds(area: WorkArea, position: PanelPosition | null = null) {
  const width = Math.min(420, area.width);
  const height = Math.round(area.height * 0.82);
  const x = position?.x ?? area.x + area.width - width - 20;
  const y = position?.y ?? area.y + Math.round((area.height - height) / 2);
  return {
    width, height,
    x: Math.round(Math.max(area.x, Math.min(x, area.x + area.width - width))),
    y: Math.round(Math.max(area.y, Math.min(y, area.y + area.height - height))),
  };
}
