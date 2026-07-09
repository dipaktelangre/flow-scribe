import React from 'react';
import { WorkflowStep, WorkflowRecording } from 'workflow-schema';
import { NavigateIcon, TargetIcon } from './icons';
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
  /** Called when a step is deleted. */
  onDeleteStep: (stepId: string) => void;
  /** Called when a step is edited. */
  onEditStep: (step: WorkflowStep) => void;
}

/**
 * Scrollable timeline list of recorded steps with metadata badges.
 * Shows an empty state placeholder when no steps are recorded.
 */
export default function StepTimeline({
  steps,
  extractionTargetCount,
  sensitiveFieldsMasked,
  onDeleteStep,
  onEditStep,
}: StepTimelineProps) {
  if (steps.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 border border-dashed border-slate-800/80 rounded-2xl text-center space-y-3 bg-slate-900/10 min-h-[300px]">
        <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800/80 flex items-center justify-center shadow-inner">
          <NavigateIcon size={20} className="text-slate-500" />
        </div>
        <div>
          <p className="text-xs font-bold text-slate-300">Ready to Capture</p>
          <p className="text-[10px] text-slate-500 max-w-[210px] mx-auto mt-1.5 leading-relaxed">
            Click the record trigger to start logging mouse clicks, text entries, and site navigations.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Timeline</span>
        <div className="flex items-center space-x-2">
          {extractionTargetCount > 0 && (
            <span className="text-[9px] font-semibold text-emerald-400/90 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/30 flex items-center space-x-1">
              <TargetIcon size={10} />
              <span>{extractionTargetCount} targets</span>
            </span>
          )}
          {sensitiveFieldsMasked > 0 && (
            <span className="text-[9px] font-semibold text-indigo-400/90 bg-indigo-950/40 px-2 py-0.5 rounded border border-indigo-800/30">
              🔒 {sensitiveFieldsMasked} masked
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
        {steps.map((step) => (
          <StepCard key={step.id} step={step} onDelete={onDeleteStep} onEdit={onEditStep} />
        ))}
      </div>
    </div>
  );
}
