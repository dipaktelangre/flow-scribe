import { WorkflowStep, WorkflowRecording, ExtractionTarget } from 'workflow-schema';

/**
 * Valid action message type identifiers.
 */
export type MessageType =
  | 'START_RECORDING'
  | 'STOP_RECORDING'
  | 'ADD_STEP'
  | 'GET_STATUS'
  | 'RECORDING_STATUS_RESPONSE'
  | 'TOGGLE_TARGET_PICKER'
  | 'ADD_EXTRACTION_TARGET'
  | 'UPDATE_STEP'
  | 'REORDER_STEPS'
  | 'START_REPLAY'
  | 'PAUSE_REPLAY'
  | 'RESUME_REPLAY'
  | 'STOP_REPLAY'
  | 'EXECUTE_STEP_ON_TAB';

/**
 * Request to start recording.
 */
export interface StartRecordingMessage {
  type: 'START_RECORDING';
  payload?: {
    name?: string;
  };
}

/**
 * Request to stop recording.
 */
export interface StopRecordingMessage {
  type: 'STOP_RECORDING';
}

/**
 * Request to log a step.
 */
export interface AddStepMessage {
  type: 'ADD_STEP';
  payload: {
    step: Omit<WorkflowStep, 'order' | 'timestampOffsetMs'>;
    timestamp: number;
  };
}

/**
 * Request current recording status.
 */
export interface GetStatusMessage {
  type: 'GET_STATUS';
}

/**
 * Broadcast response containing current recording state and session metadata.
 */
export interface RecordingStatusResponseMessage {
  type: 'RECORDING_STATUS_RESPONSE';
  payload: {
    recordingState: 'idle' | 'recording' | 'paused' | 'stopped';
    currentRecording: WorkflowRecording | null;
  };
}

/**
 * Request to toggle the UI extraction element picker mode.
 */
export interface ToggleTargetPickerMessage {
  type: 'TOGGLE_TARGET_PICKER';
  payload: {
    active: boolean;
  };
}

/**
 * Request to save a selected extraction target element.
 */
export interface AddExtractionTargetMessage {
  type: 'ADD_EXTRACTION_TARGET';
  payload: {
    target: Omit<ExtractionTarget, 'id'>;
  };
}

/**
 * Request to update an existing step's editable fields.
 */
export interface UpdateStepMessage {
  type: 'UPDATE_STEP';
  payload: {
    /** ID of the step to update. */
    stepId: string;
    /** Partial update fields — only provided fields are merged. */
    updates: {
      intent?: string;
      value?: string;
      type?: WorkflowStep['type'];
      /** Index into the selectors array to promote as the preferred selector. */
      preferredSelectorIndex?: number;
    };
  };
}

/**
 * Request to reorder steps by providing the new ordered list of step IDs.
 */
export interface ReorderStepsMessage {
  type: 'REORDER_STEPS';
  payload: {
    /** Array of step IDs in the desired new order. */
    orderedStepIds: string[];
  };
}

/**
 * Request to save the current recording to IndexedDB.
 */
export interface SaveCurrentRecordingMessage {
  type: 'SAVE_CURRENT_RECORDING';
  payload: {
    name: string;
    suiteId?: string;
  };
}

/**
 * Request to load a recording from IndexedDB into the active session.
 */
export interface LoadRecordingMessage {
  type: 'LOAD_RECORDING';
  payload: {
    workflowId: string;
  };
}

/**
 * Request to discard the current active recording.
 */
export interface ClearCurrentRecordingMessage {
  type: 'CLEAR_CURRENT_RECORDING';
}

/**
 * Request to start replay of the current recording.
 */
export interface StartReplayMessage {
  type: 'START_REPLAY';
}

/**
 * Request to pause the active replay.
 */
export interface PauseReplayMessage {
  type: 'PAUSE_REPLAY';
}

/**
 * Request to resume the paused replay.
 */
export interface ResumeReplayMessage {
  type: 'RESUME_REPLAY';
}

/**
 * Request to stop/abort the active replay.
 */
export interface StopReplayMessage {
  type: 'STOP_REPLAY';
}

/**
 * Message from background to content script to execute a step on the page.
 */
export interface ExecuteStepOnTabMessage {
  type: 'EXECUTE_STEP_ON_TAB';
  payload: {
    step: WorkflowStep;
  };
}

/**
 * Union type representing all possible typed messages in the extension.
 */
export type ExtensionMessage =
  | StartRecordingMessage
  | StopRecordingMessage
  | AddStepMessage
  | GetStatusMessage
  | RecordingStatusResponseMessage
  | ToggleTargetPickerMessage
  | AddExtractionTargetMessage
  | UpdateStepMessage
  | ReorderStepsMessage
  | SaveCurrentRecordingMessage
  | LoadRecordingMessage
  | ClearCurrentRecordingMessage
  | StartReplayMessage
  | PauseReplayMessage
  | ResumeReplayMessage
  | StopReplayMessage
  | ExecuteStepOnTabMessage;
