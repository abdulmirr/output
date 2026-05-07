/** Tailwind className combiner (no clsx dep — keep deps lean). */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/** Parses "45m", "2h", "1h 30m", "90" (mins) → seconds. */
export function parseDuration(input: string): number | null {
  const s = input.trim().toLowerCase();
  if (!s) return null;

  const hMatch = s.match(/(\d+(?:\.\d+)?)\s*h/);
  const mMatch = s.match(/(\d+)\s*m/);

  let hours = 0;
  let mins = 0;

  if (hMatch) hours = parseFloat(hMatch[1]);
  if (mMatch) mins = parseInt(mMatch[1], 10);

  if (!hMatch && !mMatch) {
    // Bare number → minutes
    const n = parseInt(s, 10);
    if (!Number.isFinite(n)) return null;
    mins = n;
  }

  const total = Math.round(hours * 3600 + mins * 60);
  return total > 0 ? total : null;
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

/** YYYY-MM-DD for today in local time. */
function todayYMD(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(ymd: string, n: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const date = new Date(y, m - 1, d + n);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/** Lightweight clone of the web app's parseDate — keeps the shorthand vocabulary aligned. */
export function parseDate(input: string): string | null {
  const s = input.toLowerCase().trim();
  if (!s) return null;

  const today = todayYMD();
  if (s === 'today' || s === 'td') return today;
  if (s === 'tomorrow' || s === 'tmr' || s === 'tmrw') return addDays(today, 1);
  if (s === 'yesterday') return addDays(today, -1);
  if (s === 'next week') return addDays(today, 7);

  // Day of week (mon, tue, …, sunday) → next upcoming
  const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const ABBR = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const resolveDay = (str: string): number => {
    const full = DAYS.indexOf(str);
    if (full !== -1) return full;
    if (str.length >= 3) return ABBR.indexOf(str.slice(0, 3));
    return -1;
  };
  const m = s.match(/^next\s+(\w+)$/);
  if (m) {
    const idx = resolveDay(m[1]);
    if (idx !== -1) {
      const cur = new Date().getDay();
      let delta = idx - cur;
      if (delta <= 0) delta += 7;
      return addDays(today, delta);
    }
  }
  const idx = resolveDay(s);
  if (idx !== -1) {
    const cur = new Date().getDay();
    let delta = idx - cur;
    if (delta <= 0) delta += 7;
    return addDays(today, delta);
  }

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

  // M/D[/YY]
  const slash = s.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
  if (slash) {
    const month = parseInt(slash[1], 10) - 1;
    const day = parseInt(slash[2], 10);
    let year = slash[3] ? parseInt(slash[3], 10) : new Date().getFullYear();
    if (year < 100) year += 2000;
    const date = new Date(year, month, day);
    const yy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  }

  return null;
}

export function formatDateLabel(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}
