'use client';

import { useState, useRef, useEffect, type KeyboardEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { parseTimeRange, toDisplayLabel } from './time-picker-dropdown';
import { FOCUS_LABELS, FOCUS_TEXT_COLORS } from '@/lib/constants';
import { formatDuration } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';

const QUICK_DURATIONS_MIN = [15, 30, 45, 60, 90, 120];

function formatChipLabel(min: number) {
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

function dateToInputLabel(d: Date): string {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return toDisplayLabel(`${hh}:${mm}`);
}

export interface ManualAddPayload {
  title: string;
  startISO: string;
  endISO: string | null;
  focusScore: number | null;
}

interface ManualAddPanelProps {
  open: boolean;
  date?: string;
  onSave: (payload: ManualAddPayload) => void;
  onClose: () => void;
}

export function ManualAddPanel({ open, date, onSave, onClose }: ManualAddPanelProps) {
  const [title, setTitle] = useState('');
  const [startInput, setStartInput] = useState('');
  const [endInput, setEndInput] = useState('');
  const [focusScore, setFocusScore] = useState<number | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Reset form when panel closes
  useEffect(() => {
    if (!open) {
      setTitle('');
      setStartInput('');
      setEndInput('');
      setFocusScore(null);
    }
  }, [open]);

  // Auto-focus title once the slide-down animation has room to render
  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => titleRef.current?.focus(), 220);
    return () => window.clearTimeout(id);
  }, [open]);

  // Outside-click closes only when nothing entered (matches old form behavior)
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (containerRef.current?.contains(target)) return;
      if (title.trim() || startInput.trim() || endInput.trim()) return;
      onClose();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open, title, startInput, endInput, onClose]);

  const { start: parsedStart, end: parsedEnd } = parseTimeRange(startInput, endInput);

  const durationSeconds = (() => {
    if (!parsedStart || !parsedEnd) return null;
    const [sh, sm] = parsedStart.split(':').map(Number);
    const [eh, em] = parsedEnd.split(':').map(Number);
    const diff = (eh * 60 + em - sh * 60 - sm) * 60;
    return diff > 0 ? diff : null;
  })();

  const hasTimeInput = !!startInput.trim() || !!endInput.trim();
  const timesValid = !hasTimeInput || (!!parsedStart && !!parsedEnd && !!durationSeconds);
  const canSave = !!title.trim() && timesValid;

  const handleSave = () => {
    if (!canSave) return;

    const base = date ? new Date(date + 'T12:00:00') : new Date();

    let startDate: Date;
    let endDate: Date | null = null;

    if (parsedStart && parsedEnd) {
      const [sh, sm] = parsedStart.split(':').map(Number);
      const [eh, em] = parsedEnd.split(':').map(Number);
      startDate = new Date(base.getFullYear(), base.getMonth(), base.getDate(), sh, sm);
      endDate = new Date(base.getFullYear(), base.getMonth(), base.getDate(), eh, em);
    } else {
      // Title-only fallback: zero-duration block at noon (matches existing behavior)
      startDate = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 12, 0);
    }

    onSave({
      title: title.trim(),
      startISO: startDate.toISOString(),
      endISO: endDate ? endDate.toISOString() : null,
      focusScore,
    });
    onClose();
  };

  // Chip click: fill start/end so the block ends at "now" (or user's entered end) and runs `minutes` long
  const handleQuickDuration = (minutes: number) => {
    let end: Date;
    if (parsedEnd) {
      const [eh, em] = parsedEnd.split(':').map(Number);
      end = new Date();
      end.setHours(eh, em, 0, 0);
    } else {
      end = new Date();
      // round down to the nearest 5 minutes for tidiness
      end.setSeconds(0, 0);
      end.setMinutes(end.getMinutes() - (end.getMinutes() % 5));
    }
    const start = new Date(end.getTime() - minutes * 60 * 1000);
    setStartInput(dateToInputLabel(start));
    setEndInput(dateToInputLabel(end));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'Enter') {
      // Single-line inputs: Enter saves; if user is in title, advance to end input first iff times empty
      if (canSave) {
        e.preventDefault();
        handleSave();
      }
    }
  };

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
          style={{ overflow: 'hidden' }}
        >
          <div
            ref={containerRef}
            onKeyDown={handleKeyDown}
            className="mb-4"
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-mono uppercase tracking-wider text-foreground/50">
                New Block
              </span>
              <button
                onClick={onClose}
                className="p-1 rounded text-foreground/40 hover:text-foreground hover:bg-foreground/[0.06] transition-colors"
                title="Close (Esc)"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Title */}
            <input
              ref={titleRef}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What did you work on?"
              className="w-full text-base bg-transparent outline-none border-b border-border/40 focus:border-border pb-1 placeholder:text-foreground/60 mb-4"
              autoComplete="off"
            />

            {/* Time + duration + focus + save (single flex row, wraps on narrow screens) */}
            <div className="flex items-center flex-wrap gap-x-3 gap-y-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-foreground/40">
                Time
              </span>
              <input
                value={startInput}
                onChange={(e) => setStartInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (!endInput.trim()) endRef.current?.focus();
                    else if (canSave) handleSave();
                  }
                }}
                placeholder="9am"
                className="w-20 text-sm bg-transparent outline-none border-b border-border/40 focus:border-border pb-0.5 placeholder:text-muted-foreground/40"
                autoComplete="off"
              />
              <span className="text-muted-foreground/40 text-sm">→</span>
              <input
                ref={endRef}
                value={endInput}
                onChange={(e) => setEndInput(e.target.value)}
                placeholder="11am"
                className="w-20 text-sm bg-transparent outline-none border-b border-border/40 focus:border-border pb-0.5 placeholder:text-muted-foreground/40"
                autoComplete="off"
              />

              <span className="text-xs font-mono text-foreground/40 min-w-[3rem]">
                {durationSeconds ? formatDuration(durationSeconds) : ''}
              </span>

              <div
                className="flex items-center gap-2 ml-auto"
                title={focusScore !== null ? `Focus: ${FOCUS_LABELS[focusScore]}` : 'Focus rating'}
              >
                <span
                  className={`text-sm font-mono w-3 text-center ${
                    focusScore !== null ? FOCUS_TEXT_COLORS[focusScore] : 'text-foreground/30'
                  }`}
                >
                  {focusScore ?? '–'}
                </span>
                <Slider
                  value={[focusScore ?? 3]}
                  onValueChange={(v) => setFocusScore(v[0])}
                  min={1}
                  max={5}
                  step={1}
                  className={`w-28 ${focusScore === null ? 'opacity-50' : ''}`}
                />
              </div>

              <button
                type="button"
                onClick={handleSave}
                disabled={!canSave}
                className="ml-1 rounded-md bg-foreground text-background px-3 py-1.5 text-xs font-medium hover:bg-foreground/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Save ⏎
              </button>
            </div>

            {/* Quick durations */}
            <div className="flex items-center flex-wrap gap-x-3 gap-y-2 mt-3">
              <span className="text-[11px] font-mono uppercase tracking-wider text-foreground/40">
                Quick
              </span>
              {QUICK_DURATIONS_MIN.map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => handleQuickDuration(min)}
                  className="text-[13px] px-1.5 py-0.5 rounded text-muted-foreground/40 hover:text-foreground hover:bg-foreground/[0.06] transition-colors"
                >
                  {formatChipLabel(min)}
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
