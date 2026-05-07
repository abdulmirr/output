# Output Desktop (macOS)

The macOS desktop app for [Output](../). Two surfaces in one app:

- **Main window** — the full Output web app (the same `/output`, `/week`, `/habits`, `/tasks` you use in your browser), running locally inside an Electron `BrowserWindow` with a dock icon. The Next.js server is bundled as a standalone child process and started on launch.
- **Menu bar tray** — quick-add popups for starting a work block or adding a task from anywhere on macOS, plus global hotkeys.

## What's in the menu

```
●  Output
   ─────────────
   Start work block       ⌘⇧O
   Add task               ⌘⇧U
   ─────────────
   Sign in… / Sign out
   Open Output            ← focuses the main window
   Preferences…           ⌘,
   Quit Output            ⌘Q
```

- **Click the menu bar icon** to open the dropdown.
- **Press the global hotkey** to summon either popup directly, no matter what app you're in. Press it again to dismiss.
- **Esc** closes any popup.
- **Preferences** lets you remap both global hotkeys.

> **Replacing the older `com.outputapp.desktop` install.** An earlier prototype shipped a separate menu-bar-only app with bundle ID `com.builtbyabdul.output` plus a window-wrapper app with bundle ID `com.outputapp.desktop`. They're now merged into this single app under `com.builtbyabdul.output`. If you have both installed, drag both `Output.app`s to the Trash and reinstall this one.

## Setup (development)

In one terminal — start the Next.js dev server at the repo root:

```bash
cd ..
npm run dev    # serves the web app at http://localhost:3000
```

In another — start the Electron shell:

```bash
cd electron
npm install
cp .env.example .env.local
# fill .env.local with the same values your web app uses (../.env.local)
npm run dev
```

The main window loads `http://localhost:3000`, and a "●" appears in your menu bar. macOS will prompt you to grant Accessibility permission the first time global shortcuts are registered — approve it.

> **Note:** the npm scripts prefix every Electron invocation with `ELECTRON_RUN_AS_NODE=` because that env var is set in the user's shell profile (used for unrelated tooling). When set globally, it forces the Electron binary into Node-only mode and `require('electron')` returns a path string instead of the API. The unset is per-command — your shell stays unchanged.

### Environment variables

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

Same Supabase project as the web app. RLS gates everything to your own user, so the anon key is safe to ship inside the binary.

## Sign-in

First launch shows "Sign in…" in the menu. Pick it, enter the same email/password you use on the web. The session is encrypted with Electron's `safeStorage` (macOS Keychain-backed) and persists across launches — you sign in once.

## Hotkeys

- **Defaults**: `⌘⇧O` (start work block), `⌘⇧U` (add task)
- **Customize**: `Preferences…` → click a shortcut → press the new combination → it saves and re-registers immediately
- **Reset**: a button restores the defaults

If a chosen combination is already taken by another app, you'll see "Could not register…" and the previous binding stays.

## Build a `.dmg`

The desktop app bundles the Next.js standalone server, so a build is two steps — build the web first, then the Electron shell:

```bash
# from the repo root
npm run build:desktop          # builds Next + copies standalone into electron/resources/next-server

# then
cd electron
npm run build:mac
# release/Output-0.1.0-arm64.dmg
# release/Output-0.1.0-x64.dmg
```

Code signing / notarization isn't wired yet — to ship to others you'll need an Apple Developer ID and to fill in `electron-builder.yml`'s mac entitlements + provide a `build/entitlements.mac.plist`.

## How it talks to your data

There are two surfaces and they're authenticated independently (for now — see "Future"):

- **Main window** — runs the Next.js app via the bundled standalone server. Auth is the normal Supabase SSR cookie flow that the web app already uses; signup + onboarding work here.
- **Menu bar popups** — don't go through Server Actions. The main process holds its own authenticated Supabase JS client and writes directly to the same tables (`work_blocks`, `tasks`, `task_folders`). Validation mirrors the Server Actions one-for-one (same length caps, same shape).
  - **Start work block** → inserts a row with `status = 'active'`, `end_time = null`. Complete it from the web app's overlay.
  - **Add task** → inserts into the user's default `Inbox` folder, identical to what the web app does.

This split is deliberate: the Next.js Server Actions live in the request lifecycle (cookies, `revalidatePath`), and reusing them from popups would mean piping every quick-add through the local Next server. Going direct keeps the popups snappy and offline-tolerant once signed in.

## Project layout

```
electron/
├── src/
│   ├── main/                  # Electron main process
│   │   ├── index.ts           # Lifecycle, single-instance lock, boot main window + tray
│   │   ├── main-window.ts     # Main BrowserWindow that loads the Next.js app
│   │   ├── server-bootstrap.ts# Spawns the bundled Next standalone server
│   │   ├── window-state.ts    # Persists main-window bounds (electron-store)
│   │   ├── tray.ts            # NSStatusItem + dropdown
│   │   ├── windows.ts         # Popup factory, blur-to-hide, cursor-aware centering
│   │   ├── shortcuts.ts       # globalShortcut registration + validation
│   │   ├── shortcut-store.ts  # electron-store persistence
│   │   ├── auth.ts            # Supabase + safeStorage Keychain session (for popups)
│   │   └── ipc.ts             # All IPC handlers
│   ├── preload/index.ts       # Bridge: exposes `window.output` API
│   └── renderer/              # Vite + React 19 + Tailwind 4 SPA
│       └── src/windows/       # work-block | add-task | preferences | login
├── resources/                 # tray icons, plus next-server/ at build time
├── electron.vite.config.ts
├── electron-builder.yml       # .dmg config
└── package.json
```

## Replace the tray icon

Currently the tray uses a unicode "●" placeholder via `tray.setTitle()`. To ship a real icon, drop:

- `resources/trayTemplate.png` (16×16, black-on-transparent — macOS auto-renders for light/dark mode)
- `resources/trayTemplate@2x.png` (32×32)

Then in `src/main/tray.ts`, swap `nativeImage.createEmpty()` for `nativeImage.createFromPath(join(... 'trayTemplate.png'))` and remove the `setTitle('●')` line.

## Known limitations / future

- **Sign in twice on first launch.** Main window and menu bar popups currently track auth independently — Next.js cookies for the window, encrypted Keychain session for the popups. Unifying them (one sign-in propagates to both surfaces) is a follow-up; see the TODO in [`src/main/auth.ts`](./src/main/auth.ts).
- **Code signing**: not configured — required to distribute outside your Mac.
- **Auto-update**: not wired. `electron-updater` + a release feed is the next step.
- **Sync hotkeys to web settings**: currently the desktop app owns the source of truth for shortcuts. The web app's settings page can mirror them as read-only (next iteration: write to a `user_settings` Supabase table and have the desktop app subscribe via Realtime).
- **Windows / Linux**: untested. The tray code uses `setTitle` which is macOS-only; you'd need a real PNG icon for other platforms.
