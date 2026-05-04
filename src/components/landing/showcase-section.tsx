import { FadeIn } from './fade-in';
import { Inbox, Flame, Check, TrendingUp, Calendar } from 'lucide-react';
import { FOCUS_BG_COLORS, FOCUS_LABELS } from '@/lib/constants';

export function ShowcaseSection() {
  return (
    <section className="pt-12 pb-24 md:pt-16 md:pb-32">
      <div className="mx-auto max-w-5xl px-6 space-y-24 md:space-y-32">
        {/* Row 1: Work Blocks */}
        <Row
          eyebrow="01 — Track"
          heading="Start a work block"
          body="Name what you're working on and hit start. When you're done, rate how focused you were."
          mockup={<WorkBlockMockup />}
        />

        {/* Row 2: Daily reflection */}
        <Row
          reverse
          eyebrow="02 — Reflect"
          heading="Wrap up the day"
          body="Rate the day, jot down how it felt, and pick three things to do tomorrow."
          mockup={<ReflectionMockup />}
        />

        {/* Row 3: Tasks */}
        <Row
          eyebrow="03 — Capture"
          heading="Drop tasks without breaking focus"
          body="Hit a hotkey from anywhere, throw it in the inbox, and deal with it later."
          mockup={<TasksInboxMockup />}
        />

        {/* Row 4: Habits */}
        <Row
          reverse
          eyebrow="04 — Build"
          heading="Track the habits behind the work"
          body="The small daily things that quietly add up. Tick them off and watch the streak grow."
          mockup={<HabitsMockup />}
        />

        {/* Row 5: Week view */}
        <Row
          eyebrow="05 — Review"
          heading="Look back at the week"
          body="Total hours, your best day, where the focused time actually went — next to last week."
          mockup={<WeekMockup />}
        />
      </div>
    </section>
  );
}

interface RowProps {
  eyebrow: string;
  heading: string;
  body: string;
  mockup: React.ReactNode;
  reverse?: boolean;
}

function Row({ eyebrow, heading, body, mockup, reverse = false }: RowProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16 items-center">
      <FadeIn className={reverse ? 'md:order-2' : ''}>
        <div className="space-y-4">
          <p className="text-[11px] font-mono uppercase tracking-wider text-foreground/40">
            {eyebrow}
          </p>
          <h3 className="text-3xl md:text-4xl font-light tracking-tight leading-[1.15]">
            {heading}
          </h3>
          <p className="text-muted-foreground leading-relaxed font-light">
            {body}
          </p>
        </div>
      </FadeIn>
      <FadeIn delay={150} className={reverse ? 'md:order-1' : ''}>
        {mockup}
      </FadeIn>
    </div>
  );
}

function MockupCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-lg transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5">
      {children}
    </div>
  );
}

function WorkBlockMockup() {
  return (
    <MockupCard>
      <div className="space-y-6 mt-2">
        <div className="space-y-2">
          <h2 className="text-[18px] font-light tracking-[-0.02em]">Start work block</h2>
          <p className="text-sm font-light text-muted-foreground">What are you working on?</p>
        </div>

        <div className="border-0 border-b border-border pb-1">
          <span className="text-lg font-light text-foreground">Deep work building product</span>
          <span className="animate-pulse ml-px text-primary">|</span>
        </div>

        <div className="flex gap-2 pt-1">
          <div className="flex-1 flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 bg-muted text-foreground text-sm font-medium">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            Stopwatch
          </div>
          <div className="flex-1 flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-muted-foreground text-sm font-medium hover:bg-muted">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
              <path d="M12 6v6l4 2" />
              <circle cx="12" cy="12" r="9" />
            </svg>
            Timer
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <div className="h-9 px-4 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-sm font-medium text-primary-foreground">Start</span>
          </div>
        </div>
      </div>
    </MockupCard>
  );
}

function ReflectionMockup() {
  const tomorrow = [
    'Ship landing redesign',
    'Reply to 3 backlogged emails',
    'Write next-week intent doc',
  ];
  return (
    <MockupCard>
      <div className="space-y-6">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[18px] font-light tracking-[-0.02em]">How was your day?</h2>
          <span className="text-[11px] font-mono uppercase tracking-wider text-foreground/40">
            Log off
          </span>
        </div>

        <div className="flex items-baseline gap-3">
          <span className="text-5xl font-light tabular-nums leading-none">8</span>
          <span className="text-2xl font-light text-muted-foreground">/10</span>
          <span className="text-sm font-light text-muted-foreground ml-auto">Great</span>
        </div>

        {/* Slider track */}
        <div className="relative h-1 w-full rounded-full bg-foreground/[0.08]">
          <div className="absolute inset-y-0 left-0 w-[80%] rounded-full bg-foreground/40" />
          <div className="absolute top-1/2 -translate-y-1/2 left-[80%] -translate-x-1/2 h-3.5 w-3.5 rounded-full bg-foreground shadow-sm" />
        </div>

        <div className="space-y-2 pt-1">
          <p className="text-[11px] font-mono uppercase tracking-wider text-foreground/40">
            Tomorrow
          </p>
          <div className="space-y-2">
            {tomorrow.map((t) => (
              <div key={t} className="flex items-center gap-3 border-b border-border/60 pb-2">
                <div className="h-3.5 w-3.5 rounded border border-border shrink-0" />
                <span className="text-sm font-light">{t}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </MockupCard>
  );
}

function TasksInboxMockup() {
  const tasks = [
    'Reply to investor intro email',
    'Fix work block timer drift bug',
    'Outline next week’s landing rewrite',
    'Book dentist appointment',
    'Review pricing page copy',
  ];
  return (
    <MockupCard>
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Inbox strokeWidth={1.5} className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-[18px] font-light tracking-[-0.02em]">Inbox</h2>
          <span className="text-xs font-mono text-foreground/40 tabular-nums">{tasks.length}</span>
        </div>
        <div className="flex items-center gap-1">
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground"><span className="text-xs">&#8984;</span></kbd>
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">Shift</kbd>
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">N</kbd>
        </div>
      </div>
      <div className="space-y-1">
        {tasks.map((t) => (
          <div key={t} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted/50">
            <div className="h-4 w-4 rounded border border-border shrink-0" />
            <span className="text-sm font-light">{t}</span>
          </div>
        ))}
      </div>
    </MockupCard>
  );
}

function HabitsMockup() {
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const todayIdx = 4; // Friday highlighted
  const habits = [
    { name: 'Deep work · 4h+', streak: 12, marks: [1, 1, 1, 1, 1, 0, 0] },
    { name: 'Read 30 min', streak: 28, marks: [1, 1, 0, 1, 1, 0, 0] },
    { name: 'Workout', streak: 5, marks: [0, 1, 1, 0, 1, 0, 0] },
  ];

  return (
    <MockupCard>
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-[18px] font-light tracking-[-0.02em]">Habits</h2>
        <span className="text-[11px] font-mono uppercase tracking-wider text-foreground/40">
          7 days
        </span>
      </div>

      {/* Day header */}
      <div className="grid grid-cols-[1fr_repeat(7,1.75rem)] gap-1 pb-3 border-b border-foreground/[0.06]">
        <div />
        {days.map((d, i) => (
          <div
            key={i}
            className={`flex items-center justify-center text-[10px] font-mono uppercase tracking-wider ${
              i === todayIdx ? 'text-foreground' : 'text-foreground/40'
            }`}
          >
            {d}
          </div>
        ))}
      </div>

      {/* Rows */}
      <div className="space-y-1 pt-2">
        {habits.map((h) => (
          <div
            key={h.name}
            className="grid grid-cols-[1fr_repeat(7,1.75rem)] gap-1 items-center py-1.5"
          >
            <div className="flex items-center gap-2 min-w-0 pr-2">
              <span className="text-sm font-light truncate">{h.name}</span>
              <span className="inline-flex items-center gap-0.5 text-[10px] font-mono text-foreground/40 tabular-nums shrink-0">
                <Flame strokeWidth={1.5} className="h-3 w-3" />
                {h.streak}
              </span>
            </div>
            {h.marks.map((m, i) => {
              const isToday = i === todayIdx;
              return (
                <div
                  key={i}
                  className={`flex items-center justify-center h-7 rounded ${
                    isToday ? 'bg-foreground/[0.04]' : ''
                  }`}
                >
                  {m ? (
                    <div className="flex h-5 w-5 items-center justify-center rounded-md bg-[#1DB954] text-white">
                      <Check strokeWidth={3} className="h-3 w-3" />
                    </div>
                  ) : (
                    <div className="h-5 w-5 rounded-md border border-foreground/15" />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </MockupCard>
  );
}

function WeekMockup() {
  const focusSegments = [
    { score: 5, value: '18h 45m', pct: 60 },
    { score: 4, value: '4h 10m', pct: 15 },
    { score: 3, value: '2h 15m', pct: 15 },
    { score: 1, value: '1h 20m', pct: 10 },
  ];

  const days = [
    { label: 'MON', date: 7, total: '4h 30m', segs: [{ s: 5, p: 70 }, { s: 3, p: 30 }] },
    { label: 'TUE', date: 8, total: '5h 15m', segs: [{ s: 5, p: 80 }, { s: 4, p: 20 }] },
    { label: 'WED', date: 9, total: '3h 45m', segs: [{ s: 5, p: 50 }, { s: 3, p: 50 }] },
    { label: 'THU', date: 10, total: '6h 20m', segs: [{ s: 5, p: 75 }, { s: 4, p: 25 }] },
    { label: 'FRI', date: 11, total: '4h 10m', segs: [{ s: 5, p: 60 }, { s: 1, p: 40 }], today: true },
    { label: 'SAT', date: 12, total: '1h 30m', segs: [{ s: 4, p: 100 }] },
    { label: 'SUN', date: 13, total: '1h 0m', segs: [{ s: 3, p: 100 }] },
  ];

  return (
    <MockupCard>
      <div className="space-y-5">
        {/* Header row */}
        <div className="flex items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-3">
            <span className="text-3xl md:text-4xl font-light text-foreground leading-none tracking-tight tabular-nums">
              26h 30m
            </span>
            <span className="text-[11px] font-mono uppercase tracking-wider text-foreground/40">
              this week
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-foreground/40">
            <TrendingUp className="h-3 w-3" strokeWidth={1.5} />
            <span className="tabular-nums text-foreground/70">+0.8h/day</span>
          </span>
        </div>

        {/* Focus mix bar */}
        <div className="flex h-2 w-full rounded-full overflow-hidden gap-0.5">
          {focusSegments.map((seg) => (
            <div
              key={seg.score}
              className={`${FOCUS_BG_COLORS[seg.score]} first:rounded-l-full last:rounded-r-full`}
              style={{ width: `${seg.pct}%` }}
            />
          ))}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pb-1">
          {focusSegments.map((seg) => (
            <div key={seg.score} className="flex items-center gap-1.5">
              <div className={`w-2 h-2 rounded-full ${FOCUS_BG_COLORS[seg.score]}`} />
              <span className="text-[11px] text-foreground/50">
                {FOCUS_LABELS[seg.score]}{' '}
                <span className="font-mono tabular-nums text-foreground/80">{seg.value}</span>
              </span>
            </div>
          ))}
        </div>

        {/* Day cards */}
        <div className="grid grid-cols-7 gap-1 pt-3 border-t border-foreground/[0.06]">
          {days.map((d) => (
            <div
              key={d.label}
              className={`flex flex-col gap-1.5 px-1 py-2 rounded-md ${
                d.today ? 'ring-1 ring-foreground/15 bg-foreground/[0.02]' : ''
              }`}
            >
              <div className="flex items-baseline justify-between">
                <span
                  className={`text-[9px] font-mono uppercase tracking-wider ${
                    d.today ? 'text-foreground' : 'text-foreground/40'
                  }`}
                >
                  {d.label}
                </span>
                <span
                  className={`text-[10px] font-mono tabular-nums ${
                    d.today ? 'text-foreground/70' : 'text-foreground/30'
                  }`}
                >
                  {d.date}
                </span>
              </div>
              <span className="text-[11px] font-light tabular-nums text-foreground whitespace-nowrap">
                {d.total}
              </span>
              <div className="h-1 rounded-full bg-foreground/[0.05] overflow-hidden flex">
                {d.segs.map((seg, i) => (
                  <div
                    key={i}
                    className={`${FOCUS_BG_COLORS[seg.s]} h-full`}
                    style={{ width: `${seg.p}%` }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Best day chip */}
        <div className="flex items-center justify-end gap-1 text-[11px] font-mono uppercase tracking-wider text-foreground/40">
          <Calendar className="h-3 w-3" strokeWidth={1.5} />
          <span>Best: <span className="text-foreground/70">Thu</span></span>
        </div>
      </div>
    </MockupCard>
  );
}
