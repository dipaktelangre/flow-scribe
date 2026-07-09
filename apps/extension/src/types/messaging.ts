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
  | 'ADD_EXTRACTION_TARGET';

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
 * Union type representing all possible typed messages in the extension.
 */
export type ExtensionMessage =
  | StartRecordingMessage
  | StopRecordingMessage
  | AddStepMessage
  | GetStatusMessage
  | RecordingStatusResponseMessage
  | ToggleTargetPickerMessage
  | AddExtractionTargetMessage;
