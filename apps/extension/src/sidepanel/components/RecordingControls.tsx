import React from 'react';
import { TargetIcon, ExportIcon, CheckIcon, DeleteIcon } from './icons';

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
}

/**
 * Recording control card with start/stop button, picker toggle, and export trigger.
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
}: RecordingControlsProps) {
  return (
    <div className="p-5 bg-gradient-to-br from-slate-900/60 to-slate-950/60 border border-slate-800/60 rounded-2xl shadow-xl flex flex-col items-center justify-center text-center space-y-4">
      <h2 className="text-[10px] text-slate-400 font-bold tracking-widest uppercase">
        Workflow Controller
      </h2>

      <div className="flex items-center space-x-6">
        <button
          onClick={onToggleRecording}
          title={isRecording ? 'Stop Recording' : 'Start Recording'}
          className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 shadow-xl cursor-pointer ${
            isRecording
              ? 'bg-gradient-to-tr from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 shadow-red-600/30 active:scale-95 border border-red-500/20'
              : 'bg-gradient-to-tr from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-indigo-600/30 active:scale-95 border border-indigo-500/20'
          }`}
        >
          {isRecording ? (
            <div className="w-4 h-4 bg-white rounded" />
          ) : (
            <div className="w-5 h-5 bg-white rounded-full animate-pulse" />
          )}
        </button>

        {isRecording && (
          <button
            onClick={onTogglePicker}
            title="Mark Data Target overlay"
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg cursor-pointer border ${
              isPickerActive
                ? 'bg-purple-600 hover:bg-purple-500 border-purple-400 shadow-purple-500/40 animate-pulse'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 hover:border-slate-600 text-slate-300'
            }`}
          >
            <TargetIcon size={18} />
          </button>
        )}
      </div>

      <div className="text-center">
        <p className="text-xs font-bold text-slate-200">
          {isRecording
            ? isPickerActive
              ? 'Data Picker Active'
              : 'Capturing actions...'
            : 'Start recording'}
        </p>
        <p className="text-[10px] text-slate-500 mt-0.5 leading-relaxed">
          {isRecording
            ? isPickerActive
              ? 'Hover and click elements on the page to target them'
              : 'Browser clicks, typing, and page navigation are logged'
            : 'Press the action trigger to initialize step tracking'}
        </p>
      </div>

      {stepCount > 0 && !isRecording && (
        <div className="w-full space-y-2">
          <button
            onClick={onSave}
            className="w-full py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-xs font-bold rounded-xl shadow-lg shadow-indigo-500/10 cursor-pointer border border-indigo-400/20 flex items-center justify-center space-x-2"
          >
            <CheckIcon size={14} />
            <span>Save Recording</span>
          </button>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={onExport}
              className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-[10px] font-bold rounded-lg cursor-pointer border border-slate-700 flex items-center justify-center space-x-1 text-slate-300"
            >
              <ExportIcon size={12} />
              <span>Export Code</span>
            </button>
            <button
              onClick={onClear}
              className="py-2 px-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-[10px] font-bold rounded-lg cursor-pointer border border-red-500/10 flex items-center justify-center"
              title="Clear recording"
            >
              <DeleteIcon size={12} />
            </button>
          </div>
        </div>
      )}

      {isRecording && (
        <div className="w-full pt-4 border-t border-slate-800/50 flex items-center justify-between text-xs text-slate-400">
          <span className="font-medium text-slate-400">Recorded steps</span>
          <span className="px-2.5 py-0.5 bg-indigo-950/80 text-indigo-300 font-mono font-semibold rounded-full border border-indigo-800/40 text-[11px]">
            {stepCount} {stepCount === 1 ? 'step' : 'steps'}
          </span>
        </div>
      )}
    </div>
  );
}
