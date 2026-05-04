'use client';

import { useEffect } from 'react';
import { useProfileStore, type ProfileSnapshot } from '@/stores/profile-store';

export function NavUserHydrator({ profile }: { profile: ProfileSnapshot | null }) {
  useEffect(() => {
    if (!profile) return;
    useProfileStore.getState().hydrate(profile);
  }, [profile]);
  return null;
}

export function NavUser({ initial }: { initial: ProfileSnapshot | null }) {
  const hydrated = useProfileStore((s) => s.hydrated);
  const storeName = useProfileStore((s) =>
    s.preferredName || s.displayName || s.email?.split('@')[0] || null
  );
  const storeAvatar = useProfileStore((s) => s.avatarUrl);

  const fallbackName =
    initial?.preferredName || initial?.displayName || initial?.email?.split('@')[0] || 'User';
  const name = (hydrated ? storeName : null) ?? fallbackName;
  const avatar = hydrated ? storeAvatar : initial?.avatarUrl ?? null;

  return (
    <>
      {avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatar}
          alt={name}
          className="h-7 w-7 shrink-0 rounded-full object-cover"
        />
      ) : (
        <div className="h-7 w-7 shrink-0 rounded-full bg-foreground/10 flex items-center justify-center text-sm font-light text-foreground/60">
          {name.charAt(0).toUpperCase()}
        </div>
      )}
      <span className="hidden sm:inline text-sm font-normal text-foreground truncate">{name}</span>
    </>
  );
}

export function NavUserSkeleton() {
  return (
    <>
      <div className="h-7 w-7 shrink-0 rounded-full bg-foreground/10" />
      <span className="hidden sm:inline h-3.5 w-20 rounded bg-foreground/10" />
    </>
  );
}
