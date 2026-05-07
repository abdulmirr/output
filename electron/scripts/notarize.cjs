/**
 * electron-builder afterSign hook — submits the just-signed .app to Apple's
 * notarization service. Without this, macOS Gatekeeper refuses to launch the
 * .dmg on any Mac other than the one that built it.
 *
 * We use App Store Connect API key auth (the modern path). The env vars come
 * from electron/.env.local (loaded by scripts/build-mac.sh):
 *
 *   APPLE_TEAM_ID       — 10-char Apple Developer team identifier
 *   APPLE_API_KEY       — absolute path to the .p8 private key
 *   APPLE_API_KEY_ID    — Key ID (visible in App Store Connect > Users and Access > Integrations)
 *   APPLE_API_ISSUER    — Issuer ID (top of that same page)
 *
 * Set SKIP_NOTARIZE=1 to skip — useful for fast local builds that won't be
 * distributed (e.g. quick smoke-tests of the bundle before a real release).
 */
exports.default = async function notarizing(context) {
  const { electronPlatformName, appOutDir } = context;

  if (electronPlatformName !== 'darwin') return;

  if (process.env.SKIP_NOTARIZE === '1') {
    console.log('[notarize] SKIP_NOTARIZE=1 — skipping notarization.');
    return;
  }

  const required = ['APPLE_TEAM_ID', 'APPLE_API_KEY', 'APPLE_API_KEY_ID', 'APPLE_API_ISSUER'];
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length > 0) {
    throw new Error(
      `[notarize] missing required env: ${missing.join(', ')}. ` +
      `Add them to electron/.env.local or pass via the shell. ` +
      `Set SKIP_NOTARIZE=1 to skip explicitly.`
    );
  }

  const appName = context.packager.appInfo.productFilename;
  const appPath = `${appOutDir}/${appName}.app`;

  // Late-require so a missing dep doesn't break SKIP_NOTARIZE=1 paths.
  const { notarize } = require('@electron/notarize');

  // Note: do NOT pass `teamId` here. @electron/notarize 3.x associates
  // `teamId` with the password-credentials code path (appleId + app-specific
  // password). Passing it alongside `appleApiKey*` makes the validator think
  // we're trying to use two auth methods at once and bail with
  // "Cannot use password credentials, API key credentials and keychain
  // credentials at once". The API key identifies the team implicitly via
  // its issuer/key-id pair, so the team ID isn't needed for notarytool.
  // (We still keep APPLE_TEAM_ID in env because electron-builder consumes
  // it during signing to match the Developer ID cert's team.)
  console.log(`[notarize] submitting ${appName}.app to Apple…`);
  const start = Date.now();
  await notarize({
    tool: 'notarytool',
    appPath,
    appleApiKey: process.env.APPLE_API_KEY,
    appleApiKeyId: process.env.APPLE_API_KEY_ID,
    appleApiIssuer: process.env.APPLE_API_ISSUER,
  });
  console.log(`[notarize] done in ${Math.round((Date.now() - start) / 1000)}s — Apple stapled the ticket.`);
};
