import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Power, Trash2 } from 'lucide-react';
import { PositionSettings } from './PositionSettings';
import { AppearanceSettings } from './AppearanceSettings';
import { HotkeyRecorder } from './HotkeyRecorder';
import { useSettingsStore } from '@/stores/settings.store';
import { useSnippetStore } from '@/stores/snippet.store';
import type { MaxSnippets } from '@shared/index';

const LIMITS: { value: MaxSnippets; label: string }[] = [
  { value: 500, label: '500' },
  { value: 1000, label: '1,000' },
  { value: 5000, label: '5,000' },
  { value: 0, label: 'Unlimited' },
];

export function SettingsView() {
  const error = useSettingsStore((s) => s.error);
  const saving = useSettingsStore((s) => s.saving);
  const settings = useSettingsStore((s) => s.settings);
  const hotkeyStatus = useSettingsStore((s) => s.hotkeyStatus);
  const update = useSettingsStore((s) => s.update);
  const setView = useSettingsStore((s) => s.setView);

  return (
    <div className="scroll-thin flex-1 overflow-y-auto px-4 py-3">
      <button
        type="button"
        onClick={() => setView('snippets')}
        className="mb-4 flex items-center gap-1.5 text-[12px] text-muted hover:text-ink"
      >
        <ArrowLeft size={13} />
        Back to snippets
      </button>

      {error && <p role="alert" className="mb-3 rounded border border-danger/50 p-2 text-xs text-danger">{error}</p>}
      <fieldset className="min-w-0" aria-busy={saving}>
      <AppearanceSettings />
      <PositionSettings />
      <Section title="General">
        <Row label="Start with Windows">
          <Switch
            label="Start with Windows"
            checked={settings.startWithWindows}
            onChange={(checked) => void update({ startWithWindows: checked })}
          />
        </Row>
      </Section>

      <Section title="Hotkeys">
        <Row
          label="Save clipboard"
          hint={hotkeyStatus.save ? undefined : 'In use by another app'}
        >
          <HotkeyRecorder
            value={settings.hotkeySave}
            available={hotkeyStatus.save}
            onChange={(accelerator) => void update({ hotkeySave: accelerator })}
          />
        </Row>
        <Row
          label="Open QuickClip"
          hint={hotkeyStatus.panel ? undefined : 'In use by another app'}
        >
          <HotkeyRecorder
            value={settings.hotkeyPanel}
            available={hotkeyStatus.panel}
            onChange={(accelerator) => void update({ hotkeyPanel: accelerator })}
          />
        </Row>
      </Section>

      <Section title="Behavior">
        <Row label="Close panel after copy">
          <Switch
            label="Close panel after copy"
            checked={settings.closePanelAfterCopy}
            onChange={(checked) => void update({ closePanelAfterCopy: checked })}
          />
        </Row>
      </Section>

      <Section title="Storage">
        <Row label="Clear all snippets" hint="Removes everything. This one cannot be undone.">
          <ClearAllButton />
        </Row>
        <Row label="Keep at most" hint="Oldest snippets are dropped past this number.">
          <div className="flex gap-1">
            {LIMITS.map((limit) => (
              <button
                key={limit.label}
                type="button"
                onClick={() => void update({ maxSnippets: limit.value })}
                className={`rounded-md border px-2 py-1 text-[11.5px] transition-colors ${
                  settings.maxSnippets === limit.value
                    ? 'border-accent/60 bg-accent/10 text-accent'
                    : 'border-hairline bg-raised text-muted hover:text-ink'
                }`}
              >
                {limit.label}
              </button>
            ))}
          </div>
        </Row>
      </Section>

      </fieldset>
      <div className="mt-6 border-t border-hairline/70 pt-4">
        <p className="text-[11.5px] leading-relaxed text-faint">
          Everything stays on this machine. QuickClip has no account, no sync and makes no
          network requests. Clipboard content is written only to the local database and is
          never logged.
        </p>
        <button
          type="button"
          onClick={() => void window.quickClip.quit()}
          className="mt-3 flex items-center gap-1.5 rounded-md border border-hairline px-2.5 py-1 text-[12px] text-muted hover:border-danger/50 hover:text-danger"
        >
          <Power size={13} />
          Quit QuickClip
        </button>
      </div>
    </div>
  );
}

/**
 * Deleting one snippet has an Undo; wiping the store does not, so this asks
 * twice instead — a second click within three seconds, no modal.
 */
function ClearAllButton() {
  const clearAll = useSnippetStore((s) => s.clearAll);
  const count = useSnippetStore((s) => s.totalCount);
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function handleClick() {
    if (timer.current) clearTimeout(timer.current);
    if (!armed) {
      setArmed(true);
      timer.current = setTimeout(() => setArmed(false), 3000);
      return;
    }
    setArmed(false);
    void clearAll();
  }

  return (
    <button
      type="button"
      disabled={count === 0}
      onClick={handleClick}
      onBlur={() => setArmed(false)}
      className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11.5px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        armed
          ? 'border-danger bg-danger/10 text-danger'
          : 'border-hairline bg-raised text-muted hover:border-danger/50 hover:text-danger'
      }`}
    >
      <Trash2 size={13} />
      {armed ? 'Click again to clear' : 'Clear all'}
    </button>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-5">
      <h2 className="mb-2 text-[12px] font-medium text-muted">{title}</h2>
      <div className="space-y-2.5">{children}</div>
    </section>
  );
}

function Row({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="pt-0.5">
        <p className="text-[12.5px] text-ink">{label}</p>
        {hint && <p className="mt-0.5 text-[11px] text-faint">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`h-[18px] w-[32px] rounded-full border transition-colors ${
        checked ? 'border-accent/60 bg-accent/70' : 'border-hairline bg-raised'
      }`}
    >
      <span
        className={`block h-[12px] w-[12px] rounded-full bg-ink transition-transform ${
          checked ? 'translate-x-[16px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  );
}
