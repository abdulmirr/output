'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useShortcutStore } from '@/stores/shortcut-store';
import { formatShortcutText } from '@/lib/shortcut-utils';

interface KeyboardShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function KeyboardShortcutsDialog({
  open,
  onOpenChange,
}: KeyboardShortcutsDialogProps) {
  const workBlockShortcut = useShortcutStore((s) => s.workBlockShortcut);
  const addTaskShortcut = useShortcutStore((s) => s.addTaskShortcut);

  const shortcuts = [
    { keys: formatShortcutText(workBlockShortcut).split('+'), description: 'Start / show work block' },
    { keys: formatShortcutText(addTaskShortcut).split('+'), description: 'Add a new task' },
    { keys: ['Cmd', '/'], description: 'Show keyboard shortcuts' },
    { keys: ['Esc'], description: 'Close overlay / minimize' },
    { keys: ['Enter'], description: 'Submit / confirm' },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard Shortcuts</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          {shortcuts.map((shortcut) => (
            <div
              key={shortcut.description}
              className="flex items-center justify-between"
            >
              <span className="text-sm">{shortcut.description}</span>
              <div className="flex items-center gap-1">
                {shortcut.keys.map((key) => (
                  <kbd
                    key={key}
                    className="px-2 py-1 text-xs bg-muted rounded font-mono"
                  >
                    {key}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
