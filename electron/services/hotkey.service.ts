import { globalShortcut, Notification } from 'electron';
import type { HotkeyStatus, Settings } from '../../src/types';

interface HotkeyHandlers {
  onSave: () => void;
  onTogglePanel: () => void;
}

/**
 * Registers the two global shortcuts. A shortcut already owned by another app
 * fails silently in Electron, so we check the result and surface a notification
 * instead of leaving the user wondering why nothing happens.
 */
class HotkeyService {
  private status: HotkeyStatus = { save: false, panel: false };
  private handlers: HotkeyHandlers | null = null;

  register(settings: Settings, handlers: HotkeyHandlers): HotkeyStatus {
    this.handlers = handlers;
    globalShortcut.unregisterAll();

    this.status = {
      save: this.tryRegister(settings.hotkeySave, handlers.onSave),
      panel: this.tryRegister(settings.hotkeyPanel, handlers.onTogglePanel),
    };

    const unavailable: string[] = [];
    if (!this.status.save) unavailable.push(pretty(settings.hotkeySave));
    if (!this.status.panel) unavailable.push(pretty(settings.hotkeyPanel));

    if (unavailable.length > 0 && Notification.isSupported()) {
      new Notification({
        title: 'QuickClip hotkey is unavailable',
        body: `${unavailable.join(' and ')} ${
          unavailable.length > 1 ? 'are' : 'is'
        } in use by another app. Pick a different shortcut in Settings.`,
      }).show();
    }

    return this.status;
  }

  reregister(settings: Settings): HotkeyStatus {
    if (!this.handlers) return this.status;
    return this.register(settings, this.handlers);
  }

  getStatus(): HotkeyStatus {
    return this.status;
  }

  unregisterAll(): void {
    globalShortcut.unregisterAll();
  }

  private tryRegister(accelerator: string, callback: () => void): boolean {
    try {
      return globalShortcut.register(accelerator, callback) && globalShortcut.isRegistered(accelerator);
    } catch {
      return false;
    }
  }
}

function pretty(accelerator: string): string {
  return accelerator.replace(/\+/g, ' + ').replace('Control', 'Ctrl');
}

export const hotkeyService = new HotkeyService();
