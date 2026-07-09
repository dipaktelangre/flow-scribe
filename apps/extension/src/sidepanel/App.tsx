import React, { useState, useEffect } from 'react';
import { WorkflowRecording, WorkflowStep } from 'workflow-schema';
import { generatePlaywright } from 'codegen';

/**
 * Main application component for the FlowScribe Studio side panel.
 */
export default function App() {
  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState<WorkflowRecording | null>(null);
  const [isPickerActive, setIsPickerActive] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [generatedCode, setGeneratedCode] = useState('');
  const [copySuccess, setCopySuccess] = useState(false);

  // Sync state from storage on mount and listen to updates
  useEffect(() => {
    chrome.storage.local.get(['recordingState', 'currentRecording'], (data) => {
      setIsRecording(data.recordingState === 'recording');
      setRecording(data.currentRecording || null);
    });

    const handleStorageChange = (changes: Record<string, chrome.storage.StorageChange>, areaName: string) => {
      if (areaName === 'local') {
        if (changes.recordingState) {
          setIsRecording(changes.recordingState.newValue === 'recording');
        }
        if (changes.currentRecording) {
          setRecording(changes.currentRecording.newValue || null);
        }
      }
    };

    const handleRuntimeMessage = (message: any) => {
      if (message.type === 'TOGGLE_TARGET_PICKER') {
        setIsPickerActive(message.payload?.active || false);
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);
    chrome.runtime.onMessage.addListener(handleRuntimeMessage);

    return () => {
      chrome.storage.onChanged.removeListener(handleStorageChange);
      chrome.runtime.onMessage.removeListener(handleRuntimeMessage);
    };
  }, []);

  const toggleRecording = () => {
    if (isRecording) {
      // Deactivate target picker if active
      if (isPickerActive) {
        togglePicker();
      }
      chrome.runtime.sendMessage({ type: 'STOP_RECORDING' });
    } else {
      chrome.runtime.sendMessage({ type: 'START_RECORDING' });
    }
  };

  const togglePicker = () => {
    const nextActive = !isPickerActive;
    setIsPickerActive(nextActive);
    chrome.runtime.sendMessage({
      type: 'TOGGLE_TARGET_PICKER',
      payload: { active: nextActive }
    });
  };

  const deleteStep = async (stepId: string) => {
    const data = await chrome.storage.local.get(['currentRecording']);
    if (data.currentRecording) {
      const rec = data.currentRecording as WorkflowRecording;
      const filtered = rec.steps.filter((s) => s.id !== stepId);
      // Re-order remaining steps sequentially
      filtered.forEach((step, idx) => {
        step.order = idx + 1;
      });
      rec.steps = filtered;
      await chrome.storage.local.set({ currentRecording: rec });
    }
  };

  const handleExportPlaywright = () => {
    if (recording) {
      const code = generatePlaywright(recording);
      setGeneratedCode(code);
      setShowCodeModal(true);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(generatedCode);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  // UI step formatter helpers
  const getStepIcon = (type: string) => {
    switch (type) {
      case 'navigate':
        return '🧭';
      case 'click':
        return '鼠标';
      case 'fill':
        return '⌨️';
      case 'select':
        return '👇';
      case 'submit':
        return '🚀';
      case 'scroll':
        return '📜';
      case 'keyboard':
        return '🎹';
      default:
        return '⚡';
    }
  };

  const getStepColorClass = (type: string) => {
    switch (type) {
      case 'navigate':
        return 'from-sky-500/20 to-sky-600/10 border-sky-500/30 text-sky-300';
      case 'click':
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
        return 'from-rose-500/20 to-rose-600/10 border-rose-500/30 text-rose-300';
      default:
        return 'from-slate-500/20 to-slate-600/10 border-slate-500/30 text-slate-300';
    }
  };

  const formatOffset = (ms: number) => {
    if (ms === 0) return '0s';
    const sec = (ms / 1000).toFixed(1);
    return `+${sec}s`;
  };

  const getBestSelector = (target?: any) => {
    if (!target) return '';
    if (target.selectors && target.selectors.length > 0) {
      return target.selectors[0].value;
    }
    return target.tagName || '';
  };

  const steps = recording?.steps || [];
  const extractionTargets = recording?.extractionTargets || [];

  return (
    <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100 font-sans">
      {/* Top Header Panel */}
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
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 flex flex-col space-y-4 overflow-y-auto">
        {/* Record Control Card */}
        <div className="p-5 bg-gradient-to-br from-slate-900/60 to-slate-950/60 border border-slate-800/60 rounded-2xl shadow-xl flex flex-col items-center justify-center text-center space-y-4">
          <h2 className="text-[10px] text-slate-400 font-bold tracking-widest uppercase">
            Workflow Controller
          </h2>

          <div className="flex items-center space-x-6">
            <button
              onClick={toggleRecording}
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
                onClick={togglePicker}
                title="Mark Data Target overlay"
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg cursor-pointer border ${
                  isPickerActive
                    ? 'bg-purple-600 hover:bg-purple-500 border-purple-400 shadow-purple-500/40 animate-pulse'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-700 hover:border-slate-600 text-slate-300'
                }`}
              >
                🎯
              </button>
            )}
          </div>

          <div className="text-center">
            <p className="text-xs font-bold text-slate-200">
              {isRecording 
                ? (isPickerActive ? 'Data Picker Active' : 'Capturing actions...') 
                : 'Start recording'}
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5 leading-relaxed">
              {isRecording 
                ? (isPickerActive ? 'Hover and click elements on the page to target them' : 'Browser clicks, typing, and page navigation are logged') 
                : 'Press the action trigger to initialize step tracking'}
            </p>
          </div>

          {steps.length > 0 && !isRecording && (
            <button
              onClick={handleExportPlaywright}
              className="w-full py-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-xs font-bold rounded-xl shadow-lg shadow-indigo-500/10 cursor-pointer border border-indigo-400/20"
            >
              🛠️ Export Playwright script
            </button>
          )}

          {isRecording && (
            <div className="w-full pt-4 border-t border-slate-800/50 flex items-center justify-between text-xs text-slate-400">
              <span className="font-medium text-slate-400">Recorded steps</span>
              <span className="px-2.5 py-0.5 bg-indigo-950/80 text-indigo-300 font-mono font-semibold rounded-full border border-indigo-800/40 text-[11px]">
                {steps.length} {steps.length === 1 ? 'step' : 'steps'}
              </span>
            </div>
          )}
        </div>

        {/* Steps List */}
        {steps.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 border border-dashed border-slate-800/80 rounded-2xl text-center space-y-3 bg-slate-900/10 min-h-[300px]">
            <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800/80 flex items-center justify-center text-xl shadow-inner">
              🎥
            </div>
            <div>
              <p className="text-xs font-bold text-slate-300">Ready to Capture</p>
              <p className="text-[10px] text-slate-500 max-w-[210px] mx-auto mt-1.5 leading-relaxed">
                Click the record trigger to start logging mouse clicks, text entries, and site navigations.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Timeline</span>
              <div className="flex items-center space-x-2">
                {extractionTargets.length > 0 && (
                  <span className="text-[9px] font-semibold text-emerald-400/90 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/30">
                    🎯 {extractionTargets.length} targets
                  </span>
                )}
                {recording?.privacy.sensitiveFieldsMasked ? (
                  <span className="text-[9px] font-semibold text-indigo-400/90 bg-indigo-950/40 px-2 py-0.5 rounded border border-indigo-800/30">
                    🔒 {recording.privacy.sensitiveFieldsMasked} masked
                  </span>
                ) : null}
              </div>
            </div>

            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {steps.map((step) => {
                const colorClass = getStepColorClass(step.type);
                const bestSelector = getBestSelector(step.target);

                return (
                  <div
                    key={step.id}
                    className={`p-3 bg-gradient-to-r border rounded-xl flex items-start space-x-3 transition-all duration-200 group hover:shadow-md relative ${colorClass}`}
                  >
                    <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-slate-950/40 border border-current/10 flex items-center justify-center text-sm shadow">
                      {getStepIcon(step.type)}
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
                          <span className={`font-mono px-1 rounded ${step.sensitive ? 'bg-indigo-950/30 text-indigo-400 font-semibold' : 'bg-slate-950/40 text-slate-300'}`}>
                            {step.value}
                          </span>
                        </div>
                      )}

                      {step.type === 'scroll' && step.scroll && (
                        <p className="text-[9px] text-slate-400/80 font-mono mt-0.5 truncate bg-slate-950/30 p-1 rounded">
                          Y: {step.scroll.fromY} ➔ {step.scroll.toY} ({step.scroll.containerPath})
                        </p>
                      )}

                      {step.type === 'keyboard' && step.key && (
                        <div className="mt-1 flex items-center space-x-1.5 text-[10px]">
                          <span className="text-slate-500 font-medium">Trigger Key:</span>
                          <span className="font-mono px-1.5 py-0.5 rounded bg-slate-950/40 text-rose-300 font-bold border border-rose-950/30">
                            {step.key}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Step Actions */}
                    <button
                      onClick={() => deleteStep(step.id)}
                      title="Delete step"
                      className="absolute right-3 top-3 w-6 h-6 rounded-md hover:bg-red-500/20 hover:text-red-400 flex items-center justify-center transition-opacity opacity-0 group-hover:opacity-100 cursor-pointer border border-transparent hover:border-red-500/10 text-slate-400"
                    >
                      🗑️
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Code Export Modal Overlay */}
      {showCodeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-end justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col max-h-[85vh] animate-slide-up">
            <header className="p-4 border-b border-slate-850 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-200">Playwright Test Export</h3>
                <p className="text-[10px] text-slate-500 mt-0.5">Copy paste to your test workspace</p>
              </div>
              <button
                onClick={() => setShowCodeModal(false)}
                className="w-7 h-7 rounded-full hover:bg-slate-800 flex items-center justify-center text-slate-400 cursor-pointer"
              >
                ✕
              </button>
            </header>

            <div className="flex-1 p-4 overflow-y-auto font-mono text-[10px] bg-slate-950/60 text-indigo-300 rounded-lg mx-4 mt-2 border border-slate-850 select-all whitespace-pre">
              {generatedCode}
            </div>

            <footer className="p-4 flex space-x-3">
              <button
                onClick={handleCopyCode}
                className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-bold rounded-xl text-white shadow shadow-indigo-600/20 cursor-pointer border border-indigo-500/30"
              >
                {copySuccess ? '✓ Copied!' : '📋 Copy to clipboard'}
              </button>
              <button
                onClick={() => setShowCodeModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-bold rounded-xl text-slate-300 cursor-pointer border border-slate-750"
              >
                Close
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="p-3 border-t border-slate-800 bg-slate-900/20 text-center">
        <p className="text-[9px] text-slate-500 font-semibold tracking-wider uppercase">FlowScribe Studio • v1.0.0</p>
      </footer>
    </div>
  );
}
