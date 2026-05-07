'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, useState } from 'react';
import { MessageCircleHeart, Settings } from 'lucide-react';
import { ThemeToggle } from './theme-toggle';
import { useTaskStore } from '@/stores/task-store';
import { useTourTarget } from '@/components/tour/use-tour';

const navItems = [
  { href: '/output', label: 'today' },
  { href: '/week', label: 'week' },
  { href: '/habits', label: 'habits' },
  { href: '/tasks', label: 'tasks' },
];

const HYPE_PHRASES = [
  'time to get back to work!',
  "you're a sexy, productive beast",
  'stay locked in!',
  "you're an academic weapon",
  'your future self is proud of you',
  "you're built different",
  'bro why are you looking at your own profile',
  'the work needs doing. get back to work.',
  "you're one deep work session away from happiness",
  'ambient playlist on. espresso in your veins. time to LOCK IN!!!',
  "i'm proud of you for wanting to focus. keep going.",
  "you're HIM. today will be the best day ever!!!",
  "follow Abdul on socials, he's a pretty cool guy",
];

export function TopNav({ userSlot }: { userSlot: React.ReactNode }) {
  const pathname = usePathname();
  const [phrase, setPhrase] = useState(HYPE_PHRASES[0]);
  const lastPhraseRef = useRef(HYPE_PHRASES[0]);

  const pickPhrase = () => {
    let next = lastPhraseRef.current;
    while (next === lastPhraseRef.current) {
      next = HYPE_PHRASES[Math.floor(Math.random() * HYPE_PHRASES.length)];
    }
    lastPhraseRef.current = next;
    setPhrase(next);
  };

  const inboxCount = useTaskStore((s) => {
    const inbox = s.folders.find((f) => f.name === 'Inbox' && f.isDefault);
    if (!inbox) return 0;
    return s.tasks.filter(
      (t) =>
        t.folderId === inbox.id &&
        t.status !== 'completed' &&
        t.status !== 'deleted'
    ).length;
  });

  const navTabsRef = useTourTarget('nav.tabs');

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + '/');

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-14 bg-background">
      <div className="h-full grid grid-cols-3 items-center px-4 sm:px-6">
        {/* Left: profile.
            `[.mac-desktop_&]:ml-16` pushes the avatar right by 64px when running
            inside the Mac desktop wrapper, so it doesn't sit under the system
            traffic-light buttons (which the wrapper inset-positions at x≈12). */}
        <div
          className="group relative justify-self-start min-w-0 [.mac-desktop_&]:ml-16"
          onMouseEnter={pickPhrase}
        >
          <Link
            href="/settings"
            className="flex items-center gap-3 overflow-hidden min-w-0 rounded-lg -ml-1 px-1 py-1 hover:bg-foreground/[0.04] transition-colors"
          >
            {userSlot}
          </Link>

          {/* Cute thought bubble on hover */}
          <div className="pointer-events-none absolute -left-1 top-full z-50 mt-2 origin-top-left scale-95 opacity-0 transition-all duration-200 ease-out group-hover:scale-100 group-hover:opacity-100">
            <div className="relative">
              {/* tail pointing up toward avatar */}
              <div className="absolute left-4 -top-[5px] h-2.5 w-2.5 rotate-45 border-t border-l border-border bg-card" />
              {/* bubble body */}
              <div className="rounded-2xl border border-border bg-card px-4 py-2.5 text-xs font-light text-foreground shadow-[0_8px_24px_rgba(0,0,0,0.06)] whitespace-nowrap">
                {phrase}
              </div>
            </div>
          </div>
        </div>

        {/* Center: page links */}
        <nav ref={navTabsRef} className="flex items-center justify-center gap-0.5 sm:gap-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm sm:text-base transition-colors ${
                isActive(item.href)
                  ? 'bg-foreground/[0.07] font-normal text-foreground'
                  : 'font-light text-foreground/60 hover:bg-foreground/[0.04] hover:text-foreground'
              }`}
            >
              {item.label}
              {item.href === '/tasks' && inboxCount > 0 && (
                <span
                  aria-label={`${inboxCount} tasks in inbox`}
                  className="relative top-[1px] inline-flex items-center justify-center rounded-full bg-red-500 px-1 min-w-[15px] h-[15px] text-[10px] font-medium leading-none text-white"
                >
                  {inboxCount > 99 ? '99+' : inboxCount}
                </span>
              )}
            </Link>
          ))}
        </nav>

        {/* Right: theme, feedback, settings */}
        <div className="flex items-center gap-1 justify-self-end">
          <ThemeToggle className="p-1.5" />
          <Link
            href="/feedback"
            title="Feedback"
            className={`p-1.5 rounded-lg transition-colors ${
              isActive('/feedback')
                ? 'text-foreground bg-foreground/[0.07]'
                : 'text-foreground/40 hover:text-foreground'
            }`}
          >
            <MessageCircleHeart strokeWidth={1.25} className="h-[18px] w-[18px]" />
          </Link>
          <Link
            href="/settings"
            title="Settings"
            className={`p-1.5 rounded-lg transition-colors ${
              isActive('/settings')
                ? 'text-foreground bg-foreground/[0.07]'
                : 'text-foreground/40 hover:text-foreground'
            }`}
          >
            <Settings strokeWidth={1.25} className="h-[18px] w-[18px]" />
          </Link>
        </div>
      </div>
    </header>
  );
}
