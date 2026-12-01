import { LockKeyhole, Move, RotateCcw } from 'lucide-react';
import { useSettingsStore } from '@/stores/settings.store';
import { prettyAccelerator } from '@/utils/format';

export function PositionSettings() {
  const settings = useSettingsStore((s) => s.settings);
  const update = useSettingsStore((s) => s.update);
  const positionAction = useSettingsStore((s) => s.positionAction);
  const saving = useSettingsStore((s) => s.saving);
  const fixed = !settings.allowPanelMove && settings.panelPosition !== null;

  return (
    <section className="mb-6 space-y-3" aria-labelledby="position-title">
      <h2 id="position-title" className="flex items-center gap-2 text-[12px] font-medium text-muted">
        <Move size={14} aria-hidden="true" />Panel position
      </h2>
      <label className="flex cursor-pointer items-start gap-2 rounded-md border border-hairline bg-raised p-2.5">
        <input type="checkbox" checked={settings.allowPanelMove} disabled={saving}
          onChange={(event) => void update({ allowPanelMove: event.target.checked })} className="mt-0.5 accent-accent" />
        <span className="text-xs text-ink">Allow movement
          <span className="mt-1 block text-[11px] leading-relaxed text-muted">Drag the QuickClip title bar to choose a position.</span>
        </span>
      </label>
      {settings.allowPanelMove && (
        <div className="space-y-3 border-l border-hairline pl-3">
          <label className="flex cursor-pointer items-start gap-2 text-xs">
            <input type="checkbox" checked={settings.rememberPanelPosition} disabled={saving}
              onChange={(event) => void update({ rememberPanelPosition: event.target.checked })} className="mt-0.5 accent-accent" />
            <span>Keep position when reopening
              <span className="mt-1 block text-[11px] leading-relaxed text-muted">{prettyAccelerator(settings.hotkeyPanel)} and the tray reopen here. Turn off to reopen on the right.</span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-2 text-xs">
            <input type="checkbox" checked={settings.persistPanelPosition} disabled={saving}
              onChange={(event) => void update({ persistPanelPosition: event.target.checked })} className="mt-0.5 accent-accent" />
            <span>Save position after quitting
              <span className="mt-1 block text-[11px] leading-relaxed text-muted">Restore the last dragged position on the first opening after starting QuickClip again.</span>
            </span>
          </label>
        </div>
      )}
      <button type="button" disabled={saving} onClick={() => void positionAction('fix')}
        className="flex w-full items-center justify-center gap-2 rounded-md border border-accent/50 bg-accent/10 px-3 py-2 text-xs text-accent disabled:opacity-50">
        <LockKeyhole size={14} aria-hidden="true" />Fix at current position
      </button>
      <p className="text-[11px] leading-relaxed text-muted">
        {fixed
          ? 'Position fixed. Reopening and restarting always use this location. Enable movement to change it.'
          : 'For a fixed position on the left: enable movement, drag left, then fix here. This saves the position for both reopening and restarting, and locks movement.'}
      </p>
      <button type="button" disabled={saving} onClick={() => void positionAction('reset')}
        className="flex w-full items-center justify-center gap-2 rounded-md border border-hairline bg-raised px-3 py-2 text-xs text-ink disabled:opacity-50">
        <RotateCcw size={14} aria-hidden="true" />Reset to default position
      </button>
      <p className="text-[11px] leading-relaxed text-muted">Reset clears the saved position, locks movement and restores the default right edge of the screen near your cursor.</p>
    </section>
  );
}
