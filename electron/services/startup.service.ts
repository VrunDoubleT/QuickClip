import { app } from 'electron';

/**
 * "Start with Windows" via the standard login-item registry entry.
 * `--hidden` tells main.ts not to pop the panel on a startup launch.
 */
class StartupService {
  apply(enabled: boolean): void {
    if (process.platform !== 'win32') return;
    app.setLoginItemSettings({
      openAtLogin: enabled,
      openAsHidden: true,
      args: ['--hidden'],
    });
  }

  isEnabled(): boolean {
    if (process.platform !== 'win32') return false;
    return app.getLoginItemSettings({ args: ['--hidden'] }).openAtLogin;
  }

  /** True when Windows (or the login item) launched us in the background. */
  static launchedHidden(): boolean {
    return (
      process.argv.includes('--hidden') ||
      app.getLoginItemSettings().wasOpenedAtLogin === true
    );
  }
}

export const startupService = new StartupService();
export const launchedHidden = StartupService.launchedHidden;
