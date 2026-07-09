import React from 'react';
import { LibraryIcon } from './icons';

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
 * Compact top header bar for the FlowScribe Studio side panel.
 * Shows the logo, title, recording status badge, and icon-only library button.
 */
export default function Header({ isRecording, onOpenLibrary }: HeaderProps) {
  return (
    <header className="px-3 py-2 border-b border-slate-800/60 bg-slate-900/30 backdrop-blur-md sticky top-0 z-10 flex items-center justify-between">
      <div className="flex items-center space-x-2">
        <div className="w-6 h-6 rounded-md bg-gradient-to-tr from-indigo-500 via-indigo-600 to-purple-600 flex items-center justify-center shadow-md shadow-indigo-500/20">
          <span className="font-extrabold text-white text-[9px]">FS</span>
        </div>
        <h1 className="text-xs font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent leading-tight">
          FlowScribe
        </h1>
      </div>

      <div className="flex items-center space-x-2">
        {/* Recording status badge */}
        <div className={`flex items-center space-x-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wider uppercase ${
          isRecording
            ? 'bg-red-500/15 text-red-400 border border-red-500/20'
            : 'bg-slate-800/60 text-slate-500 border border-slate-700/40'
        }`}>
          {isRecording && (
            <span className="flex h-1.5 w-1.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-red-500"></span>
            </span>
          )}
          <span>{isRecording ? 'REC' : 'IDLE'}</span>
        </div>

        {/* Library icon button */}
        <button
          onClick={onOpenLibrary}
          title="Recording Library"
          className="icon-btn text-slate-400 hover:text-indigo-400"
        >
          <LibraryIcon size={14} />
        </button>
      </div>
    </header>
  );
}
