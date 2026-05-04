'use client';

import { Portal } from '@/components/shared/portal';
import { Button } from '@/components/ui/button';
import { useState, useTransition } from 'react';
import { createHabit, updateHabit } from '@/app/(app)/habits/actions';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { X, Check, Hash, Clock } from 'lucide-react';
import type { Habit, HabitType } from '@/lib/types';
import { IconPicker } from './icon-picker';
import { useTourPause } from '@/components/tour/use-tour';

export interface CustomizeHabitInitial {
  id?: string;
  name: string;
  icon: string;
  type: HabitType;
  unit?: string;
  target?: number;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: CustomizeHabitInitial;
  mode: 'create' | 'edit';
}

const TYPE_OPTIONS: { type: HabitType; label: string; description: string; Icon: typeof Check }[] = [
  { type: 'checkbox', label: 'Checkbox', description: 'Yes / no', Icon: Check },
  { type: 'number', label: 'Number', description: 'Weight, water, pages…', Icon: Hash },
  { type: 'time', label: 'Time', description: 'Wake up, bedtime…', Icon: Clock },
];

export function CustomizeHabitDialog({ open, onOpenChange, initial, mode }: Props) {
  const [name, setName] = useState(initial.name);
  const [icon, setIcon] = useState(initial.icon);
  const [type, setType] = useState<HabitType>(initial.type);
  const [unit, setUnit] = useState(initial.unit ?? '');
  const [target, setTarget] = useState(initial.target?.toString() ?? '');
  const [confirmTypeChange, setConfirmTypeChange] = useState<{ entryCount: number } | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  useTourPause(open);

  if (!open) return null;

  const handleClose = () => {
    onOpenChange(false);
    setConfirmTypeChange(null);
  };

  const handleSave = (force = false) => {
    if (!name.trim()) {
      toast.error('Name is required');
      return;
    }

    const config: { unit?: string; target?: number } = {};
    if (type === 'number') {
      if (unit.trim()) config.unit = unit.trim();
      if (target.trim()) {
        const t = Number(target);
        if (Number.isFinite(t)) config.target = t;
      }
    }

    startTransition(async () => {
      if (mode === 'create') {
        const result = await createHabit({ name: name.trim(), icon, type, config });
        if (result?.error) {
          toast.error(result.error);
          return;
        }
        toast.success('Habit added');
        handleClose();
        router.refresh();
      } else if (initial.id) {
        const result = await updateHabit(
          initial.id,
          { name: name.trim(), icon, type, config },
          force ? { force: true } : undefined
        );
        if (result?.error === 'TYPE_CHANGE_HAS_ENTRIES' && 'entryCount' in result) {
          setConfirmTypeChange({ entryCount: (result as { entryCount: number }).entryCount });
          return;
        }
        if (result?.error) {
          toast.error(result.error);
          return;
        }
        toast.success('Habit saved');
        handleClose();
        router.refresh();
      }
    });
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]">
        <div className="fixed inset-0 bg-black/40" onClick={handleClose} />
        <div
          className="relative z-10 w-[24rem] rounded-xl border border-border bg-background shadow-xl"
          onKeyDown={(e) => {
            if (e.key === 'Escape') handleClose();
          }}
        >
          <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-border/50">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              {mode === 'create' ? 'New habit' : 'Edit habit'}
            </span>
            <button
              onClick={handleClose}
              className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="px-5 py-5 space-y-5">
            <div className="flex items-center gap-3">
              <IconPicker value={icon} onChange={setIcon} />
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSave();
                  }
                }}
                placeholder="Name your habit"
                className="flex-1 text-base bg-transparent outline-none border-b border-transparent focus:border-border/60 transition-colors pb-1 placeholder:text-muted-foreground/40"
                autoFocus
                autoComplete="off"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs text-muted-foreground">Type</label>
              <div className="grid grid-cols-3 gap-2">
                {TYPE_OPTIONS.map((opt) => {
                  const isActive = type === opt.type;
                  return (
                    <button
                      key={opt.type}
                      type="button"
                      onClick={() => setType(opt.type)}
                      className={`flex flex-col items-start gap-1 rounded-lg border p-2.5 text-left transition-colors ${
                        isActive
                          ? 'border-foreground/30 bg-foreground/[0.04]'
                          : 'border-border hover:bg-foreground/[0.02]'
                      }`}
                    >
                      <opt.Icon strokeWidth={1.5} className="h-3.5 w-3.5 text-foreground/60" />
                      <div className="text-xs font-medium">{opt.label}</div>
                      <div className="text-[10px] text-muted-foreground leading-tight">{opt.description}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {type === 'number' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs text-muted-foreground">Unit (optional)</label>
                  <input
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="oz, lb, pages…"
                    className="w-full text-sm bg-transparent outline-none border-b border-border/40 focus:border-border transition-colors pb-1 placeholder:text-muted-foreground/40"
                    autoComplete="off"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-muted-foreground">Target (optional)</label>
                  <input
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    inputMode="decimal"
                    placeholder="e.g. 80"
                    className="w-full text-sm bg-transparent outline-none border-b border-border/40 focus:border-border transition-colors pb-1 placeholder:text-muted-foreground/40"
                    autoComplete="off"
                  />
                </div>
              </div>
            )}

            {confirmTypeChange && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 space-y-2">
                <p className="text-xs text-destructive">
                  Changing type will delete {confirmTypeChange.entryCount} existing{' '}
                  {confirmTypeChange.entryCount === 1 ? 'entry' : 'entries'}.
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmTypeChange(null)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleSave(true)}
                    className="flex-1"
                    disabled={isPending}
                  >
                    Delete & change
                  </Button>
                </div>
              </div>
            )}

            {!confirmTypeChange && (
              <div className="flex gap-3 pt-1">
                <Button variant="outline" onClick={handleClose} className="flex-1">
                  Cancel
                </Button>
                <Button
                  onClick={() => handleSave()}
                  className="flex-1"
                  disabled={!name.trim() || isPending}
                >
                  {isPending ? 'Saving…' : mode === 'create' ? 'Add habit' : 'Save'}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
}

export function blankInitial(): CustomizeHabitInitial {
  return { name: '', icon: 'CircleDashed', type: 'checkbox' };
}

export function fromHabit(habit: Habit): CustomizeHabitInitial {
  return {
    id: habit.id,
    name: habit.name,
    icon: habit.icon,
    type: habit.type,
    unit: habit.config.unit,
    target: habit.config.target,
  };
}
