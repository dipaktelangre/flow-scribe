import React, { useState } from 'react';
import { WorkflowStep, StepType, SelectorCandidate } from 'workflow-schema';
import { CloseIcon, CheckIcon } from './icons';

/**
 * Props for the StepEditModal component.
 */
interface StepEditModalProps {
  /** The step being edited. */
  step: WorkflowStep;
  /** Called when the modal is dismissed without saving. */
  onClose: () => void;
  /** Called when the user saves their edits. */
  onSave: (stepId: string, updates: StepEditUpdates) => void;
}

/**
 * Shape of the partial update fields sent to the service worker.
 */
export interface StepEditUpdates {
  intent?: string;
  value?: string;
  type?: StepType;
  preferredSelectorIndex?: number;
}

/** Available step types for the type dropdown. */
const STEP_TYPES: StepType[] = [
  'navigate',
  'click',
  'dblclick',
  'fill',
  'select',
  'submit',
  'scroll',
  'keyboard',
  'wait',
  'extract',
];

/**
 * Modal for editing a recorded workflow step.
 * Allows the user to modify intent, selector preference, value, and step type.
 */
export default function StepEditModal({ step, onClose, onSave }: StepEditModalProps) {
  const [intent, setIntent] = useState(step.intent || '');
  const [value, setValue] = useState(step.value || '');
  const [stepType, setStepType] = useState<StepType>(step.type);
  const [selectedSelectorIdx, setSelectedSelectorIdx] = useState(0);

  const selectors: SelectorCandidate[] = step.target?.selectors || [];
  const hasValue = ['fill', 'select'].includes(step.type) || step.value !== undefined;

  const handleSave = () => {
    const updates: StepEditUpdates = {};

    if (intent !== (step.intent || '')) {
      updates.intent = intent;
    }
    if (hasValue && value !== (step.value || '')) {
      updates.value = value;
    }
    if (stepType !== step.type) {
      updates.type = stepType;
    }
    if (selectedSelectorIdx !== 0) {
      updates.preferredSelectorIndex = selectedSelectorIdx;
    }

    onSave(step.id, updates);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col max-h-[85vh]">
        {/* Header */}
        <header className="p-4 border-b border-slate-800/60 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-200">Edit Step {step.order}</h3>
            <p className="text-[10px] text-slate-500 mt-0.5">
              Modify step properties below
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full hover:bg-slate-800 flex items-center justify-center text-slate-400 cursor-pointer"
          >
            <CloseIcon size={14} />
          </button>
        </header>

        {/* Form Body */}
        <div className="flex-1 p-4 space-y-4 overflow-y-auto">
          {/* Step Type */}
          <div>
            <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
              Step Type
            </label>
            <select
              value={stepType}
              onChange={(e) => setStepType(e.target.value as StepType)}
              className="w-full bg-slate-950/60 border border-slate-800/60 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20"
            >
              {STEP_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* Intent */}
          <div>
            <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
              Intent / Description
            </label>
            <input
              type="text"
              value={intent}
              onChange={(e) => setIntent(e.target.value)}
              placeholder="Describe what this step does..."
              className="w-full bg-slate-950/60 border border-slate-800/60 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20"
            />
          </div>

          {/* Value (only for fill/select steps) */}
          {hasValue && (
            <div>
              <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
                Value
              </label>
              <input
                type="text"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                disabled={step.sensitive}
                placeholder={step.sensitive ? 'Masked — sensitive field' : 'Enter value...'}
                className={`w-full bg-slate-950/60 border border-slate-800/60 rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 ${
                  step.sensitive
                    ? 'text-indigo-400 cursor-not-allowed opacity-60'
                    : 'text-slate-200 placeholder:text-slate-600'
                }`}
              />
              {step.sensitive && (
                <p className="text-[9px] text-indigo-400/70 mt-1">
                  🔒 Sensitive field — value editing disabled
                </p>
              )}
            </div>
          )}

          {/* Selector Preference */}
          {selectors.length > 0 && (
            <div>
              <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
                Preferred Selector ({selectors.length} candidates)
              </label>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {selectors.map((sel, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedSelectorIdx(idx)}
                    className={`w-full text-left p-2 rounded-lg border transition-all text-[10px] font-mono cursor-pointer ${
                      idx === selectedSelectorIdx
                        ? 'bg-indigo-950/40 border-indigo-500/40 text-indigo-300'
                        : 'bg-slate-950/30 border-slate-800/40 text-slate-400 hover:border-slate-700/60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-bold uppercase text-[9px] opacity-70">
                        {sel.strategy}
                      </span>
                      <span className="text-[9px] opacity-50">
                        {(sel.confidence * 100).toFixed(0)}% {sel.unique ? '✓ unique' : ''}
                      </span>
                    </div>
                    <p className="truncate">{sel.value}</p>
                    {sel.reason && (
                      <p className="text-[8px] opacity-50 mt-0.5 truncate">{sel.reason}</p>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="p-4 border-t border-slate-800/60 flex space-x-3">
          <button
            onClick={handleSave}
            className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-bold rounded-xl text-white shadow shadow-indigo-600/20 cursor-pointer border border-indigo-500/30 flex items-center justify-center space-x-1.5"
          >
            <CheckIcon size={14} />
            <span>Save Changes</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-bold rounded-xl text-slate-300 cursor-pointer border border-slate-750"
          >
            Cancel
          </button>
        </footer>
      </div>
    </div>
  );
}
