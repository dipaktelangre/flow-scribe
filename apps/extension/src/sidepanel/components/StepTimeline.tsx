import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../background/db';
import { WorkflowStep } from 'workflow-schema';
import { NavigateIcon, TargetIcon, PlayIcon, DeleteIcon, CheckIcon, CloseIcon } from './icons';
import StepCard from './StepCard';

/**
 * Props for the StepTimeline component.
 */
interface StepTimelineProps {
  /** The list of recorded steps. */
  steps: WorkflowStep[];
  /** Number of marked extraction targets. */
  extractionTargetCount: number;
  /** Number of sensitive fields masked in the recording. */
  sensitiveFieldsMasked: number;
  /** Current replay state metadata. */
  replayState?: {
    status: 'idle' | 'playing' | 'paused' | 'success' | 'failure';
    currentStepIndex: number;
    currentStepId: string | null;
    error?: string;
    stepStatuses: Record<string, 'pending' | 'success' | 'failure'>;
  };
  /** Called when a step is deleted. */
  onDeleteStep: (stepId: string) => void;
  /** Called when a step is edited. */
  onEditStep: (step: WorkflowStep) => void;
  /** Called when a saved recording is loaded. */
  onLoadRecording?: (workflowId: string) => void;
}

/**
 * Scrollable timeline list of recorded steps with metadata badges.
 * When no active recording is present, displays a list of existing recorded workflows.
 */
export default function StepTimeline({
  steps,
  extractionTargetCount,
  sensitiveFieldsMasked,
  replayState,
  onDeleteStep,
  onEditStep,
  onLoadRecording,
}: StepTimelineProps) {
  // Query saved recordings and suites for display when in idle/ready state
  const recordings = useLiveQuery(() => db.recordings.toArray()) || [];

  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!containerRef.current) return;

    if (replayState && replayState.status !== 'idle' && replayState.currentStepId) {
      // Find the active step card wrapper and scroll to it
      const activeEl = containerRef.current.querySelector('[data-active-step="true"]');
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    } else {
      // Auto-scroll to the bottom as new steps are added during recording
      containerRef.current.scrollTo({
        top: containerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [steps.length, replayState?.currentStepId, replayState?.status]);

  const handleDeleteRecording = async (workflowId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Delete this recording?')) {
      await db.recordings.delete(workflowId);
    }
  };

  if (steps.length === 0) {
    return (
      <div className="flex-1 flex flex-col min-h-0 px-3 py-2">
        {recordings.length === 0 ? (
          /* Empty state when database is also empty */
          <div className="flex-1 flex flex-col items-center justify-center p-4 border border-dashed border-slate-800/60 rounded-xl text-center space-y-2 bg-slate-900/10">
            <div className="w-9 h-9 rounded-full bg-slate-900 border border-slate-800/60 flex items-center justify-center shadow-inner">
              <NavigateIcon size={16} className="text-slate-500" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400">Ready to Capture</p>
              <p className="text-[9px] text-slate-650 max-w-[190px] mx-auto mt-1 leading-relaxed">
                Click the red record dot in the toolbar to begin recording your browser actions.
              </p>
            </div>
          </div>
        ) : (
          /* List of existing recorded workflows directly in the dashboard */
          <div className="flex-1 flex flex-col min-h-0 space-y-2">
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block flex-shrink-0">
              Saved Workflows ({recordings.length})
            </span>
            
            <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
              {recordings.map((rec) => (
                <div
                  key={rec.workflowId}
                  onClick={() => onLoadRecording?.(rec.workflowId)}
                  className="px-2.5 py-2 border border-slate-800/60 hover:border-indigo-500/30 rounded-lg bg-slate-900/20 hover:bg-slate-900/40 transition-all flex items-center justify-between group cursor-pointer"
                >
                  <div className="min-w-0 pr-4">
                    <p className="text-[10px] font-semibold text-slate-200 truncate group-hover:text-indigo-300 transition-colors">
                      {rec.name}
                    </p>
                    <p className="text-[8px] text-slate-500 font-mono mt-0.5">
                      {rec.recording?.steps?.length || 0} step{rec.recording?.steps?.length === 1 ? '' : 's'} · {new Date(rec.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  
                  <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onLoadRecording?.(rec.workflowId);
                      }}
                      className="w-5 h-5 rounded hover:bg-indigo-500/25 text-indigo-400 flex items-center justify-center cursor-pointer"
                      title="Load recording"
                    >
                      <PlayIcon size={10} />
                    </button>
                    <button
                      onClick={(e) => handleDeleteRecording(rec.workflowId, e)}
                      className="w-5 h-5 rounded hover:bg-red-500/25 text-slate-500 hover:text-red-400 flex items-center justify-center cursor-pointer"
                      title="Delete recording"
                    >
                      <DeleteIcon size={10} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Timeline header row */}
      <div className="flex items-center justify-between px-3 py-1.5 flex-shrink-0">
        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">
          Timeline · {steps.length}
        </span>
        <div className="flex items-center space-x-1.5">
          {extractionTargetCount > 0 && (
            <span className="text-[8px] font-semibold text-emerald-400/90 bg-emerald-950/40 px-1.5 py-px rounded border border-emerald-800/30 flex items-center space-x-0.5">
              <TargetIcon size={8} />
              <span>{extractionTargetCount}</span>
            </span>
          )}
          {sensitiveFieldsMasked > 0 && (
            <span className="text-[8px] font-semibold text-indigo-400/90 bg-indigo-950/40 px-1.5 py-px rounded border border-indigo-800/30">
              🔒 {sensitiveFieldsMasked}
            </span>
          )}
        </div>
      </div>

      {/* Replay Status Banner */}
      {replayState && replayState.status !== 'idle' && (
        <div className="px-3 py-1 flex-shrink-0">
          {replayState.status === 'playing' && (
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-md bg-indigo-950/30 border border-indigo-500/20 text-[10px] text-indigo-300">
              <span className="flex items-center space-x-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-ping" />
                <span>Replaying step {replayState.currentStepIndex + 1} of {steps.length}...</span>
              </span>
            </div>
          )}
          {replayState.status === 'paused' && (
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-md bg-yellow-950/30 border border-yellow-500/20 text-[10px] text-yellow-300">
              <span>Replay Paused · Step {replayState.currentStepIndex + 1} of {steps.length}</span>
            </div>
          )}
          {replayState.status === 'success' && (
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-md bg-emerald-950/30 border border-emerald-500/20 text-[10px] text-emerald-400 animate-fade-in">
              <span className="flex items-center space-x-1.5">
                <CheckIcon size={12} className="text-emerald-400" />
                <span>Replay completed successfully!</span>
              </span>
            </div>
          )}
          {replayState.status === 'failure' && (
            <div className="flex flex-col px-2.5 py-1.5 rounded-md bg-red-950/30 border border-red-500/20 text-[10px] text-red-400 space-y-0.5 animate-fade-in">
              <span className="flex items-center space-x-1.5 font-semibold">
                <CloseIcon size={12} className="text-red-400 flex-shrink-0" />
                <span>Replay Failed</span>
              </span>
              <span className="text-[9px] text-red-300/80 leading-normal pl-3.5">
                {replayState.error || 'An error occurred during replay.'}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Step list — scrollable via flex overflow, no extra max-h */}
      <div ref={containerRef} className="flex-1 overflow-y-auto px-2 pb-2 space-y-1.5">
        {steps.map((step) => {
          const isCurrent = replayState?.currentStepId === step.id;
          const isPlaying = replayState?.status === 'playing';
          const isPaused = replayState?.status === 'paused';
          let executionStatus: 'idle' | 'executing' | 'paused' | 'success' | 'failure' = 'idle';

          if (isCurrent) {
            executionStatus = isPlaying ? 'executing' : isPaused ? 'paused' : 'idle';
          } else {
            const status = replayState?.stepStatuses?.[step.id];
            executionStatus = (status === 'pending' || !status) ? 'idle' : status;
          }

          return (
            <div key={step.id} data-active-step={isCurrent} data-type={step.type}>
              <StepCard
                step={step}
                executionStatus={executionStatus}
                onDelete={onDeleteStep}
                onEdit={onEditStep}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
