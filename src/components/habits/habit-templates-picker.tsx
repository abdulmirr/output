'use client';

import { Portal } from '@/components/shared/portal';
import { HABIT_PRESETS, type HabitPreset } from '@/lib/habits/presets';
import { HabitIcon } from '@/lib/habits/icons';
import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { CustomizeHabitDialog, blankInitial, type CustomizeHabitInitial } from './customize-habit-dialog';
import { useTourPause } from '@/components/tour/use-tour';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function HabitTemplatesPicker({ open, onOpenChange }: Props) {
  const [customizing, setCustomizing] = useState<CustomizeHabitInitial | null>(null);

  useTourPause(open || customizing !== null);

  if (!open && !customizing) return null;

  const pickPreset = (preset: HabitPreset) => {
    onOpenChange(false);
    setCustomizing({
      name: preset.name,
      icon: preset.icon,
      type: preset.type,
      unit: preset.config?.unit,
      target: preset.config?.target,
    });
  };

  const pickBlank = () => {
    onOpenChange(false);
    setCustomizing(blankInitial());
  };

  return (
    <>
      {open && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh]">
            <div className="fixed inset-0 bg-black/40" onClick={() => onOpenChange(false)} />
            <div
              className="relative z-10 w-[32rem] max-h-[78vh] overflow-y-auto rounded-2xl border border-border bg-background shadow-2xl"
              onKeyDown={(e) => {
                if (e.key === 'Escape') onOpenChange(false);
              }}
            >
              <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-foreground/[0.06] sticky top-0 bg-background z-10">
                <span className="text-[11px] font-mono uppercase tracking-wider text-foreground/45">
                  New habit
                </span>
                <button
                  onClick={() => onOpenChange(false)}
                  className="-mr-2 p-1.5 rounded-md text-foreground/40 hover:text-foreground hover:bg-foreground/[0.04] transition-colors"
                >
                  <X strokeWidth={1.5} className="h-4 w-4" />
                </button>
              </div>

              <div className="p-2">
                <div className="grid grid-cols-2 gap-0.5">
                  {HABIT_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => pickPreset(preset)}
                      className="group/preset flex items-center gap-3 rounded-lg p-3 text-left hover:bg-foreground/[0.04] transition-colors"
                    >
                      <HabitIcon
                        name={preset.icon}
                        strokeWidth={1.5}
                        className="h-[18px] w-[18px] text-foreground/55 group-hover/preset:text-foreground/80 transition-colors shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-light text-foreground/85 truncate">
                          {preset.name}
                        </div>
                        <div className="text-[10px] font-mono uppercase tracking-wider text-foreground/40 mt-0.5">
                          {preset.type}
                          {preset.config?.unit ? ` · ${preset.config.unit}` : ''}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-foreground/[0.06] p-2 sticky bottom-0 bg-background">
                <button
                  type="button"
                  onClick={pickBlank}
                  className="w-full flex items-center gap-3 rounded-lg p-3 text-left text-foreground/55 hover:bg-foreground/[0.04] hover:text-foreground/85 transition-colors"
                >
                  <Plus strokeWidth={1.5} className="h-[18px] w-[18px] shrink-0" />
                  <span className="text-sm font-light">Start from blank</span>
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}

      {customizing && (
        <CustomizeHabitDialog
          open={!!customizing}
          onOpenChange={(o) => {
            if (!o) setCustomizing(null);
          }}
          initial={customizing}
          mode="create"
        />
      )}
    </>
  );
}
