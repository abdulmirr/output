'use client';

import Link from 'next/link';
import { useState, useEffect, useSyncExternalStore } from 'react';
import { FadeIn } from './fade-in';
import { FOCUS_TEXT_COLORS, FOCUS_LABELS } from '@/lib/constants';

const subscribeMounted = () => () => {};

export function HeroSection() {
  return (
    <section className="relative pt-32 pb-12 md:pt-44 md:pb-16 overflow-hidden">
      {/* Animated gradient orb */}
      <div className="landing-orb" aria-hidden="true" />

      <div className="relative mx-auto max-w-5xl px-6">
        <FadeIn>
          <div className="max-w-3xl">
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.08]">
              Multiply your output.
              <br />
              <span className="font-light text-muted-foreground/60 tracking-tight">Enter deep work.</span>
            </h1>
          </div>
        </FadeIn>

        <FadeIn delay={120}>
          <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-xl leading-relaxed font-light">
            Output is your place to track all of your work:
            <br />
            Habits, tasks, focus, everything.
          </p>
        </FadeIn>

        <FadeIn delay={240}>
          <div className="mt-10 flex items-center gap-4">
            <Link
              href="/signup"
              className="inline-flex items-center justify-center gap-2 bg-foreground text-background px-7 py-3 rounded-md text-sm font-medium hover:bg-foreground/90 transition-all shadow-sm"
            >
              Get started
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 border border-border bg-background hover:bg-muted text-foreground px-7 py-3 rounded-md text-sm font-medium transition-colors"
            >
              Log in
            </Link>
          </div>
        </FadeIn>

        {/* Hero product mockup */}
        <FadeIn delay={400}>
          <div className="mt-16 md:mt-20">
            <HeroMockup />
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

function HeroMockup() {
  const [step, setStep] = useState(0);
  const [openProgress, setOpenProgress] = useState(0);
  const mounted = useSyncExternalStore(
    subscribeMounted,
    () => true,
    () => false
  );

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const progress = Math.min(1, Math.max(0, scrollY / 100));
      setOpenProgress(progress);
      const calculatedStep = Math.min(6, Math.max(0, Math.floor((scrollY - 100) / 80)));
      setStep(calculatedStep);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const allBlocks = [
    { title: 'Deep work — product build', duration: '1h 45m', score: 5 },
    { title: 'Code review + PR feedback', duration: '45m', score: 3 },
    { title: 'Research competitor pricing', duration: '30m', score: 2 },
  ];

  const finalBlock = { title: 'Landing page redesign', duration: '1h 10m', score: 5 };

  const d = new Date();
  const month = d.toLocaleDateString('en-US', { month: 'long' });
  const shortMonth = d.toLocaleDateString('en-US', { month: 'short' });
  const day = d.getDate();
  const dow = d.toLocaleDateString('en-US', { weekday: 'long' });

  const tabText = mounted ? `Output — ${dow}, ${shortMonth} ${day}` : 'Output — Wednesday, Apr 16';
  const headerDate = mounted ? `${month} ${day}` : 'April 16';
  const headerDow = mounted ? dow.toUpperCase() : 'WEDNESDAY';

  return (
    <div
      className="rounded-2xl border border-border bg-card/80 backdrop-blur-sm shadow-2xl shadow-black/5 dark:shadow-black/20 overflow-hidden min-h-[360px] transform-gpu"
      style={{
        opacity: openProgress,
        transform: `translateY(${(1 - openProgress) * 40}px) scale(${0.96 + (openProgress * 0.04)})`,
      }}
    >
      {/* Window chrome */}
      <div className="flex items-center gap-1.5 px-4 py-3 border-b border-border">
        <div className="h-2.5 w-2.5 rounded-full bg-border" />
        <div className="h-2.5 w-2.5 rounded-full bg-border" />
        <div className="h-2.5 w-2.5 rounded-full bg-border" />
        <span className="ml-3 text-[11px] text-muted-foreground font-mono">{tabText}</span>
      </div>

      {/* Content */}
      <div className="p-6 md:p-8">
        <div className="flex items-baseline justify-between mb-8">
          <div className="flex items-baseline gap-3">
            <h2 className="text-xl md:text-2xl font-light tracking-tight">{headerDate}</h2>
            <span className="text-[11px] font-mono uppercase tracking-wider text-foreground/40">
              {headerDow}
            </span>
          </div>
          <span className="text-sm font-light text-foreground/60 tabular-nums">
            {step >= 5 ? '4h 10m' : step >= 3 ? '3h 0m' : step >= 2 ? '2h 30m' : step >= 1 ? '1h 45m' : '0m'} today
          </span>
        </div>

        <div className="space-y-1 relative">
          {allBlocks.map((b, i) => (
            <div
              key={b.title}
              className={`flex items-start gap-3 py-3 group hover:bg-foreground/[0.03] rounded-md px-2 -mx-2 transition-all duration-500 transform ${step > i ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}
            >
              <div className="text-sm text-muted-foreground font-mono w-28 shrink-0 pt-0.5 select-none tabular-nums">
                {b.duration}
              </div>
              <div className="w-24 shrink-0 pt-0.5">
                <span className={`text-sm font-mono select-none ${FOCUS_TEXT_COLORS[b.score]}`}>
                  {FOCUS_LABELS[b.score].toLowerCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-base font-light whitespace-pre-wrap break-words">{b.title}</p>
              </div>
            </div>
          ))}

          {/* Animating final block */}
          <div
            className={`flex items-start gap-3 py-3 group hover:bg-foreground/[0.03] rounded-md px-2 -mx-2 transition-all duration-500 transform ${step >= 4 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}
          >
            <div className="text-sm text-muted-foreground font-mono w-28 shrink-0 pt-0.5 select-none tabular-nums">
              {step >= 5 ? finalBlock.duration : '1h 10m'}
            </div>
            <div className="w-24 shrink-0 pt-0.5">
              {step < 5 ? (
                <span className="text-sm font-mono select-none text-muted-foreground/50 animate-pulse">
                  in progress
                </span>
              ) : (
                <span className={`text-sm font-mono select-none ${FOCUS_TEXT_COLORS[finalBlock.score]} animate-in fade-in zoom-in duration-300`}>
                  {FOCUS_LABELS[finalBlock.score].toLowerCase()}
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-base font-light whitespace-pre-wrap break-words">{finalBlock.title}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
