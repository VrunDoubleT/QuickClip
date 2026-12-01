const PREVIEW_LINES = 6;

export interface Preview {
  text: string;
  truncated: boolean;
  hiddenLines: number;
}

/** Preview only. Copying always uses the full original content. */
export function previewOf(content: string, expanded: boolean): Preview {
  const lines = content.split('\n');
  if (expanded || lines.length <= PREVIEW_LINES) {
    return { text: content, truncated: false, hiddenLines: 0 };
  }
  return {
    text: lines.slice(0, PREVIEW_LINES).join('\n'),
    truncated: true,
    hiddenLines: lines.length - PREVIEW_LINES,
  };
}

/** A rough guess used only to pick a font: monospace for code, sans for prose. */
export function looksLikeCode(content: string): boolean {
  const sample = content.slice(0, 400);
  if (/\n/.test(sample.trim())) return true;
  return /[{}();=<>$|/\\]|^\s*(npm|git|docker|kubectl|dotnet|yarn|pnpm|curl|SELECT|INSERT|UPDATE|DELETE)\b/i.test(
    sample,
  );
}

export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function prettyAccelerator(accelerator: string): string {
  return accelerator
    .split('+')
    .map((part) => (part === 'Control' ? 'Ctrl' : part))
    .join(' + ');
}
