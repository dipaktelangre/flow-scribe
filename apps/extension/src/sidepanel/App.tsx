import React, { useState, useEffect } from 'react';
import { WorkflowRecording, WorkflowStep } from 'workflow-schema';
import Header from './components/Header';
import RecordingControls from './components/RecordingControls';
import StepTimeline from './components/StepTimeline';
import CodeExportModal from './components/CodeExportModal';
import StepEditModal, { StepEditUpdates } from './components/StepEditModal';
import SuiteManager from './components/SuiteManager';
import SaveRecordingModal from './components/SaveRecordingModal';

/**
 * Main application component for the FlowScribe Studio side panel.
 * Composes Header, RecordingControls, StepTimeline, and CodeExportModal.
 */
export default function App() {
  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState<WorkflowRecording | null>(null);
  const [isPickerActive, setIsPickerActive] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [editingStep, setEditingStep] = useState<WorkflowStep | null>(null);
  const [replayState, setReplayState] = useState<{
    status: 'idle' | 'playing' | 'paused' | 'success' | 'failure';
    currentStepIndex: number;
    currentStepId: string | null;
    error?: string;
    stepStatuses: Record<string, 'pending' | 'success' | 'failure'>;
  }>({
    status: 'idle',
    currentStepIndex: 0,
    currentStepId: null,
    stepStatuses: {},
  });

  // Phase 5: Suite and View state
  const [viewMode, setViewMode] = useState<'studio' | 'library'>('studio');
  const [showSaveModal, setShowSaveModal] = useState(false);

  // Sync state from storage on mount and listen to updates
  useEffect(() => {
    chrome.storage.local.get(['recordingState', 'currentRecording', 'replayState'], (data) => {
      setIsRecording(data.recordingState === 'recording');
      setRecording(data.currentRecording || null);
      if (data.replayState) {
        setReplayState(data.replayState);
      }
    });

    const handleStorageChange = (changes: Record<string, chrome.storage.StorageChange>, areaName: string) => {
      if (areaName === 'local') {
        if (changes.recordingState) {
          setIsRecording(changes.recordingState.newValue === 'recording');
        }
        if (changes.currentRecording) {
          setRecording(changes.currentRecording.newValue || null);
        }
        if (changes.replayState) {
          setReplayState(
            changes.replayState.newValue || {
              status: 'idle',
              currentStepIndex: 0,
              currentStepId: null,
              stepStatuses: {},
            }
          );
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
      payload: { active: nextActive },
    });
  };

  const deleteStep = async (stepId: string) => {
    const data = await chrome.storage.local.get(['currentRecording']);
    if (data.currentRecording) {
      const rec = data.currentRecording as WorkflowRecording;
      const filtered = rec.steps.filter((s) => s.id !== stepId);
      filtered.forEach((step, idx) => {
        step.order = idx + 1;
      });
      rec.steps = filtered;
      await chrome.storage.local.set({ currentRecording: rec });
    }
  };

  const handleExport = () => {
    if (recording) {
      setShowCodeModal(true);
    }
  };

  const handleEditStep = (step: WorkflowStep) => {
    setEditingStep(step);
  };

  const handleSaveStepEdit = (stepId: string, updates: StepEditUpdates) => {
    chrome.runtime.sendMessage({
      type: 'UPDATE_STEP',
      payload: { stepId, updates },
    });
  };

  const handleSaveRecording = (name: string, suiteId?: string) => {
    chrome.runtime.sendMessage({
      type: 'SAVE_CURRENT_RECORDING',
      payload: { name, suiteId },
    });
    setShowSaveModal(false);
    setViewMode('library');
  };

  const handleClearRecording = () => {
    if (confirm('Discard current recording?')) {
      chrome.runtime.sendMessage({ type: 'CLEAR_CURRENT_RECORDING' });
    }
  };

  const handleLoadRecording = (workflowId: string) => {
    chrome.runtime.sendMessage({
      type: 'LOAD_RECORDING',
      payload: { workflowId },
    });
    setViewMode('studio');
  };

  const handleStartReplay = () => {
    chrome.runtime.sendMessage({ type: 'START_REPLAY' });
  };

  const handlePauseReplay = () => {
    chrome.runtime.sendMessage({ type: 'PAUSE_REPLAY' });
  };

  const handleResumeReplay = () => {
    chrome.runtime.sendMessage({ type: 'RESUME_REPLAY' });
  };

  const handleStopReplay = () => {
    chrome.runtime.sendMessage({ type: 'STOP_REPLAY' });
  };

  const steps = recording?.steps || [];

  if (viewMode === 'library') {
    return (
      <SuiteManager
        onLoadRecording={handleLoadRecording}
        onClose={() => setViewMode('studio')}
      />
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-100 font-sans overflow-hidden">
      {/* Sticky header */}
      <Header isRecording={isRecording} onOpenLibrary={() => setViewMode('library')} />

      {/* Compact toolbar strip */}
      <RecordingControls
        isRecording={isRecording}
        isPickerActive={isPickerActive}
        stepCount={steps.length}
        replayStatus={replayState.status}
        onToggleRecording={toggleRecording}
        onTogglePicker={togglePicker}
        onExport={handleExport}
        onSave={() => setShowSaveModal(true)}
        onClear={handleClearRecording}
        onGoHome={() => chrome.runtime.sendMessage({ type: 'CLEAR_CURRENT_RECORDING' })}
        onStartReplay={handleStartReplay}
        onPauseReplay={handlePauseReplay}
        onResumeReplay={handleResumeReplay}
        onStopReplay={handleStopReplay}
      />

      {/* Timeline — sole scrollable region */}
      <main className="flex-1 flex flex-col min-h-0">
        <StepTimeline
          steps={steps}
          extractionTargetCount={recording?.extractionTargets?.length || 0}
          sensitiveFieldsMasked={recording?.privacy?.sensitiveFieldsMasked || 0}
          replayState={replayState}
          onDeleteStep={deleteStep}
          onEditStep={handleEditStep}
          onLoadRecording={handleLoadRecording}
        />
      </main>

      {/* Minimal footer */}
      <footer className="px-3 py-1.5 border-t border-slate-800/40 bg-slate-900/20 text-center">
        <p className="text-[8px] text-slate-600 font-medium tracking-wider uppercase">
          FlowScribe v1.0
        </p>
      </footer>

      {showCodeModal && recording && (
        <CodeExportModal
          recording={recording}
          onClose={() => setShowCodeModal(false)}
        />
      )}

      {editingStep && (
        <StepEditModal
          step={editingStep}
          onClose={() => setEditingStep(null)}
          onSave={handleSaveStepEdit}
        />
      )}

      {showSaveModal && (
        <SaveRecordingModal
          onClose={() => setShowSaveModal(false)}
          onSave={handleSaveRecording}
        />
      )}
    </div>
  );
}
