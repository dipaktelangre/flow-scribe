import { WorkflowRecording, WorkflowStep } from 'workflow-schema';
import { ExtensionMessage, RecordingStatusResponseMessage } from '../types/messaging';
import { db } from './db';

chrome.runtime.onInstalled.addListener(() => {
  console.log('FlowScribe Extension Installed!');
  chrome.storage.local.get(['recordingState', 'currentRecording'], (data) => {
    if (!data.recordingState) {
      chrome.storage.local.set({
        recordingState: 'idle',
        currentRecording: null,
      });
    }
  });
});

chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error('Error setting panel behavior:', error));

/**
 * Broadcasts status update to other extension contexts (popup, side panel).
 */
async function broadcastStatus() {
  const data = await chrome.storage.local.get(['recordingState', 'currentRecording']);
  const state = data.recordingState || 'idle';
  const recording = data.currentRecording || null;

  const response: RecordingStatusResponseMessage = {
    type: 'RECORDING_STATUS_RESPONSE',
    payload: {
      recordingState: state,
      currentRecording: recording,
    },
  };

  chrome.runtime.sendMessage(response).catch(() => {
    // Suppress error if no listeners are present
  });
}

/**
 * Handles extension control and event capture messages.
 */
chrome.runtime.onMessage.addListener((messageObj, sender, sendResponse) => {
  const message = messageObj as ExtensionMessage;

  handleMessage(message, sender)
    .then((response) => {
      if (response !== undefined) {
        sendResponse(response);
      }
    })
    .catch((error) => {
      console.error('Error handling message:', error);
    });

  return true; // Keep message channel open for async response
});

/**
 * Main message handler processing commands.
 */
async function handleMessage(message: ExtensionMessage, sender: chrome.runtime.MessageSender) {
  switch (message.type) {
    case 'START_RECORDING': {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const activeTab = tabs[0];
      const startUrl = activeTab?.url || '';

      const name = message.payload?.name || `Recording - ${new Date().toLocaleString()}`;

      const initialRecording: WorkflowRecording = {
        schemaVersion: '1.0.0',
        workflowId: crypto.randomUUID(),
        name,
        startUrl,
        createdAt: new Date().toISOString(),
        browser: {
          name: 'Chrome',
          userAgent: navigator.userAgent || 'Mozilla/5.0 Chrome',
          viewport: {
            width: activeTab?.width || 1280,
            height: activeTab?.height || 720,
          },
        },
        steps: [],
        extractionTargets: [],
        networkMappings: [],
        privacy: {
          maskingRules: ['password', 'secret', 'cvv', 'card'],
          sensitiveFieldsMasked: 0,
        },
      };

      const initialStep: WorkflowStep = {
        id: crypto.randomUUID(),
        order: 1,
        type: 'navigate',
        intent: `Navigate to ${startUrl}`,
        timestampOffsetMs: 0,
        url: startUrl,
      };
      initialRecording.steps.push(initialStep);

      await chrome.storage.local.set({
        recordingState: 'recording',
        currentRecording: initialRecording,
      });

      await broadcastStatus();
      return { ok: true };
    }

    case 'STOP_RECORDING': {
      await chrome.storage.local.set({
        recordingState: 'idle',
      });
      await broadcastStatus();
      return { ok: true };
    }

    case 'ADD_STEP': {
      const data = await chrome.storage.local.get(['recordingState', 'currentRecording']);
      if (data.recordingState !== 'recording' || !data.currentRecording) {
        return { ok: false, reason: 'Not currently recording' };
      }

      const recording = data.currentRecording as WorkflowRecording;
      const { step, timestamp } = message.payload;

      if (step.type === 'navigate') {
        const lastStep = recording.steps[recording.steps.length - 1];
        if (lastStep && lastStep.type === 'navigate' && lastStep.url === step.url) {
          return { ok: true, reason: 'Duplicate navigation step ignored' };
        }
      }

      const startMs = new Date(recording.createdAt).getTime();
      const offset = Math.max(0, timestamp - startMs);

      const completedStep: WorkflowStep = {
        ...step,
        id: crypto.randomUUID(),
        order: recording.steps.length + 1,
        timestampOffsetMs: offset,
      };

      recording.steps.push(completedStep);

      if (step.sensitive) {
        recording.privacy.sensitiveFieldsMasked = (recording.privacy.sensitiveFieldsMasked || 0) + 1;
      }

      await chrome.storage.local.set({ currentRecording: recording });
      await broadcastStatus();

      // Smart screenshot capture: auto-capture for meaningful interaction steps
      const screenshotStepTypes = ['navigate', 'click', 'dblclick', 'fill', 'select', 'submit'];
      if (screenshotStepTypes.includes(completedStep.type)) {
        captureScreenshot(recording.workflowId, completedStep.id).catch((err) => {
          console.warn('Screenshot capture failed:', err);
        });
      }

      return { ok: true };
    }

    case 'GET_STATUS': {
      const data = await chrome.storage.local.get(['recordingState', 'currentRecording']);
      return {
        recordingState: data.recordingState || 'idle',
        currentRecording: data.currentRecording || null,
      };
    }

    case 'TOGGLE_TARGET_PICKER': {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const activeTab = tabs[0];
      if (activeTab?.id) {
        chrome.tabs.sendMessage(activeTab.id, message).catch(() => {
          // Suppress error if content script is not loaded
        });
      }
      return { ok: true };
    }

    case 'ADD_EXTRACTION_TARGET': {
      const data = await chrome.storage.local.get(['recordingState', 'currentRecording']);
      if (!data.currentRecording) {
        return { ok: false, reason: 'No active recording' };
      }
      const recording = data.currentRecording as WorkflowRecording;
      const target = {
        ...message.payload.target,
        id: crypto.randomUUID(),
      };
      recording.extractionTargets.push(target);
      await chrome.storage.local.set({ currentRecording: recording });
      await broadcastStatus();
      return { ok: true };
    }

    case 'UPDATE_STEP': {
      const data = await chrome.storage.local.get(['currentRecording']);
      if (!data.currentRecording) {
        return { ok: false, reason: 'No active recording' };
      }
      const recording = data.currentRecording as WorkflowRecording;
      const stepIndex = recording.steps.findIndex((s) => s.id === message.payload.stepId);
      if (stepIndex === -1) {
        return { ok: false, reason: 'Step not found' };
      }
      const step = recording.steps[stepIndex];
      const { updates } = message.payload;

      if (updates.intent !== undefined) {
        step.intent = updates.intent;
      }
      if (updates.value !== undefined) {
        step.value = updates.value;
      }
      if (updates.type !== undefined) {
        step.type = updates.type;
      }
      // Promote a preferred selector to the front of the selectors array
      if (updates.preferredSelectorIndex !== undefined && step.target?.selectors) {
        const idx = updates.preferredSelectorIndex;
        if (idx >= 0 && idx < step.target.selectors.length) {
          const [promoted] = step.target.selectors.splice(idx, 1);
          step.target.selectors.unshift(promoted);
        }
      }

      recording.steps[stepIndex] = step;
      await chrome.storage.local.set({ currentRecording: recording });
      await broadcastStatus();
      return { ok: true };
    }

    case 'REORDER_STEPS': {
      const data = await chrome.storage.local.get(['currentRecording']);
      if (!data.currentRecording) {
        return { ok: false, reason: 'No active recording' };
      }
      const recording = data.currentRecording as WorkflowRecording;
      const { orderedStepIds } = message.payload;

      // Rebuild the steps array in the new order
      const stepMap = new Map(recording.steps.map((s) => [s.id, s]));
      const reordered: WorkflowStep[] = [];
      for (const id of orderedStepIds) {
        const step = stepMap.get(id);
        if (step) {
          reordered.push(step);
        }
      }
      // Re-assign order numbers
      reordered.forEach((step, idx) => {
        step.order = idx + 1;
      });
      recording.steps = reordered;
      await chrome.storage.local.set({ currentRecording: recording });
      await broadcastStatus();
      return { ok: true };
    }

    case 'SAVE_CURRENT_RECORDING': {
      const data = await chrome.storage.local.get(['recordingState', 'currentRecording']);
      if (!data.currentRecording) {
        return { ok: false, reason: 'No active recording' };
      }
      const recording = data.currentRecording as WorkflowRecording;
      const { name, suiteId } = message.payload;

      await db.recordings.put({
        workflowId: recording.workflowId,
        suiteId,
        name,
        recording,
        createdAt: recording.createdAt,
        updatedAt: new Date().toISOString(),
      });

      // Clear the current active session
      await chrome.storage.local.set({ recordingState: 'idle', currentRecording: null });
      await broadcastStatus();
      return { ok: true };
    }

    case 'LOAD_RECORDING': {
      const record = await db.recordings.get(message.payload.workflowId);
      if (!record) {
        return { ok: false, reason: 'Recording not found' };
      }
      await chrome.storage.local.set({
        recordingState: 'stopped',
        currentRecording: record.recording,
      });
      await broadcastStatus();
      return { ok: true };
    }

    case 'CLEAR_CURRENT_RECORDING': {
      await chrome.storage.local.set({ recordingState: 'idle', currentRecording: null });
      await broadcastStatus();
      return { ok: true };
    }

    default:
      return undefined;
  }
}

/**
 * Handle tab navigation/update events to record navigate steps automatically.
 */
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.url) {
    const data = await chrome.storage.local.get(['recordingState', 'currentRecording']);
    if (data.recordingState === 'recording' && data.currentRecording) {
      const recording = data.currentRecording as WorkflowRecording;
      const lastStep = recording.steps[recording.steps.length - 1];

      if (lastStep && lastStep.type === 'navigate' && lastStep.url === changeInfo.url) {
        return;
      }

      const newStep: WorkflowStep = {
        id: crypto.randomUUID(),
        order: recording.steps.length + 1,
        type: 'navigate',
        intent: `Navigate to ${changeInfo.url}`,
        timestampOffsetMs: Date.now() - new Date(recording.createdAt).getTime(),
        url: changeInfo.url,
      };

      recording.steps.push(newStep);
      await chrome.storage.local.set({ currentRecording: recording });
      await broadcastStatus();
    }
  }
});

/**
 * Handle network traffic correlations dynamically.
 */
async function handleNetworkRequest(details: chrome.webRequest.WebRequestBodyDetails) {
  if (!['xmlhttprequest', 'ping', 'other'].includes(details.type)) {
    return;
  }

  const url = details.url;
  if (url.includes('localhost') || url.includes('127.0.0.1') || url.startsWith('chrome-extension:')) {
    return;
  }

  const data = await chrome.storage.local.get(['recordingState', 'currentRecording']);
  if (data.recordingState === 'recording' && data.currentRecording) {
    const recording = data.currentRecording as WorkflowRecording;
    if (recording.steps.length === 0) return;

    const lastStep = recording.steps[recording.steps.length - 1];
    const stepTime = new Date(recording.createdAt).getTime() + lastStep.timestampOffsetMs;
    const now = Date.now();

    if (Math.abs(now - stepTime) < 1500) {
      const exists = recording.networkMappings.some(
        (m) => m.triggeredByStepId === lastStep.id && m.urlPattern === url
      );

      if (!exists) {
        const mappingId = crypto.randomUUID();
        let classification: 'possible-data-source' | 'auth' | 'telemetry' | 'other' = 'other';
        
        if (url.includes('telemetry') || url.includes('analytics') || url.includes('doubleclick')) {
          classification = 'telemetry';
        } else if (url.includes('login') || url.includes('oauth') || url.includes('auth')) {
          classification = 'auth';
        } else if (details.method === 'GET' && (url.includes('/api/') || url.includes('.json'))) {
          classification = 'possible-data-source';
        }

        recording.networkMappings.push({
          id: mappingId,
          triggeredByStepId: lastStep.id,
          method: details.method,
          urlPattern: url,
          classification,
        });

        if (!lastStep.networkRequestIds) {
          lastStep.networkRequestIds = [];
        }
        lastStep.networkRequestIds.push(mappingId);

        await chrome.storage.local.set({ currentRecording: recording });
        await broadcastStatus();
      }
    }
  }
}

chrome.webRequest.onBeforeRequest.addListener(
  (details) => {
    handleNetworkRequest(details).catch((err) => console.error('Network listener error:', err));
  },
  { urls: ['<all_urls>'] }
);

/**
 * Captures a screenshot of the active tab and stores it in IndexedDB.
 * Updates the step's screenshotRef field in the current recording.
 *
 * Uses chrome.tabs.captureVisibleTab which requires the activeTab permission.
 */
async function captureScreenshot(workflowId: string, stepId: string): Promise<void> {
  try {
    // Small delay to let the page render after the action
    await new Promise((resolve) => setTimeout(resolve, 250));

    const dataUrl = await chrome.tabs.captureVisibleTab(undefined as any, {
      format: 'png',
      quality: 80,
    });

    const screenshotId = crypto.randomUUID();

    // Store in IndexedDB
    await db.screenshots.put({
      id: screenshotId,
      workflowId,
      stepId,
      dataUrl,
      createdAt: new Date().toISOString(),
    });

    // Update the step's screenshotRef in chrome.storage.local
    const data = await chrome.storage.local.get(['currentRecording']);
    if (data.currentRecording) {
      const recording = data.currentRecording as WorkflowRecording;
      const step = recording.steps.find((s) => s.id === stepId);
      if (step) {
        step.screenshotRef = screenshotId;
        await chrome.storage.local.set({ currentRecording: recording });
      }
    }
  } catch (err) {
    // Non-fatal: screenshot capture can fail if tab is not focusable
    console.warn(`Screenshot capture skipped for step ${stepId}:`, err);
  }
}

