import React from 'react';
import type { WorkerState } from '../utils/aiClient';
import type { Dictionary } from '../utils/i18n';

interface WorkerProgressBarProps {
  workerState: WorkerState;
  workerProgress: number;
  workerStatusText: string;
  t: Dictionary;
}

export const WorkerProgressBar: React.FC<WorkerProgressBarProps> = ({
  workerState,
  workerProgress,
  workerStatusText,
  t,
}) => {
  if (workerState !== 'loading' && workerState !== 'generating') {
    return null;
  }

  const appOwnedStatusLabels: Record<string, string> = {
    'Loading in-browser AI...': t.grind.workerLoading,
    'Loading small AI in background worker...': t.grind.workerLoading,
    'Writing in background worker...': t.grind.workerGenerating,
    'Transcribing speech in browser...': t.grind.workerTranscribing,
  };
  const statusText =
    appOwnedStatusLabels[workerStatusText] ??
    (workerStatusText || t.grind.workerRunning);

  return (
    <div className="mt-2.5 space-y-1.5">
      <div className="flex items-center justify-between text-[11px] font-semibold text-foreground/80">
        <span>{statusText}</span>
        {workerState === 'loading' && (
          <span className="font-mono font-bold text-primary tabular-nums">{workerProgress}%</span>
        )}
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-lg border-2 border-border bg-muted">
        <div
          className={`ai-brutalist-bar h-full transition-all duration-300 ${
            workerState === 'generating' ? 'w-full' : ''
          }`}
          style={
            workerState === 'loading'
              ? { width: `${Math.max(6, workerProgress)}%` }
              : undefined
          }
        />
      </div>
    </div>
  );
};
