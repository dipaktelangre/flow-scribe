import React from 'react';
import { WorkflowStep } from 'workflow-schema';
import { getStepIconComponent, DeleteIcon, EditIcon } from './icons';
import ScreenshotPreview from './ScreenshotPreview';

/**
 * Props for the StepCard component.
 */
interface StepCardProps {
  /** The workflow step to render. */
  step: WorkflowStep;
  /** Called when the user clicks delete on this step. */
  onDelete: (stepId: string) => void;
  /** Called when the user clicks edit on this step. */
  onEdit: (step: WorkflowStep) => void;
}

/**
 * Returns a color class set for the step type.
 */
function getStepColorClass(type: string): string {
  switch (type) {
    case 'navigate':
      return 'from-sky-500/20 to-sky-600/10 border-sky-500/30 text-sky-300';
    case 'click':
    case 'dblclick':
      return 'from-emerald-500/20 to-emerald-600/10 border-emerald-500/30 text-emerald-300';
    case 'fill':
      return 'from-indigo-500/20 to-indigo-600/10 border-indigo-500/30 text-indigo-300';
    case 'select':
      return 'from-amber-500/20 to-amber-600/10 border-amber-500/30 text-amber-300';
    case 'submit':
      return 'from-fuchsia-500/20 to-fuchsia-600/10 border-fuchsia-500/30 text-fuchsia-300';
    case 'scroll':
      return 'from-cyan-500/20 to-cyan-600/10 border-cyan-500/30 text-cyan-300';
    case 'keyboard':
      return 'from-orange-500/20 to-orange-600/10 border-orange-500/30 text-orange-300';
    default:
      return 'from-slate-500/20 to-slate-600/10 border-slate-500/30 text-slate-300';
  }
}

/**
 * Formats a millisecond offset into a human-readable duration string.
 */
function formatOffset(ms: number): string {
  if (ms === 0) return '0s';
  const sec = (ms / 1000).toFixed(1);
  return `+${sec}s`;
}

/**
 * Gets the best (highest confidence) selector from element target metadata.
 */
function getBestSelector(target?: any): string {
  if (!target) return '';
  if (target.selectors && target.selectors.length > 0) {
    return target.selectors[0].value;
  }
  return target.tagName || '';
}

/**
 * Individual step card displaying step type, selector, value, and action buttons.
 */
export default function StepCard({ step, onDelete, onEdit }: StepCardProps) {
  const colorClass = getStepColorClass(step.type);
  const bestSelector = getBestSelector(step.target);
  const StepIcon = getStepIconComponent(step.type);

  return (
    <div
      className={`p-3 bg-gradient-to-r border rounded-xl flex items-start space-x-3 transition-all duration-200 group hover:shadow-md relative ${colorClass}`}
    >
      <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-slate-950/40 border border-current/10 flex items-center justify-center shadow">
        <StepIcon size={14} />
      </div>
      <div className="flex-1 min-w-0 pr-6">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-mono font-bold opacity-60">Step {step.order}</span>
          <span className="text-[9px] font-mono font-medium opacity-50 bg-slate-950/20 px-1.5 py-0.25 rounded">
            {formatOffset(step.timestampOffsetMs)}
          </span>
        </div>
        <p className="text-[11px] font-semibold text-slate-200 mt-1 capitalize truncate">
          {step.type} {step.target?.tagName ? `<${step.target.tagName}>` : ''}
        </p>

        {step.type === 'navigate' && (
          <p className="text-[10px] text-slate-400/90 mt-0.5 font-mono truncate select-all">
            {step.url}
          </p>
        )}

        {bestSelector && (
          <p className="text-[9px] text-slate-400/80 font-mono mt-0.5 truncate bg-slate-950/30 p-1 rounded">
            {bestSelector}
          </p>
        )}

        {step.value !== undefined && (
          <div className="mt-1 flex items-center space-x-1.5 text-[10px]">
            <span className="text-slate-500 font-medium">Value:</span>
            <span
              className={`font-mono px-1 rounded ${
                step.sensitive
                  ? 'bg-indigo-950/30 text-indigo-400 font-semibold'
                  : 'bg-slate-950/40 text-slate-300'
              }`}
            >
              {step.value}
            </span>
          </div>
        )}

        {step.type === 'scroll' && step.scroll && (
          <p className="text-[9px] text-slate-400/80 font-mono mt-0.5 truncate bg-slate-950/30 p-1 rounded">
            Y: {step.scroll.fromY} → {step.scroll.toY} ({step.scroll.containerPath})
          </p>
        )}

        {step.type === 'keyboard' && step.key && (
          <div className="mt-1 flex items-center space-x-1.5 text-[10px]">
            <span className="text-slate-500 font-medium">Trigger Key:</span>
            <span className="font-mono px-1.5 py-0.5 rounded bg-slate-950/40 text-orange-300 font-bold border border-orange-950/30">
              {step.key}
            </span>
          </div>
        )}

        <ScreenshotPreview screenshotRef={step.screenshotRef} stepOrder={step.order} />
      </div>

      {/* Step Actions */}
      <div className="absolute right-3 top-3 flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => onEdit(step)}
          title="Edit step"
          className="w-6 h-6 rounded-md hover:bg-indigo-500/20 hover:text-indigo-400 flex items-center justify-center cursor-pointer border border-transparent hover:border-indigo-500/10 text-slate-400"
        >
          <EditIcon size={12} />
        </button>
        <button
          onClick={() => onDelete(step.id)}
          title="Delete step"
          className="w-6 h-6 rounded-md hover:bg-red-500/20 hover:text-red-400 flex items-center justify-center cursor-pointer border border-transparent hover:border-red-500/10 text-slate-400"
        >
          <DeleteIcon size={12} />
        </button>
      </div>
    </div>
  );
}
