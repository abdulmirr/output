/**
 * Persistent file logger. Writes to:
 *   macOS: ~/Library/Logs/Output/main.log
 *
 * (`electron-log` defaults to `<userData>/logs/<file>` for renderer logs and
 * the OS-conventional path for the main log — on macOS that's
 * `~/Library/Logs/<productName>/main.log`. We accept the default.)
 *
 * Without this, every diagnostic from the packaged app vanishes — packaged
 * Electron has no terminal attached, so console.log/.warn/.error go nowhere.
 * That's the worst possible state when a user reports a bug: "it didn't work"
 * and you have nothing to read.
 *
 * Usage:
 *   import log from './log.js';
 *   log.info('starting next server on port', port);
 *   log.error('failed:', err);
 *
 * Also installs:
 *   - `Object.assign(console, log.functions)` — anything still using
 *     `console.error(...)` (third-party deps, our own legacy calls) goes to
 *     the file too.
 *   - `log.errorHandler.startCatching()` — catches uncaughtException and
 *     unhandledRejection process-wide and logs them before the process dies.
 */
import log from 'electron-log/main';

// Side-effect import: this module sets up logging the moment it's loaded so
// the very first `console.error` in any subsequently-imported module is
// captured. Import this *before* anything else from main/index.ts.

// Forward log calls from renderer processes (via IPC) to the same file
// transport. Without this, errors thrown inside the popups or main window
// are visible only in their devtools — useless once shipped.
log.initialize();

// Persist info+ to file. Console keeps "silly" so dev sessions still see
// verbose Supabase/Next chatter without it bloating the on-disk log.
log.transports.file.level = 'info';
log.transports.console.level = 'silly';

// Cap each log file at 5MB; electron-log rotates with .old suffix.
log.transports.file.maxSize = 5 * 1024 * 1024;

// Capture process-level crashes (uncaughtException, unhandledRejection) so
// we get a stack trace before the process dies. showDialog: false because
// we'd rather surface a friendly bootstrap-failure dialog from main/index.ts
// than have the OS pop a "something went wrong" alert on the user.
log.errorHandler.startCatching({ showDialog: false });

// Also forward bare console.* from our own main code (and from third-party
// libs we don't control: Supabase, ws, electron-store, etc.) into the same
// file. Cheaper than search-and-replacing every console.error.
Object.assign(console, log.functions);

log.info('[log] initialized');

export default log;
