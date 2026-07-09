import React from 'react';

/**
 * Props for the Header component.
 */
interface HeaderProps {
  /** Whether a recording is currently active. */
  isRecording: boolean;
  /** Called to open the suite/library manager. */
  onOpenLibrary: () => void;
}

/**
 * Top header bar for the FlowScribe Studio side panel.
 * Shows the logo, title, and recording status indicator.
 */
export default function Header({ isRecording, onOpenLibrary }: HeaderProps) {
  return (
    <header className="p-4 border-b border-slate-800/80 bg-slate-900/40 backdrop-blur-md sticky top-0 z-10 flex items-center justify-between">
      <div className="flex items-center space-x-2.5">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-indigo-500 via-indigo-600 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
          <span className="font-extrabold text-white text-xs">FS</span>
        </div>
        <div>
          <h1 className="text-sm font-bold bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
            FlowScribe Studio
          </h1>
          <p className="text-[10px] text-indigo-400/90 font-medium">Recording Studio</p>
        </div>
      </div>
      <div className="flex items-center space-x-3">
        <div className="flex items-center space-x-2">
          {isRecording && (
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
            </span>
          )}
          <span className="text-xs text-slate-400 font-semibold tracking-wide">
            {isRecording ? 'RECORDING' : 'IDLE'}
          </span>
        </div>
        <button
          onClick={onOpenLibrary}
          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold rounded-lg border border-slate-700 transition-colors"
        >
          Library
        </button>
      </div>
    </header>
  );
}
