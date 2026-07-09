import React, { useState } from 'react';

/**
 * Main application component for the FlowScribe Studio side panel.
 */
export default function App() {
  const [isRecording, setIsRecording] = useState(false);
  const [stepsCount, setStepsCount] = useState(0);

  const toggleRecording = () => {
    setIsRecording(!isRecording);
    if (!isRecording) {
      setStepsCount(0);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100 font-sans">
      {/* Header */}
      <header className="p-4 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-10 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-6 h-6 rounded-md bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shadow-md">
            <span className="font-extrabold text-white text-[10px]">FS</span>
          </div>
          <div>
            <h1 className="text-sm font-bold bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
              FlowScribe Studio
            </h1>
            <p className="text-[10px] text-indigo-400 font-medium">Recording Studio</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          {isRecording && (
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
          )}
          <span className="text-xs text-slate-400 font-medium">
            {isRecording ? 'Recording active' : 'Idle'}
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 flex flex-col space-y-4 overflow-y-auto">
        {/* Record Control Card */}
        <div className="p-4 bg-slate-900/30 border border-slate-800/80 rounded-xl backdrop-blur-md flex flex-col items-center justify-center text-center space-y-4">
          <h2 className="text-xs text-slate-400 font-semibold tracking-wider uppercase">
            Workflow Controller
          </h2>

          <div className="flex items-center justify-center space-x-4">
            <button
              onClick={toggleRecording}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg cursor-pointer ${
                isRecording
                  ? 'bg-red-500 hover:bg-red-400 shadow-red-500/20 active:scale-95'
                  : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/20 hover:shadow-indigo-600/40 active:scale-95'
              }`}
            >
              {isRecording ? (
                <div className="w-4 h-4 bg-white rounded-sm" />
              ) : (
                <div className="w-4 h-4 bg-white rounded-full animate-pulse" />
              )}
            </button>

            <div className="text-left">
              <p className="text-xs font-semibold text-slate-200">
                {isRecording ? 'Capturing actions...' : 'Start recording'}
              </p>
              <p className="text-[10px] text-slate-500">
                {isRecording ? 'Interactions are logged dynamically' : 'Click the button to begin'}
              </p>
            </div>
          </div>

          {isRecording && (
            <div className="w-full pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
              <span>Recorded actions</span>
              <span className="px-2 py-0.5 bg-slate-800 text-slate-200 font-mono rounded-full text-[11px]">
                {stepsCount} steps
              </span>
            </div>
          )}
        </div>

        {/* Steps List Placeholder */}
        <div className="flex-1 flex flex-col items-center justify-center p-6 border border-dashed border-slate-800 rounded-xl text-center space-y-3 bg-slate-900/10 min-h-[250px]">
          <div className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500">
            🖱️
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-300">No recorded steps yet</p>
            <p className="text-[10px] text-slate-500 max-w-[200px] mx-auto mt-1">
              Your recorded browser interactions (clicks, keypresses, forms) will populate here in real-time.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="p-3 border-t border-slate-800 bg-slate-900/20 text-center">
        <p className="text-[10px] text-slate-500 font-medium">FlowScribe Studio • MVP Skeleton</p>
      </footer>
    </div>
  );
}
