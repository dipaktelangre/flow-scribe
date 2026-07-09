import React from 'react';
import { TargetIcon, ExportIcon, SaveIcon, DeleteIcon, HomeIcon } from './icons';

/**
 * Props for the RecordingControls component.
 */
interface RecordingControlsProps {
  /** Whether a recording is currently active. */
  isRecording: boolean;
  /** Whether the element picker overlay is active. */
  isPickerActive: boolean;
  /** Number of recorded steps. */
  stepCount: number;
  /** Called when the user toggles recording on/off. */
  onToggleRecording: () => void;
  /** Called when the user toggles the data target picker. */
  onTogglePicker: () => void;
  /** Called when the user triggers an export action. */
  onExport: () => void;
  /** Called when the user wants to save the recording. */
  onSave: () => void;
  /** Called when the user wants to clear the recording. */
  onClear: () => void;
  /** Called to cancel the active recording view and return home. */
  onGoHome: () => void;
}

/**
 * Compact, single-row recording control toolbar.
 * All actions fit in one horizontal strip with icon-only buttons.
 */
export default function RecordingControls({
  isRecording,
  isPickerActive,
  stepCount,
  onToggleRecording,
  onTogglePicker,
  onExport,
  onSave,
  onClear,
  onGoHome,
}: RecordingControlsProps) {
  return (
    <div className="px-3 py-2 bg-slate-900/40 border-b border-slate-800/40 flex-shrink-0">
      <div className="flex items-center space-x-2">
        {/* Record / Stop button (Universal design: Red dot for idle, Stop square for recording) */}
        <button
          onClick={onToggleRecording}
          title={isRecording ? 'Stop Recording' : 'Start Recording'}
          className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer flex-shrink-0 ${
            isRecording
              ? 'bg-red-500/10 hover:bg-red-500/20 border border-red-500/30'
              : 'bg-slate-900 hover:bg-slate-800 border border-slate-700/60'
          }`}
        >
          {isRecording ? (
            <div className="w-2.5 h-2.5 bg-red-500 rounded-xs" />
          ) : (
            <div className="w-2.5 h-2.5 bg-red-500 rounded-full" />
          )}
        </button>

        {/* Status / Label text */}
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-bold text-slate-200 truncate leading-tight">
            {isRecording
              ? isPickerActive
                ? 'Picker active'
                : 'Recording...'
              : stepCount > 0
                ? `${stepCount} step${stepCount === 1 ? '' : 's'} captured`
                : 'Start Recording'}
          </p>
        </div>

        {/* Contextual action buttons — all icon-only in one row */}
        <div className="flex items-center space-x-0.5 flex-shrink-0">
          {/* Target picker — only while recording */}
          {isRecording && (
            <button
              onClick={onTogglePicker}
              title="Mark Data Target"
              className={`icon-btn ${
                isPickerActive
                  ? 'bg-purple-600/30 text-purple-300 border-purple-500/40'
                  : 'text-slate-400 hover:text-purple-300'
              }`}
            >
              <TargetIcon size={14} />
            </button>
          )}

          {/* Home / Save / Export / Clear — only when stopped with steps */}
          {stepCount > 0 && !isRecording && (
            <>
              <button
                onClick={onGoHome}
                title="Go to Dashboard / Close Recording"
                className="icon-btn text-slate-450 hover:text-indigo-400 hover:bg-indigo-500/10"
              >
                <HomeIcon size={14} />
              </button>
              <button
                onClick={onSave}
                title="Save Recording"
                className="icon-btn text-indigo-400 hover:bg-indigo-500/15 hover:border-indigo-500/30"
              >
                <SaveIcon size={14} />
              </button>
              <button
                onClick={onExport}
                title="Export Code"
                className="icon-btn text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 hover:border-emerald-500/20"
              >
                <ExportIcon size={14} />
              </button>
              <button
                onClick={onClear}
                title="Discard Recording"
                className="icon-btn text-slate-500 hover:text-red-400 hover:bg-red-500/10 hover:border-red-500/20"
              >
                <DeleteIcon size={14} />
              </button>
            </>
          )}

          {/* Step counter badge while recording */}
          {isRecording && (
            <span className="ml-1 px-2 py-0.5 bg-red-950/40 text-red-400 font-mono font-bold text-[9px] rounded-full border border-red-900/30 animate-pulse">
              {stepCount}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
