# Output Desktop — Production Readiness Session Notes

> Working notes for handing the desktop app's pre-release work between sessions.
> If you're a future Claude reading this: start here, then read `electron/README.md`
> and `electron/AGENTS.md`. The web app's overall structure is documented in
> `AGENTS.md` at the repo root.

**Last updated:** 2026-05-06, end-of-day.
**Author of this session:** Opus 4.7 (1M context).

---

## TL;DR

Five production-readiness items for the macOS desktop app are **all complete in code** (typecheck passes, build succeeds, .app is signed correctly with Developer ID). The single remaining blocker is **Apple's notarization queue**, which sat on the first submission for 4+ hours without resolution. A second submission was kicked off at end-of-day; outcome unknown when this note was written. Once notarization completes, the user runs the verifier and ships.

**Three concrete things to do first thing tomorrow:**

1. Run `xcrun notarytool history --key /Users/abdulmir/.apple-keys/AuthKey_AppStoreConnect.p8 --key-id V7H6P4CWK4 --issuer ee5ce571-8866-4182-8a5c-301ab4e8abb1 --output-format json` and check the status of the most recent submission.
2. If the build finished successfully, `electron/release/` will contain stapled DMGs (`xcrun stapler validate <dmg>` should say "ticket is valid"). If not, see the *Notarization stuck* section below.
3. If notarized: walk the user through the post-build smoke test (see *Smoke test* section) before they ship.

---

## Objective

Get the Output macOS desktop app from "working in dev" to "shippable to users via direct DMG download from a website." User wanted all five items below done in one day:

1. **Dual sign-in fix.** Pre-rewrite, signing into the main window did not propagate to the menubar popups (they had their own Supabase client + Keychain session). Annoying first-launch UX.
2. **"Exec" dock icon.** When packaged, the app spawned the Next.js standalone server by exec'ing `process.execPath` (= the main `Output` binary) with `ELECTRON_RUN_AS_NODE=1`. macOS treated that as a second app launch, hence a phantom dock icon labelled "exec."
3. **Persistent logs.** Without electron-log, packaged Electron has no terminal — every diagnostic vanished. Bug reports were unanswerable.
4. **Auto-update.** Without electron-updater, every fix would require users to manually re-download the DMG.
5. **Code signing + notarization.** Without these, Gatekeeper rejects any DMG on a Mac other than the one that built it.

---

## What's done in code

All committable. Typecheck clean (`cd electron && npm run typecheck`). Local SKIP_NOTARIZE build succeeded. End-to-end signed build succeeded; staple is the only remaining piece.

### 1. Dual sign-in killed

**Design:** the menubar popups now derive their Supabase session from cookies set by the main window's `@supabase/ssr` PKCE flow. Cookie listener on Electron's default session re-syncs the popup client on every cookie change (sign-in, refresh, sign-out).

**Files:**
- [electron/src/main/auth.ts](electron/src/main/auth.ts) — full rewrite. Removed `signIn`/`startGoogleOAuth`/`completeOAuthFromUrl`. Added `syncSessionFromMainWindow`, `attachMainWindowSessionListener`, `setOnAuthStateChange` (callback registration to avoid circular import with tray.ts), `clearMainWindowAuthCookies` (called on tray sign-out).
- [electron/src/main/index.ts](electron/src/main/index.ts) — registers `setOnAuthStateChange(rebuildMenu)`, calls `syncSessionFromMainWindow` + `attachMainWindowSessionListener` after main window loads. Removed the implicit-OAuth (fragment token) branch from `handleDeepLink`.
- [electron/src/main/tray.ts](electron/src/main/tray.ts) — "Sign in…" item now navigates main window to `/login` via `loadAppUrl(`${baseUrl}/login`)`, focuses it. Removed login from quit-cleanup loop.
- [electron/src/main/windows.ts](electron/src/main/windows.ts) — removed `'login'` from `PopupKind`, the `SPECS` map, and the blur-don't-hide whitelist.
- [electron/src/main/ipc.ts](electron/src/main/ipc.ts) — removed `output:auth:signIn` and `output:auth:signInWithGoogle` handlers and their imports.
- [electron/src/preload/index.ts](electron/src/preload/index.ts) — removed `signIn`, `signInWithGoogle`, `onOAuthResult` from the contextBridge.
- [electron/src/renderer/src/main.tsx](electron/src/renderer/src/main.tsx) — removed the `'login'` route.
- [electron/src/renderer/src/windows/login.tsx](electron/src/renderer/src/windows/login.tsx) — **deleted**.

**Flow tomorrow's smoke test should hit:**
- Sign in via main window's `/login` → tray menu rebuilds within ~75ms (cookie listener debounce) and shows "Sign out" + enables "Start work block"/"Add task".
- Trigger work-block popup with global hotkey → it has a session, work block lands in Supabase.
- Sign out via tray → main window's auth cookies wiped via `clearMainWindowAuthCookies`; main window's next protected-route hit kicks the user to `/login`.

**Edge case I handled:** `syncSessionFromMainWindow()` does NOT sign out the popup if it sees no cookies. Only the cookie-removed event explicitly tears down the popup session. Reason: on cold relaunch, the Keychain-restored session must survive the moment between `initAuth()` and the first cookie observation.

### 2. Exec dock icon fixed

**File:** [electron/src/main/server-bootstrap.ts](electron/src/main/server-bootstrap.ts:60-100), specifically `resolveNodeBinary()`.

**Change:** spawns `Output.app/Contents/Frameworks/Output Helper.app/Contents/MacOS/Output Helper` instead of `process.execPath`. The Electron Helper bundle has `LSUIElement: true` baked in by electron-builder, so it never registers a dock icon. Falls back to `process.execPath` if the Helper isn't found.

### 3. Persistent logs (electron-log v5)

**File:** [electron/src/main/log.ts](electron/src/main/log.ts) — new, side-effect module.

**Imported first** in `electron/src/main/index.ts` (before any other import) so its handlers are installed before any other module's top-level code can throw. Captures:
- Explicit `log.*` calls
- All `console.*` (replaced globally via `Object.assign(console, log.functions)`)
- The Next-server child's stdout/stderr (piped through `log.info`/`log.warn` in server-bootstrap.ts)
- `uncaughtException` and `unhandledRejection` (via `log.errorHandler.startCatching({ showDialog: false })`)

**Path:** `~/Library/Logs/Output/main.log` (electron-log default on macOS).
**Rotation:** 5MB per file, .old suffix on rotation.

### 4. Auto-update (electron-updater + GitHub Releases)

**File:** [electron/src/main/updater.ts](electron/src/main/updater.ts) — new.

**Wiring:**
- Initial check: 10s after launch.
- Recurring: every 4 hours.
- On `update-downloaded`: prompt with "Install on quit" / "Install now". Never auto-relaunches.
- `app.isPackaged` guard so dev builds are no-ops.
- Tray menu has "Check for updates…" item that calls `triggerUpdateCheck()`.
- Feed config in `electron-builder.yml`: `publish.provider=github, owner=abdulmirr, repo=output, releaseType=release` (drafts don't trigger updates).

**Important:** auto-updater requires *signed* builds. It won't work with `SKIP_NOTARIZE=1` builds either (notarization-status is checked).

### 5. Code signing + notarization

**Apple Developer team:** `3446AH742S`
**Cert installed:** `Developer ID Application: Abdullakh Mirlanbek (3446AH742S)` (SHA1: `A1614A8B21526E17543F5C3661F32301F45D1022`)
**Original .cer download:** `~/Documents/developerID_application.cer` (public half only, can re-download anytime)
**.p8 (App Store Connect API key) location:** `/Users/abdulmir/.apple-keys/AuthKey_AppStoreConnect.p8` (perms: dir 700, file 600)
**Key ID:** `V7H6P4CWK4`
**Issuer ID:** `ee5ce571-8866-4182-8a5c-301ab4e8abb1`

**Files added:**
- [electron/build/entitlements.mac.plist](electron/build/entitlements.mac.plist) — minimum hardened-runtime entitlements (`allow-jit`, `allow-unsigned-executable-memory`, `network.client`).
- [electron/scripts/notarize.cjs](electron/scripts/notarize.cjs) — afterSign hook for electron-builder. Uses `@electron/notarize` v3.x's notarytool path. Reads creds from env. Honors `SKIP_NOTARIZE=1`. **Important:** does NOT pass `teamId` — @electron/notarize 3.x considers `teamId` part of password creds, so passing it alongside `appleApiKey*` triggers a "cannot use multiple auth methods" validation error.
- [electron/scripts/build-mac.sh](electron/scripts/build-mac.sh) — wrapper. Sources `electron/.env.local`, runs vite build + electron-builder. Handles `ELECTRON_RUN_AS_NODE=` clearing.

**Files edited:**
- [electron/electron-builder.yml](electron/electron-builder.yml) — uncommented entitlements paths, set `notarize: false` (we use the afterSign hook instead because the built-in flag uses a deprecated altool path), wired `afterSign: scripts/notarize.cjs`, added GitHub Releases publish config.
- [electron/package.json](electron/package.json) — added `release:mac` and `release:mac:publish` scripts. `build:mac` now defaults to `SKIP_NOTARIZE=1` for fast local-only builds.
- [electron/.env.example](electron/.env.example) — documents the four `APPLE_*` env vars and the optional `GH_TOKEN`.
- [electron/.env.local](electron/.env.local) — **GITIGNORED** — contains the actual values.

**Deps added:**
- `electron-log@^5` (runtime)
- `electron-updater@^6` (runtime)
- `@electron/notarize@^3` (dev)

---

## Apple notarization situation (CRITICAL)

### What's stuck

Submission ID **`5c715432-22db-4392-95da-d9d0995af36f`** (created `2026-05-07T01:26:21Z`) sat as `In Progress` for **4+ hours** with no resolution. The notarytool process was eventually killed by SIGHUP when the parent shell exited (operator error on my end — the original `tee /tmp/output-build.log` pipeline got orphaned). At that point electron-builder produced unstapled DMGs and exited with what looks like success but ISN'T — the DMGs are signed but lack notarization tickets, so Gatekeeper will block them on any other Mac.

### What's likely going on

Either:
1. **Apple's queue is genuinely overloaded.** Their service has its own queues; load varies. P95 wait is ~15 min normally, but tail latency to multiple hours has been reported.
2. **First-time-team manual review.** New Developer ID accounts sometimes get flagged for human review on the first submission. If so, only the first one gets this — subsequent submissions clear in normal time.

### What was kicked off as "the second attempt"

A clean rebuild was started at end-of-day via the harness's proper background runner (so SIGHUP can't reach it again). It writes to `/tmp/output-build.log`. Job ID was `bokhzb43o` (in this session — it'll be gone by tomorrow).

**To check tomorrow:**

```bash
# 1. Did the build finish?
ls -lh /Users/abdulmir/Desktop/GitHub/output-web/electron/release/
# Looking for: Output-0.1.0-arm64.dmg, Output-0.1.0.dmg, both .blockmap files, latest-mac.yml

# 2. If DMGs exist, are they stapled (= notarization succeeded)?
xcrun stapler validate /Users/abdulmir/Desktop/GitHub/output-web/electron/release/Output-0.1.0-arm64.dmg
# "The validate action worked!" = success
# "does not have a ticket stapled to it" = notarization didn't complete

# 3. What does Apple's submission history say?
xcrun notarytool history \
  --key /Users/abdulmir/.apple-keys/AuthKey_AppStoreConnect.p8 \
  --key-id V7H6P4CWK4 \
  --issuer ee5ce571-8866-4182-8a5c-301ab4e8abb1 \
  --output-format json | python3 -m json.tool

# 4. Get full log for any specific submission ID:
xcrun notarytool log <submission-id> \
  --key /Users/abdulmir/.apple-keys/AuthKey_AppStoreConnect.p8 \
  --key-id V7H6P4CWK4 \
  --issuer ee5ce571-8866-4182-8a5c-301ab4e8abb1
```

### If the second attempt is also stuck/failed

Three escalation paths in order:

1. **Wait longer.** Check status every couple hours. Apple's queue does eventually drain.
2. **Cancel and retry.** Apple doesn't expose a cancellation API, but submitting a fresh one is fine — they're processed independently. Just `rm -rf release/* && ./scripts/build-mac.sh` again.
3. **File a Developer Technical Support incident** at https://developer.apple.com/contact/topic/select. Include the stuck submission ID. They can investigate the queue.

If all three fail by mid-day, fall back to **distributing the unsigned DMG** for personal testing only (the user can run it on their own Mac via "Right-click → Open" to bypass Gatekeeper). Don't send to others — Gatekeeper will block them.

### Manual staple if needed

If a submission was Accepted but never stapled (e.g., notarytool got killed but Apple was happy):

```bash
# Staple the .app, then rebuild the DMG
xcrun stapler staple electron/release/mac-arm64/Output.app
xcrun stapler staple electron/release/mac/Output.app
# DMGs need to be regenerated to embed the staple. Easier to just re-run the build with SKIP_NOTARIZE=1
# (cert already provided will sign, but we won't re-submit).
```

### Smoke test

Once we have a valid stapled DMG, before shipping:

1. Move `release/Output-0.1.0-arm64.dmg` to `~/Desktop`, open it, drag `Output.app` to `/Applications`. Eject DMG.
2. Launch from `/Applications` (not the build folder — Gatekeeper applies different rules).
3. Confirm: **exactly one dock icon** (no "exec" rogue), splash → main window swap, ⚡ tray icon (placeholder).
4. Sign in via the main window's `/login`. Tray should switch to "Sign out" within a second.
5. Trigger global hotkey (⌘⇧O default) → start a work block → check `work_blocks` in Supabase.
6. Sign out via tray → main window cookies clear; refresh main window → bounces to `/login`.
7. `tail -f ~/Library/Logs/Output/main.log` and watch for clean log output during the above.

The verifier script `/tmp/verify-dmg.sh` was staged this session but is in `/tmp` and won't survive a reboot. It does: codesign --verify --deep, spctl assess, stapler validate, entitlement dump. Recreate from this template:

```bash
DMG=path/to/Output.dmg
APP_DIR="$(mktemp -d)/mounted"
mkdir -p "$APP_DIR"
hdiutil attach "$DMG" -mountpoint "$APP_DIR" -nobrowse -quiet
APP="$APP_DIR/Output.app"
codesign --verify --deep --strict --verbose=2 "$APP"
spctl -a -t exec -vv "$APP"      # Gatekeeper assessment
xcrun stapler validate "$APP"     # Notarization ticket present
codesign -d --entitlements - --xml "$APP" | xmllint --format -
hdiutil detach "$APP_DIR" -quiet
```

---

## What's still pending (post-notarization)

In the order they'll be encountered:

### 1. Smoke-test the built DMG (above)

### 2. Cut a real GitHub Release for v0.1.0

Either:
- Run `cd electron && npm run release:mac:publish` — needs `GH_TOKEN=ghp_...` in `electron/.env.local`. The user has not generated this yet. Token URL: https://github.com/settings/tokens (classic, scope: `repo`). electron-builder will create a draft release and upload assets.
- OR manually: cut a release at https://github.com/abdulmirr/output/releases/new, tag `v0.1.0`, upload the two `.dmg` files + the two `.dmg.blockmap` files + `latest-mac.yml`. Mark as Latest release (not draft) — the auto-updater filter is set to `releaseType: release`, so drafts don't count.

**Auto-update requires `latest-mac.yml`** to be uploaded as a release asset. Without it, auto-update silently breaks.

### 3. Decide download URL strategy on user's website

Two options:
- **Direct GitHub link.** Stable URL pattern: `https://github.com/abdulmirr/output/releases/latest/download/Output-arm64.dmg` — but this requires the **filename to stay constant across releases**. The current `Output-0.1.0-arm64.dmg` includes the version. To make it stable, set `artifactName: Output-${arch}.dmg` in `electron-builder.yml` (currently uses default `${productName}-${version}-${arch}.${ext}`).
- **Proxy through user's domain.** 302 redirect from e.g. `output.app/download/mac` to GitHub. More flexible, more infra.

Default for small Mac apps is the GitHub direct link. User to decide.

Also: **Apple Silicon vs Intel.** Recommend defaulting to arm64 with a small "Intel?" link. Most websites do this manually rather than user-agent detect.

### 4. Real app icon + tray icon

Currently:
- Tray uses unicode `⚡` placeholder (visible at [electron/src/main/tray.ts:36](electron/src/main/tray.ts#L36)). README documents the swap-in: drop `electron/resources/trayTemplate.png` (16×16 black-on-transparent, macOS auto-inverts) and `trayTemplate@2x.png` (32×32), then change the code to `nativeImage.createFromPath(...)`.
- App dock icon: depends on what's in `electron/build/icon.png` or `electron/build/icon.icns`. If no .icns present, electron-builder generates from a 1024×1024 `icon.png` automatically. **Verify by mounting a built DMG and looking at the .app icon in Finder.** If it's a generic Electron diamond, the user needs to drop a 1024×1024 PNG at `electron/build/icon.png` before the next build.

### 5. Stabilize the user's pre-existing WIP

When this session started, the working tree had **30+ modified or untracked files** unrelated to my work — `top-nav`, `settings/page-client`, `shortcut-recorder`, `global-hotkeys`, `keyboard-shortcuts-dialog`, `(auth)` flow, `actions.ts`, `src/app/api/`, etc. **None of this is mine; I haven't touched any of it.**

Critical reminder for future Claude: the desktop main window IS the web app, served from the bundled standalone Next server. Whatever state the WIP is in is what desktop users see. The user needs to make sure that's shippable before cutting v0.1.0. Ask them.

---

## Architecture (quick recap)

```
┌─ src/  (Next.js web app — the "real" product) ────────────────┐
│   src/app/(app)/output, /week, /habits, /tasks, /settings    │
│   src/components/, src/lib/, src/stores/                     │
│                                                              │
│   Runs in TWO places:                                        │
│   1. Vercel (web)                                            │
│   2. Bundled standalone Next server inside the desktop app's │
│      main window (next.config.ts → output: 'standalone')     │
│   Both are the SAME code. Edits flow to both automatically.  │
└──────────────────────────────────────────────────────────────┘

┌─ electron/src/main/  (Electron main process) ─────────────────┐
│   index.ts          - lifecycle, single-instance, deep links │
│   main-window.ts    - the BrowserWindow that wraps the web   │
│   server-bootstrap  - spawns the bundled Next server         │
│   tray.ts           - menu bar dropdown                      │
│   windows.ts        - popup factory (panel-type windows)     │
│   shortcuts.ts      - globalShortcut registration            │
│   auth.ts           - popup Supabase client + cookie sync    │
│   ipc.ts            - IPC handlers (work-block, task, etc)   │
│   refresh.ts        - cache invalidation after popup writes  │
│   log.ts            - electron-log init (NEW)                │
│   updater.ts        - electron-updater wiring (NEW)          │
└──────────────────────────────────────────────────────────────┘

┌─ electron/src/renderer/src/windows/  (Menubar popups) ────────┐
│   work-block.tsx, add-task.tsx, preferences.tsx              │
│   Independent React+Vite app. NOT the web app — separate     │
│   components, separate Tailwind, talks to main process via   │
│   the preload bridge. Edits here don't affect the web.       │
└──────────────────────────────────────────────────────────────┘
```

When the user requests a UI/UX change, default mental model: **edits to `src/` flow to both web and desktop main window automatically; edits to `electron/src/renderer/src/windows/` are desktop popup-only.**

---

## Build commands reference

```bash
cd electron

# Local dev:
npm run dev                          # electron-vite dev (uses http://localhost:3000 from web `npm run dev`)

# Local-only build, no signing/notarization (fast):
npm run build:mac                    # SKIP_NOTARIZE=1 forced. Produces unsigned DMGs.

# Real signed + notarized release build (3-30 min depending on Apple):
npm run release:mac                  # Outputs to electron/release/

# Same plus upload to GitHub Releases as a draft:
npm run release:mac:publish          # Needs GH_TOKEN in .env.local

# Bundle the Next.js standalone server first (run from REPO ROOT, not electron/):
cd .. && npm run build:desktop       # Produces electron/resources/next-server/
                                     # Required before any release:mac since the bundle is what gets shipped
```

## Common gotchas

- **`ELECTRON_RUN_AS_NODE=1` is set globally in user's shell.** Every script and command that invokes the Electron binary needs to clear it or unset it. The npm scripts already do this with the `ELECTRON_RUN_AS_NODE=` prefix. If invoking electron tooling directly, prefix with `ELECTRON_RUN_AS_NODE= ` (note the trailing space — clears, doesn't unset).
- **`/tmp/output-build.log` is the build log convention.** Persistent logs live at `~/Library/Logs/Output/main.log`.
- **electron-builder builds for arm64 first, then x64, sequentially.** Each gets its own notarytool submission. ~2x the wait of a single arch.
- **The .p8 file is unrecoverable if lost.** Apple shows it once on creation. If lost, must revoke the API key and create a new one.
- **The user's Apple Developer team has TWO IDs in play:** `FYP6FA49YM` (personal) and `3446AH742S` (the actual signing/notarization team — paid Developer Program). The Apple Development cert is on the personal team and is unused for distribution. The Developer ID Application cert is on `3446AH742S` and is what gets used.

---

## Future improvements (deferred from v0.1.0)

Not blockers; revisit after first release.

- **Sentry / remote crash collector.** Currently logs only go to local file. Fine for solo testing; useful for bug reports once others use the app.
- **CSP hardening.** Current `next.config.ts` includes `'unsafe-eval'` in `script-src`. Next.js 16 + React 19 + standalone may need it; verify before tightening.
- **Bootstrap retry / graceful failure.** If the Next server fails to start within 15s, the app shows a dialog and exits. Could implement exponential backoff retry.
- **Offline write queue.** The popups talk to Supabase directly. On a flaky connection, work-block / add-task can fail. A SQLite queue + reconnect drainage would make them offline-tolerant.
- **Migrate popups to `sandbox: true`.** Currently `sandbox: false` in `windows.ts`. `contextIsolation: true + nodeIntegration: false` covers the realistic threat model, but defense-in-depth is nice.
- **Universal binary.** Currently shipping separate arm64 and x64 DMGs. Could ship a single fat binary (`--universal` to electron-builder) at 2x size.
- **Windows / Linux ports.** macOS-only for now. Tray code uses `setTitle` which is macOS-only.

---

## Files summary

**Added:**
- [electron/build/entitlements.mac.plist](electron/build/entitlements.mac.plist)
- [electron/scripts/notarize.cjs](electron/scripts/notarize.cjs)
- [electron/scripts/build-mac.sh](electron/scripts/build-mac.sh)
- [electron/src/main/log.ts](electron/src/main/log.ts)
- [electron/src/main/updater.ts](electron/src/main/updater.ts)
- [NOTES.md](NOTES.md) (this file)

**Modified:**
- [electron/electron-builder.yml](electron/electron-builder.yml)
- [electron/package.json](electron/package.json), [electron/package-lock.json](electron/package-lock.json)
- [electron/.env.example](electron/.env.example), [electron/.env.local](electron/.env.local) *(gitignored)*
- [electron/src/main/auth.ts](electron/src/main/auth.ts)
- [electron/src/main/index.ts](electron/src/main/index.ts)
- [electron/src/main/ipc.ts](electron/src/main/ipc.ts)
- [electron/src/main/server-bootstrap.ts](electron/src/main/server-bootstrap.ts)
- [electron/src/main/tray.ts](electron/src/main/tray.ts)
- [electron/src/main/windows.ts](electron/src/main/windows.ts)
- [electron/src/preload/index.ts](electron/src/preload/index.ts)
- [electron/src/renderer/src/main.tsx](electron/src/renderer/src/main.tsx)

**Deleted:**
- [electron/src/renderer/src/windows/login.tsx](electron/src/renderer/src/windows/login.tsx)

**Untouched (the user's pre-existing WIP — verify state before shipping):**
- 30+ files across `src/app/` and `src/components/` per `git status` at session start. See "Stabilize the user's pre-existing WIP" above.

---

*End of session notes.*
