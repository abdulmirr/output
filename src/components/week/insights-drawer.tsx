'use client';

import { ChartLine } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ActivityHeatmap } from '@/components/stats/activity-heatmap';
import { LifetimeOverview } from '@/components/stats/stats-grid';
import type { StatsData } from '@/lib/stats';

interface InsightsDrawerProps {
  data: StatsData;
}

export function InsightsDrawer({ data }: InsightsDrawerProps) {
  const hasData = Object.values(data.days).some((d) => d.blockCount > 0);

  return (
    <Dialog>
      <DialogTrigger
        render={
          <button
            className="p-1 rounded-md text-foreground/40 hover:text-foreground hover:bg-foreground/[0.04] transition-colors"
            aria-label="Open insights"
            title="All-time insights"
          >
            <ChartLine className="h-4 w-4" strokeWidth={1.25} />
          </button>
        }
      />
      <DialogContent className="sm:max-w-2xl p-6">
        <DialogHeader>
          <DialogTitle className="text-sm font-normal uppercase tracking-wider text-foreground/70">
            All-time insights
          </DialogTitle>
        </DialogHeader>

        {!hasData ? (
          <p className="text-sm font-light text-foreground/50 py-8">
            Track work blocks on /output to start building your activity history.
          </p>
        ) : (
          <div className="space-y-8 mt-2">
            <section className="space-y-3">
              <h3 className="text-xs font-mono uppercase tracking-wider text-foreground/40">
                Activity
              </h3>
              <div className="-mx-2 px-2 overflow-x-auto sm:overflow-x-visible">
                <ActivityHeatmap days={data.days} />
              </div>
            </section>

            <div className="h-px bg-foreground/[0.06]" />

            <section className="space-y-3">
              <h3 className="text-xs font-mono uppercase tracking-wider text-foreground/40">
                Lifetime
              </h3>
              <LifetimeOverview tiles={data.tiles} />
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
