import { WorkflowStep, ElementMetadata, SelectorCandidate, isSensitiveField } from 'workflow-schema';
import { buildSelectorCandidates, getAccessibleName } from 'selector-engine';
import { AddStepMessage } from '../types/messaging';
import { showAnnotationUI } from './picker-ui';

let isListening = false;
let lastUrl = window.location.href;
let urlPollInterval: any = null;

let activeInputTimeout: any = null;
let activeInputElement: HTMLInputElement | HTMLTextAreaElement | null = null;
let activeInputStartValue = '';

/**
 * Finds the nearest interactive parent tag if a child was clicked.
 */
function findInteractiveParent(element: HTMLElement | null): HTMLElement | null {
  if (!element) return null;
  const interactiveTags = ['a', 'button', 'input', 'select', 'textarea', 'label'];
  let current: HTMLElement | null = element;
  while (current && current !== document.body) {
    if (interactiveTags.includes(current.tagName.toLowerCase())) {
      return current;
    }
    if (current.getAttribute('role') === 'button' || current.style.cursor === 'pointer') {
      return current;
    }
    current = current.parentElement;
  }
  return element;
}

/**
 * Check if the element exists in a Shadow DOM.
 */
function isInsideShadowDom(element: HTMLElement): boolean {
  return element.getRootNode() instanceof ShadowRoot;
}

/**
 * Heuristic to detect if a field contains sensitive/private information.
 */
function isSensitiveInput(element: HTMLElement): boolean {
  if (element instanceof HTMLInputElement) {
    if (element.type === 'password') return true;
  }

  const nameAttr = element.getAttribute('name') || '';
  const idAttr = element.id || '';
  const autocompleteAttr = element.getAttribute('autocomplete') || '';
  const testIdAttr = element.getAttribute('data-testid') || '';

  return isSensitiveField(nameAttr, idAttr, autocompleteAttr, testIdAttr);
}

/**
 * Constructs ElementMetadata according to standard schema definitions.
 */
function getElementMetadata(element: HTMLElement): ElementMetadata {
  const rect = element.getBoundingClientRect();
  const attributes: Record<string, string> = {};
  for (const attr of element.getAttributeNames()) {
    attributes[attr] = element.getAttribute(attr) || '';
  }

  const selectors = buildSelectorCandidates(element);
  const textContent = element.textContent?.trim();

  // Associated label lookup fallback
  let labelText: string | undefined;
  if (element.id) {
    const label = document.querySelector(`label[for="${element.id}"]`);
    labelText = label?.textContent?.trim() || undefined;
  }
  if (!labelText) {
    const parentLabel = element.closest('label');
    labelText = parentLabel?.textContent?.trim() || undefined;
  }

  const domPath = selectors.find((s) => s.reason?.includes('Structural CSS'))?.value || '';

  return {
    tagName: element.tagName.toLowerCase(),
    role: element.getAttribute('role') || undefined,
    accessibleName: getAccessibleName(element),
    label: labelText,
    text: textContent || undefined,
    attributes,
    boundingBox: {
      x: Math.round(rect.left + window.scrollX),
      y: Math.round(rect.top + window.scrollY),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    },
    domPath,
    inShadowDom: isInsideShadowDom(element),
    inIframe: window.self !== window.top,
    selectors,
  };
}

/**
 * Emits step package to background script.
 */
function sendStep(step: Omit<WorkflowStep, 'id' | 'order' | 'timestampOffsetMs'>) {
  const message: AddStepMessage = {
    type: 'ADD_STEP',
    payload: {
      step: step as any,
      timestamp: Date.now(),
    },
  };
  chrome.runtime.sendMessage(message).catch(() => {
    // Suppress error if extension context is closed
  });
}

/**
 * Formats and flushes text input updates.
 */
function sendFillStep(element: HTMLInputElement | HTMLTextAreaElement) {
  const sensitive = isSensitiveInput(element);
  const value = sensitive ? '••••••••' : element.value;

  sendStep({
    type: 'fill',
    target: getElementMetadata(element),
    value,
    sensitive,
    url: window.location.href,
  });
}

/**
 * Formats dropdown option selections.
 */
function sendSelectStep(element: HTMLSelectElement) {
  sendStep({
    type: 'select',
    target: getElementMetadata(element),
    value: element.value,
    url: window.location.href,
  });
}

let activeScrollTimeout: any = null;
let lastScrollTop = 0;
let lastScrollLeft = 0;
let scrollStartTop = 0;
let scrollStartLeft = 0;
let scrollTargetElement: HTMLElement | null = null;

/**
 * Traverses event path to find the actual originating target, including elements inside Shadow DOM.
 * Returns null if the event originated from within the FlowScribe extension UI overlay.
 */
function getDeepEventTarget(event: Event): HTMLElement | null {
  if (typeof event.composedPath === 'function') {
    const path = event.composedPath();
    
    // Ignore events from our custom UI
    if (path.some(el => {
      const e = el as HTMLElement;
      return e.id === 'flowscribe-annotation-ui-root' || e.id === 'flowscribe-picker-overlay';
    })) {
      return null;
    }

    if (path.length > 0) {
      return path[0] as HTMLElement;
    }
  }
  
  const target = event.target as HTMLElement;
  if (target && (target.id === 'flowscribe-annotation-ui-root' || target.id === 'flowscribe-picker-overlay')) {
    return null;
  }
  
  return target;
}

/**
 * Handle scroll events with debouncing.
 */
function handleScroll(event: Event) {
  const target = event.target;
  let element: HTMLElement | null = null;
  let scrollTop = 0;
  let scrollLeft = 0;

  if (target instanceof Document) {
    element = document.documentElement;
    scrollTop = window.scrollY;
    scrollLeft = window.scrollX;
  } else if (target instanceof HTMLElement) {
    element = target;
    scrollTop = target.scrollTop;
    scrollLeft = target.scrollLeft;
  }

  if (!element) return;

  if (scrollTargetElement !== element) {
    flushActiveScroll();
    scrollTargetElement = element;
    scrollStartTop = scrollTop;
    scrollStartLeft = scrollLeft;
  }

  lastScrollTop = scrollTop;
  lastScrollLeft = scrollLeft;

  clearTimeout(activeScrollTimeout);
  activeScrollTimeout = setTimeout(() => {
    flushActiveScroll();
  }, 300);
}

/**
 * Flush and record active scroll step.
 */
function flushActiveScroll() {
  if (scrollTargetElement) {
    clearTimeout(activeScrollTimeout);
    
    if (Math.abs(lastScrollTop - scrollStartTop) > 10 || Math.abs(lastScrollLeft - scrollStartLeft) > 10) {
      const isDoc = scrollTargetElement === document.documentElement;
      const targetMetadata = isDoc ? undefined : getElementMetadata(scrollTargetElement);
      const containerPath = isDoc ? 'window' : targetMetadata?.domPath;
      
      sendStep({
        type: 'scroll',
        url: window.location.href,
        target: targetMetadata,
        scroll: {
          fromY: Math.round(scrollStartTop),
          toY: Math.round(lastScrollTop),
          containerPath,
        },
      });
    }
    
    scrollTargetElement = null;
    activeScrollTimeout = null;
  }
}

/**
 * Handle key down events to capture special key strokes and shortcuts.
 */
function handleKeyDown(event: KeyboardEvent) {
  const target = getDeepEventTarget(event);
  if (!target) return;

  const modifiers: string[] = [];
  if (event.ctrlKey) modifiers.push('Control');
  if (event.altKey) modifiers.push('Alt');
  if (event.shiftKey) modifiers.push('Shift');
  if (event.metaKey) modifiers.push('Meta');

  const keyName = event.key;
  
  if (['Control', 'Alt', 'Shift', 'Meta'].includes(keyName)) {
    return;
  }

  const hasModifiers = modifiers.length > 0;
  const isSpecialKey = ['Enter', 'Escape', 'Tab'].includes(keyName);

  if (hasModifiers || isSpecialKey) {
    flushActiveInput();

    const keyCombo = hasModifiers ? `${modifiers.join('+')}+${keyName}` : keyName;
    const targetMetadata = target && target !== document.body ? getElementMetadata(target) : undefined;

    sendStep({
      type: 'keyboard',
      url: window.location.href,
      target: targetMetadata,
      key: keyCombo,
    });
  }
}

/**
 * Handle mouse clicks.
 */
function handleClick(event: MouseEvent) {
  flushActiveInput();

  const target = getDeepEventTarget(event);
  const interactiveElement = findInteractiveParent(target);
  if (!interactiveElement) return;

  if (
    interactiveElement instanceof HTMLTextAreaElement ||
    (interactiveElement instanceof HTMLInputElement &&
      !['button', 'submit', 'checkbox', 'radio', 'file', 'image', 'reset'].includes(interactiveElement.type))
  ) {
    return;
  }

  sendStep({
    type: 'click',
    target: getElementMetadata(interactiveElement),
    url: window.location.href,
  });
}

/**
 * Debounce buffer processing for key typing.
 */
function handleInput(event: Event) {
  const target = getDeepEventTarget(event);
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
    if (target instanceof HTMLInputElement && ['button', 'submit', 'checkbox', 'radio', 'file', 'image', 'reset'].includes(target.type)) {
      return;
    }

    if (activeInputElement !== target) {
      flushActiveInput();
      activeInputElement = target;
      activeInputStartValue = target.value;
    }

    clearTimeout(activeInputTimeout);
    activeInputTimeout = setTimeout(() => {
      flushActiveInput();
    }, 500);
  }
}

/**
 * Handle dropdown changes.
 */
function handleChange(event: Event) {
  const target = getDeepEventTarget(event);
  if (target instanceof HTMLSelectElement) {
    sendSelectStep(target);
  }
}

/**
 * Handle form submissions.
 */
function handleSubmit(event: SubmitEvent) {
  flushActiveInput();
  const target = getDeepEventTarget(event) as HTMLFormElement;
  sendStep({
    type: 'submit',
    target: getElementMetadata(target),
    url: window.location.href,
  });
}

/**
 * Handle blur events to immediately flush input buffer.
 */
function handleBlur(event: FocusEvent) {
  const target = getDeepEventTarget(event);
  if (activeInputElement === target) {
    flushActiveInput();
  }
}

/**
 * Flush typing buffer before unloading tab page.
 */
function handleBeforeUnload() {
  flushActiveInput();
  flushActiveScroll();
}

/**
 * Immediately flushes any active debounced input step.
 */
function flushActiveInput() {
  if (activeInputElement) {
    clearTimeout(activeInputTimeout);
    sendFillStep(activeInputElement);
    activeInputElement = null;
    activeInputTimeout = null;
  }
}

/**
 * Tracks SPA URL routing transitions via polling.
 */
function startUrlPolling() {
  stopUrlPolling();
  lastUrl = window.location.href;
  urlPollInterval = setInterval(() => {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      sendStep({
        type: 'navigate',
        url: lastUrl,
        intent: `Navigate to ${lastUrl}`,
      });
    }
  }, 200);
}

function stopUrlPolling() {
  if (urlPollInterval) {
    clearInterval(urlPollInterval);
    urlPollInterval = null;
  }
}

/**
 * Attaches event listeners.
 */
function startListening() {
  if (isListening) return;
  isListening = true;

  window.addEventListener('click', handleClick, true);
  window.addEventListener('input', handleInput, true);
  window.addEventListener('change', handleChange, true);
  window.addEventListener('submit', handleSubmit, true);
  window.addEventListener('blur', handleBlur, true);
  window.addEventListener('keydown', handleKeyDown, true);
  window.addEventListener('scroll', handleScroll, true);
  window.addEventListener('beforeunload', handleBeforeUnload);

  startUrlPolling();
}

/**
 * Detaches event listeners and flushes buffers.
 */
function stopListening() {
  if (!isListening) return;
  isListening = false;

  window.removeEventListener('click', handleClick, true);
  window.removeEventListener('input', handleInput, true);
  window.removeEventListener('change', handleChange, true);
  window.removeEventListener('submit', handleSubmit, true);
  window.removeEventListener('blur', handleBlur, true);
  window.removeEventListener('keydown', handleKeyDown, true);
  window.removeEventListener('scroll', handleScroll, true);
  window.removeEventListener('beforeunload', handleBeforeUnload);

  flushActiveInput();
  flushActiveScroll();
  stopUrlPolling();
}

// Initial script execution state setup
chrome.storage.local.get(['recordingState'], (data) => {
  if (data.recordingState === 'recording') {
    startListening();
  }
});

// Reacting to recording control state signals
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes.recordingState) {
    const newState = changes.recordingState.newValue;
    if (newState === 'recording') {
      startListening();
    } else {
      stopListening();
    }
  }
});

let pickerActive = false;
let overlayDiv: HTMLDivElement | null = null;
let hoveredElement: HTMLElement | null = null;

function createHighlightOverlay() {
  if (overlayDiv) return;
  overlayDiv = document.createElement('div');
  overlayDiv.id = 'flowscribe-picker-overlay';
  overlayDiv.style.position = 'fixed';
  overlayDiv.style.pointerEvents = 'none';
  overlayDiv.style.border = '2.5px dashed #818cf8';
  overlayDiv.style.backgroundColor = 'rgba(129, 140, 248, 0.15)';
  overlayDiv.style.zIndex = '999999';
  overlayDiv.style.transition = 'all 0.08s ease';
  document.body.appendChild(overlayDiv);
}

function removeHighlightOverlay() {
  if (overlayDiv) {
    overlayDiv.remove();
    overlayDiv = null;
  }
}

function handlePickerMouseOver(event: MouseEvent) {
  const target = getDeepEventTarget(event);
  if (!target || target === document.body || target === document.documentElement) return;
  if (target.id === 'flowscribe-picker-overlay') return;

  createHighlightOverlay();
  if (overlayDiv) {
    const rect = target.getBoundingClientRect();
    overlayDiv.style.top = `${rect.top}px`;
    overlayDiv.style.left = `${rect.left}px`;
    overlayDiv.style.width = `${rect.width}px`;
    overlayDiv.style.height = `${rect.height}px`;
    overlayDiv.style.display = 'block';
    hoveredElement = target;
  }
}

function handlePickerClick(event: MouseEvent) {
  event.preventDefault();
  event.stopPropagation();

  if (hoveredElement) {
    const targetEl = hoveredElement;
    const tagName = targetEl.tagName.toLowerCase();
    const rect = targetEl.getBoundingClientRect();

    disableTargetPicker(); // freeze the highlight overlay state

    showAnnotationUI(
      rect,
      tagName,
      (targetName) => {
        // On Save
        let targetKind: 'text' | 'table' = 'text';
        let schemaHint: Record<string, 'string'> | undefined;

        if (tagName === 'table') {
          targetKind = 'table';
          schemaHint = {};
          const headers = targetEl.querySelectorAll('th');
          headers.forEach((th, idx) => {
            const colName = th.textContent?.trim() || `column_${idx + 1}`;
            schemaHint![colName] = 'string';
          });
        }

        chrome.runtime.sendMessage({
          type: 'ADD_EXTRACTION_TARGET',
          payload: {
            target: {
              name: targetName.trim(),
              targetKind,
              element: getElementMetadata(targetEl),
              strategy: 'dom',
              schemaHint,
            },
          },
        });

        // Sync the sidepanel picker state
        chrome.runtime.sendMessage({
          type: 'TOGGLE_TARGET_PICKER',
          payload: { active: false }
        });
      },
      () => {
        // On Cancel
        chrome.runtime.sendMessage({
          type: 'TOGGLE_TARGET_PICKER',
          payload: { active: false }
        });
      }
    );
  } else {
    disableTargetPicker();
    chrome.runtime.sendMessage({
      type: 'TOGGLE_TARGET_PICKER',
      payload: { active: false }
    });
  }
}

function enableTargetPicker() {
  if (pickerActive) return;
  pickerActive = true;

  window.addEventListener('mouseover', handlePickerMouseOver, true);
  window.addEventListener('click', handlePickerClick, true);
}

function disableTargetPicker() {
  if (!pickerActive) return;
  pickerActive = false;

  window.removeEventListener('mouseover', handlePickerMouseOver, true);
  window.removeEventListener('click', handlePickerClick, true);
  removeHighlightOverlay();
  hoveredElement = null;
}

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'TOGGLE_TARGET_PICKER') {
    if (message.payload?.active) {
      enableTargetPicker();
    } else {
      disableTargetPicker();
    }
  }
});

