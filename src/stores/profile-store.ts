'use client';

import { create } from 'zustand';

export interface ProfileSnapshot {
  displayName: string | null;
  preferredName: string | null;
  email: string | null;
  avatarUrl: string | null;
}

interface ProfileState extends ProfileSnapshot {
  hydrated: boolean;
  hydrate: (snapshot: ProfileSnapshot) => void;
  setAvatarUrl: (url: string | null) => void;
  setDisplayName: (name: string | null) => void;
}

export const useProfileStore = create<ProfileState>((set) => ({
  displayName: null,
  preferredName: null,
  email: null,
  avatarUrl: null,
  hydrated: false,
  hydrate: (snapshot) => set({ ...snapshot, hydrated: true }),
  setAvatarUrl: (avatarUrl) => set({ avatarUrl }),
  setDisplayName: (displayName) => set({ displayName }),
}));
