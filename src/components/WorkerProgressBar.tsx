import React from 'react';
import type { WorkerState } from '../utils/aiClient';

interface WorkerProgressBarProps {
  workerState: WorkerState;
  workerProgress: number;
  workerStatusText: string;
}

export const WorkerProgressBar: React.FC<WorkerProgressBarProps> = ({
  workerState,
  workerProgress,
  workerStatusText,
}) => {
  if (workerState !== 'loading' && workerState !== 'generating') {
    return null;
  }

  return (
    <div className="mt-2.5 space-y-1.5">
      <div className="flex items-center justify-between text-[11px] font-semibold text-foreground/80">
        <span>{workerStatusText || 'Running in background worker...'}</span>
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
