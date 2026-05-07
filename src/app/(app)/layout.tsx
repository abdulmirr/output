import { Suspense } from 'react';
import { TopNav } from '@/components/layout/top-nav';
import { AppShell } from '@/components/shared/app-shell';
import { ProfileBootstrap } from '@/components/shared/profile-bootstrap';
import { TaskBootstrap } from '@/components/shared/task-bootstrap';
import { DesktopRefreshBridge } from '@/components/shared/desktop-refresh-bridge';
import { NavUserServer } from '@/components/layout/nav-user-server';
import { NavUserSkeleton } from '@/components/layout/nav-user';

export const unstable_instant = false;

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      <Suspense fallback={null}>
        <ProfileBootstrap />
      </Suspense>
      <Suspense fallback={null}>
        <TaskBootstrap />
      </Suspense>
      <DesktopRefreshBridge />
      <TopNav
        userSlot={
          <Suspense fallback={<NavUserSkeleton />}>
            <NavUserServer />
          </Suspense>
        }
      />
      <main className="min-h-screen pt-14">
        <div className="mx-auto max-w-[720px] px-6 md:px-8 py-12 md:py-20">
          {children}
        </div>
      </main>
    </AppShell>
  );
}
