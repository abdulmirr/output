'use client';

import { useHotkeys } from 'react-hotkeys-hook';
import { useOverlayStore } from '@/stores/overlay-store';
import { useWorkBlockStore } from '@/stores/work-block-store';
import { useTaskStore } from '@/stores/task-store';
import { useShortcutStore } from '@/stores/shortcut-store';

export function GlobalHotkeys() {
  const { toggle, open, close, activeOverlay } = useOverlayStore();
  const workBlockPhase = useWorkBlockStore((s) => s.phase);
  const selectedTaskId = useTaskStore((s) => s.selectedTaskId);
  const workBlockShortcut = useShortcutStore((s) => s.workBlockShortcut);
  const addTaskShortcut = useShortcutStore((s) => s.addTaskShortcut);

  useHotkeys(
    workBlockShortcut,
    (e) => {
      e.preventDefault();
      if (workBlockPhase === 'active' || workBlockPhase === 'rating') {
        useWorkBlockStore.getState().restore();
        open('work-block');
      } else {
        toggle('work-block');
        if (workBlockPhase === 'idle') {
          useWorkBlockStore.getState().beginStart();
        }
      }
    },
    { enableOnFormTags: false },
    [workBlockShortcut]
  );

  useHotkeys(
    addTaskShortcut,
    (e) => {
      e.preventDefault();
      toggle('task-creation');
    },
    { enableOnFormTags: false },
    [addTaskShortcut]
  );

  useHotkeys(
    'meta+/',
    (e) => {
      e.preventDefault();
      toggle('keyboard-shortcuts');
    },
    { enableOnFormTags: true }
  );

  useHotkeys(
    'd',
    (e) => {
      if (selectedTaskId) {
         e.preventDefault();
         open('duration-dialog');
      }
    },
    { enableOnFormTags: false }
  );

  useHotkeys(
    'n',
    (e) => {
      if (selectedTaskId) {
         e.preventDefault();
         open('notes-dialog');
      }
    },
    { enableOnFormTags: false }
  );

  useHotkeys(
    'escape',
    (e) => {
      e.preventDefault();
      if (workBlockPhase === 'active') {
        useWorkBlockStore.getState().minimize();
        close();
      } else if (activeOverlay) {
        close();
      }
    },
    { enableOnFormTags: true }
  );

  return null;
}
