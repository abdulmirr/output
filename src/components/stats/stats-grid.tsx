import { Flame, Clock, Target } from 'lucide-react';
import type { StatsTiles } from '@/lib/stats';

/* ── Lifetime overview (3 all-time stats) ── */

interface LifetimeOverviewProps {
  tiles: StatsTiles;
}

export function LifetimeOverview({ tiles }: LifetimeOverviewProps) {
  const lifetimeHours = Math.round(tiles.lifetimeTotalSeconds / 3600);

  return (
    <div className="grid grid-cols-3 gap-6">
      <LifetimeCell
        icon={<Flame className="h-5 w-5 text-foreground/30" strokeWidth={1.25} />}
        value={tiles.currentStreak.toString()}
        label="Day streak"
        sub={tiles.bestStreak > 0 ? `Best ${tiles.bestStreak}d` : '—'}
      />
      <LifetimeCell
        icon={<Clock className="h-5 w-5 text-foreground/30" strokeWidth={1.25} />}
        value={lifetimeHours > 0 ? lifetimeHours.toString() : '—'}
        label="Total hours"
        sub={
          tiles.lifetimeDaysWithBlocks > 0
            ? `across ${tiles.lifetimeDaysWithBlocks}d`
            : '—'
        }
      />
      <LifetimeCell
        icon={<Target className="h-5 w-5 text-foreground/30" strokeWidth={1.25} />}
        value={tiles.lifetimeTotalSeconds > 0 ? `${Math.round(tiles.deepWorkPct)}%` : '—'}
        label="Deep work"
        sub="focus 4–5"
      />
    </div>
  );
}

function LifetimeCell({
  icon,
  value,
  label,
  sub,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  sub: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <div className="flex items-center gap-2">
        {icon}
        <p className="text-3xl md:text-4xl font-light tracking-tight tabular-nums leading-none">
          {value}
        </p>
      </div>
      <div>
        <p className="text-xs font-mono uppercase tracking-wider text-foreground/40">
          {label}
        </p>
        <p className="text-[11px] text-foreground/30 mt-0.5">{sub}</p>
      </div>
    </div>
  );
}

