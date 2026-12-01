import { useState } from 'react';
import { prettyAccelerator } from '@/utils/format';

interface Props {
  value: string;
  onChange: (accelerator: string) => void;
  available: boolean;
}

const MODIFIER_KEYS = new Set(['Control', 'Shift', 'Alt', 'Meta']);

/** Click, then press the combination you want. Requires at least one modifier. */
export function HotkeyRecorder({ value, onChange, available }: Props) {
  const [recording, setRecording] = useState(false);

  function handleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (!recording) return;
    event.preventDefault();
    event.stopPropagation();

    if (event.key === 'Escape') {
      setRecording(false);
      return;
    }
    if (MODIFIER_KEYS.has(event.key)) return;

    const parts: string[] = [];
    if (event.ctrlKey) parts.push('Control');
    if (event.shiftKey) parts.push('Shift');
    if (event.altKey) parts.push('Alt');
    if (event.metaKey) parts.push('Super');
    if (parts.length === 0) return;

    parts.push(normalizeKey(event.key, event.code));
    onChange(parts.join('+'));
    setRecording(false);
  }

  return (
    <button
      type="button"
      onClick={() => setRecording(true)}
      onBlur={() => setRecording(false)}
      onKeyDown={handleKeyDown}
      className={`min-w-[150px] rounded-md border px-2.5 py-1 text-right font-mono text-[11.5px] transition-colors ${
        recording
          ? 'border-accent bg-accent/10 text-accent'
          : available
            ? 'border-hairline bg-raised text-ink hover:border-accent/50'
            : 'border-danger/60 bg-danger/5 text-danger'
      }`}
    >
      {recording ? 'Press keys…' : prettyAccelerator(value)}
    </button>
  );
}

function normalizeKey(key: string, code: string): string {
  if (key === ' ' || code === 'Space') return 'Space';
  if (key.length === 1) return key.toUpperCase();
  if (/^F\d{1,2}$/.test(key)) return key;
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Key')) return code.slice(3);
  return key;
}
