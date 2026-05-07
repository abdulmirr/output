'use client';

import { OutputBlockCard } from './output-block-card';
import { useState, useTransition, useEffect } from 'react';
import { WorkBlockDetailPanel } from './work-block-detail-panel';
import { addManualBlock, removeWorkBlock } from '@/app/(app)/output/actions';
import { ManualAddPanel, type ManualAddPayload } from './manual-add-panel';
import { Portal } from '@/components/shared/portal';
import { toast } from 'sonner';
import type { WorkBlock } from '@/lib/types';
import { formatDuration } from '@/lib/utils';

interface OutputSectionProps {
  initialBlocks: WorkBlock[];
  date?: string;
}

export function OutputSection({ initialBlocks, date }: OutputSectionProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [showDurations, setShowDurations] = useState(false);
  const [showRatingLabels, setShowRatingLabels] = useState(false);
  const [editBlockId, setEditBlockId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [blocks, setBlocks] = useState(initialBlocks);

  // Sync with server state when not mid-mutation (e.g. timer saves a block externally)
  useEffect(() => {
    if (!isPending) setBlocks(initialBlocks);
  }, [initialBlocks]); // eslint-disable-line react-hooks/exhaustive-deps

  // Listen for the header's "+ Add" trigger to open the manual-add panel
  useEffect(() => {
    const handler = () => setIsAdding(true);
    window.addEventListener('output:open-manual-add', handler);
    return () => window.removeEventListener('output:open-manual-add', handler);
  }, []);

  const sortByTime = (arr: WorkBlock[]) =>
    [...arr].sort((a, b) => a.startTime.getTime() - b.startTime.getTime());

  const handleManualAddSave = (payload: ManualAddPayload) => {
    const start = new Date(payload.startISO);
    const end = payload.endISO ? new Date(payload.endISO) : null;

    if (end && end <= start) {
      toast.error('End time must be after start time');
      return;
    }

    const tempId = `temp-${Date.now()}`;
    const tempBlock: WorkBlock = {
      id: tempId,
      title: payload.title,
      startTime: start,
      endTime: end,
      duration: end ? Math.round((end.getTime() - start.getTime()) / 1000) : 0,
      type: 'stopwatch',
      plannedDuration: null,
      focusScore: payload.focusScore,
      thoughts: null,
      status: 'completed',
      quality: null,
      createdAt: new Date(),
    };

    setBlocks((prev) => sortByTime([...prev, tempBlock]));

    startTransition(async () => {
      const result = await addManualBlock({
        title: payload.title,
        startTime: payload.startISO,
        endTime: payload.endISO,
        focusScore: payload.focusScore,
        thoughts: null,
      });
      if (result?.error) {
        toast.error(result.error);
        setBlocks((prev) => prev.filter((b) => b.id !== tempId));
      } else {
        setBlocks((prev) =>
          prev.map((b) =>
            b.id === tempId
              ? { ...b, id: result.id!, createdAt: new Date(result.createdAt!) }
              : b
          )
        );
      }
    });
  };

  const editBlock = blocks.find((b) => b.id === editBlockId) ?? null;

  const handleStartEdit = (block: WorkBlock) => {
    setEditBlockId(block.id);
  };

  const handleDeleteBlock = (block: WorkBlock) => {
    setBlocks(prev => prev.filter(b => b.id !== block.id));
    startTransition(async () => {
      const result = await removeWorkBlock(block.id);
      if (result?.error) {
        toast.error(result.error);
        setBlocks(prev => sortByTime([...prev, block]));
      } else {
        toast.success('Work block removed');
      }
    });
  };

  return (
    <div className="space-y-2">
      <ManualAddPanel
        open={isAdding}
        date={date}
        onSave={handleManualAddSave}
        onClose={() => setIsAdding(false)}
      />

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-normal uppercase tracking-wider text-foreground/70">
          Output
        </h3>
        {blocks.length > 0 && (
          <span className="text-xs font-mono text-foreground/40">
            {formatDuration(blocks.reduce((sum, b) => sum + b.duration, 0))} today
          </span>
        )}
      </div>

      {blocks.length === 0 ? (
        <p className="text-base font-light text-foreground/30 py-2">
          No work blocks yet today.
        </p>
      ) : (
        <div>
          {blocks.map((block, i) => (
            <div key={block.id}>
              {i > 0 && <div className="h-px bg-foreground/[0.06] ml-[136px]" />}
              <OutputBlockCard
                block={block}
                onEdit={handleStartEdit}
                onDelete={handleDeleteBlock}
                showDuration={showDurations}
                onToggleDuration={() => setShowDurations(!showDurations)}
                showRatingLabel={showRatingLabels}
                onToggleRatingLabel={() => setShowRatingLabels(!showRatingLabels)}
              />
            </div>
          ))}
        </div>
      )}

      {/* Portaled so its `position: fixed` (right-0) docks to the viewport
          even when an ancestor uses CSS `zoom` (which would otherwise become
          the containing block for fixed descendants). */}
      <Portal>
        <WorkBlockDetailPanel block={editBlock} onClose={() => setEditBlockId(null)} />
      </Portal>
    </div>
  );
}
