# Publish QuickClip on GitHub

This guide takes you from the project folder to a GitHub Release containing Windows downloads. Keep source code in the repository and attach the installer and portable executable to Releases. Friends can then download and run QuickClip without installing Node.js.

All commands in this guide use PowerShell. The current project version is `1.0.0`, so the first release tag is `v1.0.0`.

## 1. Create an empty GitHub repository

1. Sign in to GitHub and create a new repository named `QuickClip`.
2. Choose **Public** if you want friends to download without repository invitations.
3. Leave the options to create a README, license and `.gitignore` unchecked; this project includes those files.
4. Copy the HTTPS repository URL shown by GitHub.

In the commands below, replace `YOUR_USERNAME` with your GitHub username. If you choose a different repository name, replace `QuickClip` in the URL too.

## 2. Upload the source code

Install [Git for Windows](https://git-scm.com/downloads/win), then open PowerShell in your actual project directory. For example:

```powershell
Set-Location 'C:\Projects\QuickClip'
git --version
```

For a new local repository:

```powershell
git init
git branch -M main
```

If the project is already a Git repository, inspect `git status` and `git remote -v` first. Keep its existing history and remote; do not initialize another repository or force-push over it.

Check the commit identity:

```powershell
git config user.name
git config user.email
```

If either is empty, configure it for this repository. Replace both example values; you can use the private commit email from your GitHub email settings:

```powershell
git config user.name 'YOUR_NAME'
git config user.email 'YOUR_GITHUB_COMMIT_EMAIL'
```

Stage the project files explicitly:

```powershell
git add .gitignore README.md LICENSE package.json package-lock.json electron-builder.yml vite.config.ts tsconfig.json tailwind.config.js postcss.config.js index.html
git add src electron build tests scripts docs .github
git status --short
git diff --cached --stat
git diff --cached --name-only
```

The `build/` directory contains the app icons and belongs in Git. `dist-release/` contains generated installers and does not belong in Git. Verify that staged files contain no clipboard databases, imported personal images, credentials, signing certificates or generated executables. The included `.gitignore` excludes the known output and data paths. Existing tracked files are not automatically untracked by `.gitignore`.

Commit and connect your empty repository:

```powershell
git commit -m "Prepare QuickClip 1.0.0 for release"
git remote add origin https://github.com/YOUR_USERNAME/QuickClip.git
git push -u origin main
```

Complete GitHub authentication if prompted. If `origin` already exists, inspect it with `git remote -v`; use the correct existing remote rather than adding it again. If GitHub rejects the push because the remote already has commits, reconcile those changes before pushing; do not use `--force`.

Open the repository in your browser and check that README, source code, `docs/` and `.github/workflows/build-windows.yml` are present.

## 3. Tag the exact version to build

Make sure the intended release changes have been committed and pushed. Verify the version:

```powershell
node -p "require('./package.json').version"
```

If Node.js is not installed locally, open `package.json` and read its `version` field instead. For `1.0.0`:

```powershell
git tag -a v1.0.0 -m "QuickClip 1.0.0"
git push origin v1.0.0
```

The tag triggers **Build Windows**. It builds the tagged source on a Windows runner, installs dependencies with `npm ci`, runs regression tests, checks TypeScript, bundles the app, packages both executables and generates their SHA-256 checksums. A tag that does not match `package.json` fails before packaging.

Do not move an already published version tag. Use a new version for subsequent changes.

## 4. Download the Windows build from Actions

1. Open your repository's **Actions** tab.
2. Select **Build Windows** and the run for `v1.0.0`.
3. Wait until the job succeeds. If it fails, open the failed step and resolve the error before continuing.
4. On the run's summary page, download the artifact named **QuickClip-1.0.0-windows-x64**.
5. Extract its ZIP file on Windows.

The artifact should contain exactly:

| File | Purpose |
| --- | --- |
| `QuickClip Setup 1.0.0.exe` | Windows x64 installer |
| `QuickClip-Portable.exe` | Windows x64 app that runs without installation |
| `SHA256SUMS.txt` | SHA-256 hashes for the two executables |

Only these files are uploaded by the workflow. Your local `QuickClip-Data/` directory is not included. The workflow retains artifacts for 30 days; attach the files to Releases for distribution to friends.

To build a trial without creating a tag, choose **Actions → Build Windows → Run workflow**, select a branch and start the run. The workflow file must be on the default branch for manual runs to be available. A trial build should not be published under an unrelated tag. See [GitHub's manual workflow instructions](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).

The workflow creates downloadable build artifacts only. It does not publish a release or require a personal access token or signing certificate.

## 5. Alternative: build locally on Windows

Skip this section if you use the Actions build. Use Windows 10 or 11 x64, Git and Node.js **22.13 or newer in the 22.x series**. Internet access is needed to install dependencies and download packaging tools. If a native prebuilt module is unavailable, install Visual Studio Build Tools with **Desktop development with C++** and Python 3.

Close any running development or portable instance before building. In the directory for the tagged source:

```powershell
node --version
npm --version
npm ci
npm run dist
```

`npm ci` installs the locked dependencies and runs the native Electron dependency rebuild. It replaces `node_modules`; do not copy that directory between Windows and Linux. `npm run dist` runs tests, creates production bundles, packages Windows executables and writes checksums. It explicitly disables automatic publishing.

The three files from section 4 are generated in `dist-release/`. Upload only files from a successful build of the intended source version. Executables left there by an earlier build do not contain new code merely because `npm run dev` or `npm run build` was run.

## 6. Run the Windows release check

Test the actual packaged executables before sharing. Running the development app does not replace this step.

- [ ] Quit other QuickClip instances using the tray menu.
- [ ] Install the Setup build and confirm the tray icon appears.
- [ ] Open the panel with `Ctrl + Shift + Space`.
- [ ] Copy sample text, save with `Ctrl + Shift + S`, then select it in QuickClip and paste it into Notepad. Confirm line breaks are preserved.
- [ ] Save the same text twice and confirm there is one entry at the top.
- [ ] Check search, delete, Undo and clearing sample snippets.
- [ ] Try all six themes, custom text/background colors, and an imported image with different opacity values.
- [ ] Enable movement, drag the panel left and reopen with the hotkey.
- [ ] Test both position memory switches, then fix the position and confirm dragging is disabled.
- [ ] Quit and reopen. Confirm saved snippets, appearance and the fixed position remain.
- [ ] Reset the position and confirm the default right-edge behavior returns.
- [ ] Try a different hotkey and verify it works.
- [ ] If using multiple displays, disconnect the display holding the panel and confirm reopening brings it into view.
- [ ] Enable Start with Windows and verify it after signing out and in; disable it again if you do not want it enabled.
- [ ] Quit the installed app, run the portable executable in a writable folder and confirm it creates `QuickClip-Data/` beside itself.
- [ ] If practical, test on another Windows x64 computer without Node.js installed.

These builds are unsigned unless you configure Windows code signing separately. Windows may show an unrecognized-publisher or reputation prompt. Confirm the download source and checksums; do not disable Windows security tools to distribute the app.

For example, calculate the portable download's hash in PowerShell and compare it with the matching line in `SHA256SUMS.txt`:

```powershell
Get-FileHash '.\QuickClip-Portable.exe' -Algorithm SHA256
```

Matching hashes confirm the download matches the listed file; they do not establish publisher identity or code-signing trust.

## 7. Publish the release

1. Open **Releases → Draft a new release** in the repository.
2. Select the existing **v1.0.0** tag built and tested above.
3. Set the title to **QuickClip 1.0.0**.
4. Copy the release description from [the release notes template](RELEASE_NOTES_1.0.0.md). Update it if your tested version differs.
5. Attach the two `.exe` files and `SHA256SUMS.txt` from the same successful build.
6. Save a draft until the Windows checks pass.
7. Publish the release when the downloads and description are ready.

Friends should download the Setup or Portable file from **Assets**. GitHub's automatic **Source code (zip)** and **Source code (tar.gz)** downloads contain source, not a ready-to-run application. See [GitHub's release instructions](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository).

Share your repository's release page:

```text
https://github.com/YOUR_USERNAME/QuickClip/releases/latest
```

After the first release is published, add that real URL near the top of README. Until then, README directs readers to the repository's Releases section without promising an available download.

## 8. Publish the next version

For example, to release `1.0.1`, start on the development branch with the intended changes committed:

```powershell
npm version 1.0.1 --no-git-tag-version
```

This updates `package.json` and `package-lock.json`. Update version-specific documentation and write release notes for the changes. Then:

```powershell
git add package.json package-lock.json README.md docs
git commit -m "Release QuickClip 1.0.1"
git push origin main
git tag -a v1.0.1 -m "QuickClip 1.0.1"
git push origin v1.0.1
```

Repeat the build download, Windows checks and publication steps for that tag. QuickClip currently has no automatic updater, so users download and install each new release themselves.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| No Run workflow button | Push the workflow to the default branch and check Actions is enabled in the repository. |
| Tag/version mismatch | The tag must be `v` followed by the exact `package.json` version. |
| `npm ci` fails | Check the install log, network access and agreement between `package.json` and `package-lock.json`. Do not delete the lockfile as a first step. |
| Native module or ABI error | Run `npm ci` on Windows with the recommended Node version. It rebuilds `better-sqlite3` for Electron. Install native build tools if required. |
| Setup or Portable fails to build | Read the packaging log. Check tool downloads, writable output folders and that no old portable build is still running. |
| No window after launch | QuickClip starts in the tray. Use its icon or `Ctrl + Shift + Space`. |
| App opens but the shortcut fails | Another app may own the hotkey. Open Settings from the tray and record a different combination. |
| Theme or position changes are missing | Quit the old instance and test a freshly packaged executable, not an earlier file from `dist-release/`. |
| Portable data cannot be saved | Move the portable executable to a writable folder. Keep `QuickClip-Data/` beside it. |

For download and usage instructions to share with friends, see [the user guide](USER_GUIDE.md).
