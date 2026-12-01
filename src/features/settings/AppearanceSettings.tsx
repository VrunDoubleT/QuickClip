import { useState } from 'react';
import { ImagePlus, Palette } from 'lucide-react';
import { useSettingsStore } from '@/stores/settings.store';
import { contrastRatio, THEME_PRESETS } from '@/utils/theme';

export function AppearanceSettings() {
  const settings = useSettingsStore((s) => s.settings);
  const update = useSettingsStore((s) => s.update);
  const [choosing, setChoosing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function chooseImage() {
    setChoosing(true);
    setError(null);
    try {
      const result = await window.quickClip.chooseBackgroundImage();
      if (!result.ok) setError(result.error);
      else if (result.data) await update({ backgroundImage: result.data, themeMode: 'image' });
    } catch { setError('Could not open the image picker. Please try again.'); }
    finally { setChoosing(false); }
  }

  return (
    <section className="mb-6 space-y-3" aria-labelledby="appearance-title">
      <h2 id="appearance-title" className="text-[12px] font-medium text-muted">Appearance</h2>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Background mode">
        {(['color', 'image'] as const).map((mode) => (
          <button key={mode} type="button" aria-pressed={settings.themeMode === mode}
            onClick={() => void update({ themeMode: mode })}
            className={`flex items-center justify-center gap-2 rounded-md border p-2 text-xs ${settings.themeMode === mode ? 'border-accent bg-accent/10 text-accent' : 'border-hairline bg-raised text-ink'}`}>
            {mode === 'color' ? <Palette size={14} /> : <ImagePlus size={14} />}
            {mode === 'color' ? 'Color background' : 'Image background'}
          </button>
        ))}
      </div>
      {settings.themeMode === 'color' && (
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Theme presets">
          {THEME_PRESETS.map((preset) => (
            <button type="button" key={preset.name}
              aria-pressed={settings.backgroundColor === preset.backgroundColor && settings.textColor === preset.textColor}
              onClick={() => void update({ backgroundColor: preset.backgroundColor, textColor: preset.textColor })}
              style={{ backgroundColor: preset.backgroundColor, color: preset.textColor }}
              className="rounded-md border border-hairline px-2 py-3 text-xs aria-pressed:ring-2 aria-pressed:ring-accent">
              {preset.name}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <ColorField label={settings.themeMode === 'image' ? 'Base color' : 'Background color'} value={settings.backgroundColor} onChange={(backgroundColor) => void update({ backgroundColor })} />
        <ColorField label="Text color" value={settings.textColor} onChange={(textColor) => void update({ textColor })} />
      </div>
      {settings.themeMode === 'image' && (
        <div className="space-y-3">
          <button type="button" disabled={choosing} onClick={() => void chooseImage()}
            className="flex w-full items-center justify-center gap-2 rounded-md border border-hairline bg-raised px-3 py-2 text-xs">
            <ImagePlus size={15} />{choosing ? 'Choosing image…' : settings.backgroundImage ? 'Change image' : 'Choose image'}
          </button>
          {settings.backgroundImage && <div className="relative h-28 overflow-hidden rounded-md border border-hairline bg-base">
            <img src={settings.backgroundImage} alt="Background preview" className="h-full w-full object-cover object-center" style={{ opacity: settings.imageOpacity }} />
            <span className="absolute inset-0 flex items-center justify-center text-sm font-medium text-ink">QuickClip · Sample text</span>
          </div>}
          <label className="block text-xs">Image opacity · {Math.round(settings.imageOpacity * 100)}%
            <input aria-label="Image opacity" type="range" min="0" max="100" value={Math.round(settings.imageOpacity * 100)}
              onChange={(event) => void update({ imageOpacity: Number(event.target.value) / 100 })} className="mt-2 w-full accent-accent" />
          </label>
          <p className="text-[11px] leading-relaxed text-muted">Centered and scaled to fill the panel without stretching. Edges may be cropped. Lower opacity makes the image more subtle.</p>
          {settings.backgroundImage && <button type="button" onClick={() => void update({ backgroundImage: '' })} className="text-xs text-danger underline">Remove image</button>}
        </div>
      )}
      {contrastRatio(settings.backgroundColor, settings.textColor) < 4.5 && <p role="status" className="text-xs text-danger">Text and base colors have low contrast. Choose a lighter or darker text color for readability.</p>}
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </section>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="block space-y-1.5 text-xs text-muted">
    <span>{label}</span>
    <span className="flex items-center gap-2 rounded-md border border-hairline bg-raised p-1.5">
      <input type="color" aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} className="h-7 w-8 cursor-pointer border-0 bg-transparent" />
      <span className="font-mono text-[11px] text-ink">{value.toUpperCase()}</span>
    </span>
  </label>;
}
