'use client';

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { logOff as logOffAction } from '@/app/(app)/output/actions';
import { useRouter } from 'next/navigation';
import { useTourTarget } from '@/components/tour/use-tour';
import { DAY_RATING_TEXT_COLORS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { DailyLog } from '@/lib/types';

const DAY_RATING_LABELS: Record<number, string> = {
  1: 'Terrible',
  2: 'Bad',
  3: 'Rough',
  4: 'Below average',
  5: 'Average',
  6: 'Decent',
  7: 'Good',
  8: 'Great',
  9: 'Excellent',
  10: 'Perfect',
};

interface LogOffFlowProps {
  initialLog: DailyLog | null;
  today: string;
}

export function LogOffFlow({ initialLog, today }: LogOffFlowProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [loggedOff, setLoggedOff] = useState(initialLog?.loggedOff ?? false);
  const logOffRef = useTourTarget('output.log-off');

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [focusScore, setFocusScore] = useState(7);
  const [reflection, setReflection] = useState('');
  const [tomorrowTasks, setTomorrowTasks] = useState(['', '', '']);

  const handleNext = () => {
    if (step === 1) {
      setStep(2);
    } else if (step === 2) {
      setLoggedOff(true);
      startTransition(async () => {
        const result = await logOffAction({
          date: today,
          focusScore,
          reflection,
          tomorrowTasks,
        });
        if (result?.error) {
          toast.error(result.error);
          setLoggedOff(false);
        } else {
          toast.success('Logged off for the day. Great work!');
          setStep(3);
          router.refresh();
        }
      });
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setStep(1);
      setFocusScore(7);
      setReflection('');
      setTomorrowTasks(['', '', '']);
    }
  };

  const updateTomorrowTask = (index: number, value: string) => {
    setTomorrowTasks((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  if (loggedOff) {
    return (
      <div ref={logOffRef} className="pt-4 text-center text-sm font-light text-foreground/40">
        You&apos;ve logged off for today. Great work!
      </div>
    );
  }

  return (
    <>
      <div className="pt-12">
        <button
          ref={logOffRef}
          onClick={() => setOpen(true)}
          className="text-sm font-normal text-foreground/70 hover:text-foreground/90 transition-colors"
        >
          Log off for the day
        </button>
      </div>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          {step === 1 && (
            <>
              <DialogHeader>
                <DialogTitle className="font-light text-xl">How was your day?</DialogTitle>
                <p className="text-xs text-muted-foreground">Step 1 of 2</p>
              </DialogHeader>
              <div className="space-y-6 py-6">
                <div className="flex items-baseline justify-between">
                  <span className="text-5xl font-light tabular-nums">{focusScore}</span>
                  <span className={cn('text-sm font-light transition-colors', DAY_RATING_TEXT_COLORS[focusScore])}>
                    {DAY_RATING_LABELS[focusScore]}
                  </span>
                </div>
                <Slider
                  value={[focusScore]}
                  onValueChange={(v) => setFocusScore(Array.isArray(v) ? v[0] : v)}
                  min={1}
                  max={10}
                  step={1}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>1</span>
                  <span>10</span>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleNext} className="font-light rounded-xl px-6">Next</Button>
              </DialogFooter>
            </>
          )}

          {step === 2 && (
            <>
              <DialogHeader>
                <DialogTitle className="font-light text-xl">Reflect on today</DialogTitle>
                <p className="text-xs text-muted-foreground">Step 2 of 2</p>
              </DialogHeader>
              <div className="space-y-6 py-2">
                <div className="space-y-2">
                  <label className="text-sm text-muted-foreground block">How did you feel about today&apos;s work?</label>
                  <textarea
                    value={reflection}
                    onChange={(e) => setReflection(e.target.value)}
                    placeholder="Briefly describe how you felt…"
                    rows={3}
                    className="w-full text-base font-light bg-transparent outline-none resize-none placeholder:text-muted-foreground/50 leading-relaxed"
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-sm text-muted-foreground block">Tasks for tomorrow</label>
                  <div className="space-y-2">
                    {tomorrowTasks.map((task, i) => (
                      <input
                        key={i}
                        value={task}
                        onChange={(e) => updateTomorrowTask(i, e.target.value)}
                        placeholder={`Task ${i + 1}`}
                        className="w-full text-base font-light bg-transparent outline-none border-b border-border/40 focus:border-foreground/30 transition-colors pb-2 placeholder:text-muted-foreground/50"
                        autoComplete="off"
                      />
                    ))}
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setStep(1)} className="font-light rounded-xl px-6">
                  Back
                </Button>
                <Button onClick={handleNext} disabled={isPending} className="font-light rounded-xl px-6">
                  {isPending ? 'Saving...' : 'Finish'}
                </Button>
              </DialogFooter>
            </>
          )}

          {step === 3 && (
            <>
              <DialogHeader>
                <DialogTitle className="font-light text-xl">Good work today!</DialogTitle>
              </DialogHeader>
              <div className="py-6 text-center space-y-2">
                <p className="text-6xl font-light tabular-nums">
                  {focusScore}<span className="text-2xl text-muted-foreground">/10</span>
                </p>
                <p className={cn('text-sm pt-2 transition-colors', DAY_RATING_TEXT_COLORS[focusScore])}>{DAY_RATING_LABELS[focusScore]}</p>
                <p className="text-sm text-muted-foreground">See you tomorrow.</p>
              </div>
              <DialogFooter showCloseButton>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
