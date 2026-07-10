import React from 'react';
import { TargetIcon, ExportIcon, SaveIcon, DeleteIcon, HomeIcon, PlayIcon, PauseIcon, StopIcon } from './icons';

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
  /** Current status of workflow replay. */
  replayStatus: 'idle' | 'playing' | 'paused' | 'success' | 'failure';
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
  /** Called to start replay. */
  onStartReplay: () => void;
  /** Called to pause replay. */
  onPauseReplay: () => void;
  /** Called to resume replay. */
  onResumeReplay: () => void;
  /** Called to stop replay. */
  onStopReplay: () => void;
}

/**
 * Compact, single-row recording control toolbar.
 * All actions fit in one horizontal strip with icon-only buttons.
 */
export default function RecordingControls({
  isRecording,
  isPickerActive,
  stepCount,
  replayStatus,
  onToggleRecording,
  onTogglePicker,
  onExport,
  onSave,
  onClear,
  onGoHome,
  onStartReplay,
  onPauseReplay,
  onResumeReplay,
  onStopReplay,
}: RecordingControlsProps) {
  return (
    <div className="px-3 py-2 bg-slate-900/40 border-b border-slate-800/40 flex-shrink-0">
      <div className="flex items-center space-x-2">
        {/* Record / Stop button (Universal design: Red dot for idle, Stop square for recording) */}
        <button
          onClick={onToggleRecording}
          disabled={replayStatus !== 'idle'}
          title={isRecording ? 'Stop Recording' : 'Start Recording'}
          className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer flex-shrink-0 ${
            isRecording
              ? 'bg-red-500/10 hover:bg-red-500/20 border border-red-500/30'
              : 'bg-slate-900 hover:bg-slate-800 border border-slate-700/60'
          } ${replayStatus !== 'idle' ? 'opacity-40 cursor-not-allowed' : ''}`}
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
              : replayStatus !== 'idle'
                ? `Replay: ${replayStatus.toUpperCase()}`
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

          {/* Home / Save / Export / Clear / Replay — only when stopped with steps */}
          {stepCount > 0 && !isRecording && (
            <>
              {/* Replay action controls */}
              {replayStatus === 'idle' || replayStatus === 'success' || replayStatus === 'failure' ? (
                <button
                  onClick={onStartReplay}
                  title="Replay Recording"
                  className="icon-btn text-amber-400 hover:bg-amber-500/15 hover:border-amber-500/30 cursor-pointer"
                >
                  <PlayIcon size={14} className="fill-amber-400/20" />
                </button>
              ) : (
                <>
                  {replayStatus === 'playing' ? (
                    <button
                      onClick={onPauseReplay}
                      title="Pause Replay"
                      className="icon-btn text-yellow-400 hover:bg-yellow-500/15 hover:border-yellow-500/30 cursor-pointer"
                    >
                      <PauseIcon size={14} className="fill-yellow-400/20" />
                    </button>
                  ) : (
                    <button
                      onClick={onResumeReplay}
                      title="Resume Replay"
                      className="icon-btn text-emerald-400 hover:bg-emerald-500/15 hover:border-emerald-500/30 cursor-pointer"
                    >
                      <PlayIcon size={14} className="fill-emerald-400/20" />
                    </button>
                  )}
                  <button
                    onClick={onStopReplay}
                    title="Stop Replay"
                    className="icon-btn text-red-400 hover:bg-red-500/15 hover:border-red-500/30 cursor-pointer"
                  >
                    <StopIcon size={14} className="fill-red-400/20" />
                  </button>
                </>
              )}

              {/* Standard stopped workflow actions */}
              <button
                onClick={onGoHome}
                disabled={replayStatus === 'playing' || replayStatus === 'paused'}
                title="Go to Dashboard / Close Recording"
                className={`icon-btn text-slate-450 hover:text-indigo-400 hover:bg-indigo-500/10 ${
                  replayStatus === 'playing' || replayStatus === 'paused' ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                <HomeIcon size={14} />
              </button>
              <button
                onClick={onSave}
                disabled={replayStatus === 'playing' || replayStatus === 'paused'}
                title="Save Recording"
                className={`icon-btn text-indigo-400 hover:bg-indigo-500/15 hover:border-indigo-500/30 ${
                  replayStatus === 'playing' || replayStatus === 'paused' ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                <SaveIcon size={14} />
              </button>
              <button
                onClick={onExport}
                disabled={replayStatus === 'playing' || replayStatus === 'paused'}
                title="Export Code"
                className={`icon-btn text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 hover:border-emerald-500/20 ${
                  replayStatus === 'playing' || replayStatus === 'paused' ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                <ExportIcon size={14} />
              </button>
              <button
                onClick={onClear}
                disabled={replayStatus === 'playing' || replayStatus === 'paused'}
                title="Discard Recording"
                className={`icon-btn text-slate-500 hover:text-red-400 hover:bg-red-500/10 hover:border-red-500/20 ${
                  replayStatus === 'playing' || replayStatus === 'paused' ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                }`}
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
