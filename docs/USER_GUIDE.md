# QuickClip user guide

QuickClip saves text you choose from your clipboard and lets you copy it back later. It runs in the Windows system tray and stores snippets and settings locally. You do not need Node.js or developer tools to use a released executable.

## Download and start

Open this repository's **Releases** section and choose a published release. Download one of these files under **Assets**:

| Download | Choose this when |
| --- | --- |
| `QuickClip Setup <version>.exe` | You want a normal Windows installation and Start Menu shortcut. |
| `QuickClip-Portable.exe` | You want to run the app without installing it. |

QuickClip targets Windows 10 and 11, x64. The automatic Source code archives are for developers, not the installer.

For Setup, run the installer, choose the installation directory and launch QuickClip from the Start Menu. For Portable, put the executable in a folder you can write to, then run it. Do not send your personal `QuickClip-Data/` folder to other users.

The app starts in the background. Look for its icon near the taskbar clock, including inside the hidden-icons area. Press `Ctrl + Shift + Space` to open the panel, or click the tray icon. Closing or hiding the panel keeps QuickClip running.

## Save and copy text

1. Select text in another app and copy it with `Ctrl + C`.
2. Press `Ctrl + Shift + S` to save the clipboard text.
3. Press `Ctrl + Shift + Space` to open QuickClip.
4. Click a saved snippet, or select it with the arrow keys and press Enter.
5. Return to your target app and paste with `Ctrl + V`.

Saving is manual: QuickClip does not automatically record everything you copy. Empty or whitespace-only text is ignored. Saving identical text again moves the existing entry to the top. QuickClip stores plain text, not images or formatted documents.

Long snippets show a preview of six lines. Choose Show more lines to expand one. Copying always uses the complete saved text.

## Search and keyboard controls

Type in Search snippets to filter saved text.

| Key | Action |
| --- | --- |
| `Ctrl + Shift + S` | Save the current clipboard from another app. |
| `Ctrl + Shift + Space` | Show or hide QuickClip. |
| Up / Down | Select a snippet. |
| Enter | Copy the selected snippet. |
| `Ctrl + F` | Switch to the snippet view and focus search. |
| Escape | Return from Settings, clear the current search, or hide the panel when neither applies. |

Use a snippet's trash button to delete it. The toast offers Undo for five seconds. Settings → Storage → Clear all requires a second click within three seconds and cannot be undone.

The Delete key can also remove the selected snippet; use the trash button if you want an explicit delete action while editing a search query.

## Choose colors or an image

Open the gear icon → **Appearance**.

**Color background** offers Midnight, Light, Ocean, Amethyst, Slate and Charcoal. Select a preset or choose your own background and text colors. A warning appears when the chosen colors have low contrast.

**Image background** lets you choose a PNG, JPEG, WebP or BMP file up to 20 MB. Images are centered and scaled to fill the panel without stretching; edges may be cropped. Use Image opacity to change how strongly the image appears, and Text color to control the foreground. An opacity of 0% hides the image. Base color remains behind the image.

The imported image is saved locally with your settings; moving the original file does not break the background. The same background covers the snippet and Settings views.

## Place and lock the panel

Open **Settings → Panel position**.

To keep QuickClip on the left:

1. Enable **Allow movement**.
2. Drag the QuickClip title bar to the left side of your screen.
3. Click **Fix at current position**.

Fixing saves that location, keeps it for reopening and restarting, and disables movement. The hotkey and tray reopen the panel in the same place. To change it later, enable movement again.

While movement is enabled:

- **Keep position when reopening** controls whether the hotkey and tray reuse the last dragged location during the current session.
- **Save position after quitting** controls whether the first opening of the next session restores the last dragged location. Turning it off clears the saved position for future sessions.

**Reset to default position** clears the saved location, locks movement and restores the original right-edge placement near the cursor's display. If a saved display is disconnected, reopening constrains the panel to an available display.

## Other settings

- **Start with Windows:** start QuickClip in the background at Windows login.
- **Hotkeys:** click a shortcut field, then press a combination containing a modifier such as Ctrl, Shift or Alt. An unavailable shortcut is marked in Settings.
- **Close panel after copy:** hide the panel after successfully copying a snippet.
- **Keep at most:** store 500, 1,000, 5,000 snippets or Unlimited. Oldest entries are removed when the selected limit is exceeded; reducing the limit trims existing entries immediately.

Settings save automatically. If saving fails, an error appears; resolve the storage problem and retry the change.

## Data, backup and updates

Installed copies store `quickclip.db` in Electron's user-data directory, normally under `%APPDATA%`. Portable copies store it in `QuickClip-Data/` beside the executable. Settings and imported background images are stored with that database.

QuickClip makes no network requests and has no cloud sync or account. The SQLite database is not encrypted, so avoid saving secrets on a shared or untrusted computer.

For a backup, quit QuickClip from its tray menu, then copy its entire data folder to a safe place. Quit before restoring a backup as well. Installed and portable copies use different data locations; switching builds does not automatically move your snippets.

There is no automatic updater. Download a newer release, quit the running app and install the new Setup build, or replace the portable executable while keeping its `QuickClip-Data/` folder. Keep a backup before updating.

## Quit and troubleshoot

Right-click the tray icon and choose Quit, or use Settings → Quit QuickClip. Hiding the panel does not quit.

If no panel appears, check the tray icon and try Open QuickClip from its menu. If a global shortcut is unavailable, choose another in Settings. If another QuickClip instance is running, quit it before testing a different build.

For storage errors, check that the data directory is writable. Move Portable to a writable folder if necessary. To report a problem, include the app version, Windows version, build type (Setup or Portable) and steps to reproduce it. Do not post clipboard contents or your database publicly.
