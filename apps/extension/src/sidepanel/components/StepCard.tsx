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
  /** Replay status of this step. */
  executionStatus?: 'idle' | 'executing' | 'paused' | 'success' | 'failure';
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
      return 'from-sky-500/15 to-sky-600/5 border-sky-500/25 text-sky-300';
    case 'click':
    case 'dblclick':
      return 'from-emerald-500/15 to-emerald-600/5 border-emerald-500/25 text-emerald-300';
    case 'fill':
      return 'from-indigo-500/15 to-indigo-600/5 border-indigo-500/25 text-indigo-300';
    case 'select':
      return 'from-amber-500/15 to-amber-600/5 border-amber-500/25 text-amber-300';
    case 'submit':
      return 'from-fuchsia-500/15 to-fuchsia-600/5 border-fuchsia-500/25 text-fuchsia-300';
    case 'scroll':
      return 'from-cyan-500/15 to-cyan-600/5 border-cyan-500/25 text-cyan-300';
    case 'keyboard':
      return 'from-orange-500/15 to-orange-600/5 border-orange-500/25 text-orange-300';
    default:
      return 'from-slate-500/15 to-slate-600/5 border-slate-500/25 text-slate-300';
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
 * Compact step card — denser layout with inline icon + type + time.
 * Edit/delete buttons appear on hover.
 */
function getExecutionStatusClass(status?: string): string {
  switch (status) {
    case 'executing':
      return 'ring-2 ring-indigo-500/50 shadow-[0_0_12px_rgba(99,102,241,0.25)] border-indigo-400/40 animate-pulse';
    case 'paused':
      return 'ring-2 ring-yellow-500/30 border-yellow-400/40';
    case 'success':
      return 'border-emerald-500/45 bg-emerald-950/20';
    case 'failure':
      return 'border-red-500/45 bg-red-950/20 shadow-[0_0_10px_rgba(239,68,68,0.15)]';
    default:
      return '';
  }
}

export default function StepCard({ step, executionStatus, onDelete, onEdit }: StepCardProps) {
  const colorClass = getStepColorClass(step.type);
  const bestSelector = getBestSelector(step.target);
  const StepIcon = getStepIconComponent(step.type);

  return (
    <div
      className={`px-2.5 py-2 bg-gradient-to-r border rounded-lg flex items-start space-x-2 transition-all duration-150 group hover:shadow-sm relative ${colorClass} ${getExecutionStatusClass(executionStatus)}`}
    >
      {/* Step icon */}
      <div className="flex-shrink-0 w-6 h-6 rounded-md bg-slate-950/40 border border-current/10 flex items-center justify-center">
        <StepIcon size={12} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 pr-5">
        {/* Top row: step type + offset */}
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold text-slate-200 capitalize truncate flex items-center space-x-1.5">
            {executionStatus === 'executing' && (
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-ping flex-shrink-0" />
            )}
            {executionStatus === 'success' && (
              <span className="text-emerald-400 font-bold flex-shrink-0" title="Step replayed successfully">✓</span>
            )}
            {executionStatus === 'failure' && (
              <span className="text-red-400 font-bold flex-shrink-0" title="Step replay failed">✗</span>
            )}
            <span>
              {step.type}{step.target?.tagName ? ` ‹${step.target.tagName}›` : ''}
            </span>
          </span>
          <span className="text-[8px] font-mono text-slate-500 flex-shrink-0 ml-2">
            {formatOffset(step.timestampOffsetMs)}
          </span>
        </div>

        {/* URL for navigate */}
        {step.type === 'navigate' && (
          <p className="text-[9px] text-slate-500 font-mono truncate mt-0.5 select-all">
            {step.url}
          </p>
        )}

        {/* Best selector */}
        {bestSelector && (
          <p className="text-[8px] text-slate-500 font-mono truncate mt-0.5 bg-slate-950/30 px-1 py-px rounded">
            {bestSelector}
          </p>
        )}

        {/* Value */}
        {step.value !== undefined && (
          <div className="mt-0.5 flex items-center space-x-1 text-[9px]">
            <span className={`font-mono px-1 rounded truncate max-w-[160px] ${
              step.sensitive
                ? 'bg-indigo-950/30 text-indigo-400'
                : 'bg-slate-950/30 text-slate-400'
            }`}>
              {step.value}
            </span>
          </div>
        )}

        {/* Scroll data */}
        {step.type === 'scroll' && step.scroll && (
          <p className="text-[8px] text-slate-500 font-mono mt-0.5 truncate">
            Y: {step.scroll.fromY} → {step.scroll.toY}
          </p>
        )}

        {/* Keyboard shortcut */}
        {step.type === 'keyboard' && step.key && (
          <span className="inline-block mt-0.5 font-mono text-[9px] px-1 py-px rounded bg-slate-950/40 text-orange-300 border border-orange-950/30 font-bold">
            {step.key}
          </span>
        )}

        <ScreenshotPreview step={step} />
      </div>

      {/* Hover actions */}
      <div className="absolute right-2 top-2 flex items-center space-x-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => onEdit(step)}
          title="Edit step"
          className="w-5 h-5 rounded hover:bg-indigo-500/20 hover:text-indigo-400 flex items-center justify-center cursor-pointer text-slate-500"
        >
          <EditIcon size={10} />
        </button>
        <button
          onClick={() => onDelete(step.id)}
          title="Delete step"
          className="w-5 h-5 rounded hover:bg-red-500/20 hover:text-red-400 flex items-center justify-center cursor-pointer text-slate-500"
        >
          <DeleteIcon size={10} />
        </button>
      </div>
    </div>
  );
}
