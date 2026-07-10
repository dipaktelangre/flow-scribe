import { WorkflowStep, ElementMetadata, SelectorCandidate, isSensitiveField } from 'workflow-schema';
import { buildSelectorCandidates, getAccessibleName, findTargetElement } from 'selector-engine';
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
const lastKnownScrollPositions = new WeakMap<HTMLElement, { top: number; left: number }>();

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

  const lastKnown = lastKnownScrollPositions.get(element) || { top: 0, left: 0 };

  if (scrollTargetElement !== element) {
    flushActiveScroll();
    scrollTargetElement = element;
    scrollStartTop = lastKnown.top;
    scrollStartLeft = lastKnown.left;
  }

  lastScrollTop = scrollTop;
  lastScrollLeft = scrollLeft;

  lastKnownScrollPositions.set(element, { top: scrollTop, left: scrollLeft });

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
  // Capture Tab navigation and Escape
  const isSpecialKey = ['Enter', 'Escape', 'Tab', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(keyName);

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
 * Handle double clicks.
 */
function handleDoubleClick(event: MouseEvent) {
  flushActiveInput();

  const target = getDeepEventTarget(event);
  const interactiveElement = findInteractiveParent(target);
  if (!interactiveElement) return;

  sendStep({
    type: 'dblclick',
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
 * Handle focus out events to immediately flush input buffer, more reliable than blur.
 */
function handleFocusOut(event: FocusEvent) {
  const target = getDeepEventTarget(event);
  if (activeInputElement === target) {
    // Check if the element was detached/removed from the DOM (e.g. Astro/React hydration)
    if (target && !target.isConnected) {
      const selectors = buildSelectorCandidates(target);
      let newElement: HTMLElement | null = null;
      for (const sel of selectors) {
        try {
          const found = document.querySelector(sel.value) as HTMLElement;
          if (found && found.isConnected) {
            newElement = found;
            break;
          }
        } catch {}
      }

      if (newElement && (newElement instanceof HTMLInputElement || newElement instanceof HTMLTextAreaElement)) {
        activeInputElement = newElement;
        newElement.focus();
        
        // Restore cursor position if supported
        if ('selectionStart' in newElement && 'selectionStart' in target) {
          const start = (target as any).selectionStart;
          const end = (target as any).selectionEnd;
          if (typeof start === 'number' && typeof end === 'number') {
            (newElement as any).setSelectionRange(start, end);
          }
        }
        return; // Avoid flushing the step since typing continues on the hydrated element
      }
    }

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
  window.addEventListener('dblclick', handleDoubleClick, true);
  window.addEventListener('input', handleInput, true);
  window.addEventListener('change', handleChange, true);
  window.addEventListener('submit', handleSubmit, true);
  window.addEventListener('focusout', handleFocusOut, true);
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
  window.removeEventListener('dblclick', handleDoubleClick, true);
  window.removeEventListener('input', handleInput, true);
  window.removeEventListener('change', handleChange, true);
  window.removeEventListener('submit', handleSubmit, true);
  window.removeEventListener('focusout', handleFocusOut, true);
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



/**
 * Render a visual highlight overlay on the element.
 */
function highlightReplayElement(element: HTMLElement): Promise<void> {
  return new Promise((resolve) => {
    const rect = element.getBoundingClientRect();
    const highlight = document.createElement('div');
    highlight.id = 'flowscribe-replay-highlight';
    highlight.style.position = 'fixed';
    highlight.style.pointerEvents = 'none';
    highlight.style.border = '3px solid #10b981';
    highlight.style.boxShadow = '0 0 15px #10b981, inset 0 0 15px #10b981';
    highlight.style.backgroundColor = 'rgba(16, 185, 129, 0.1)';
    highlight.style.borderRadius = '6px';
    highlight.style.zIndex = '9999999';
    highlight.style.left = `${rect.left + window.scrollX}px`;
    highlight.style.top = `${rect.top + window.scrollY}px`;
    highlight.style.width = `${rect.width}px`;
    highlight.style.height = `${rect.height}px`;
    highlight.style.transition = 'all 0.3s ease';

    document.body.appendChild(highlight);

    setTimeout(() => {
      highlight.style.opacity = '0';
      setTimeout(() => {
        highlight.remove();
      }, 300);
    }, 500);

    // Resolve after highlight starts to keep execution responsive
    setTimeout(resolve, 300);
  });
}

/**
 * Simulates a single action on the target element or document.
 */
async function simulateAction(step: WorkflowStep): Promise<void> {
  if (step.type === 'navigate') {
    // Navigation is handled at background level
    return;
  }

  // Determine target element with retry polling
  let element: HTMLElement | null = null;
  const needsTarget = !['scroll', 'wait'].includes(step.type);
  
  if (step.target?.selectors && needsTarget) {
    const maxRetries = 25; // 25 * 200ms = 5000ms
    for (let i = 0; i < maxRetries; i++) {
      element = findTargetElement(step.target.selectors);
      if (element) break;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }

  // For keyboard events, fall back to the currently active element or document body
  // This handles cases where the keyboard target was the page itself (e.g., pressing Enter on a search)
  if (!element && step.type === 'keyboard') {
    element = (document.activeElement as HTMLElement) || document.body;
  }

  if (!element && needsTarget) {
    throw new Error(`Target element not found for action ${step.type}`);
  }

  if (element) {
    element.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    // Small delay to allow scroll animation to complete
    await new Promise((resolve) => setTimeout(resolve, 150));
    
    // Simulate mouse movement over the element to trigger visibility/hover states
    const rect = element.getBoundingClientRect();
    const clientX = rect.left + rect.width / 2;
    const clientY = rect.top + rect.height / 2;
    element.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, cancelable: true, clientX, clientY }));
    element.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, cancelable: true, clientX, clientY }));
    
    await highlightReplayElement(element);
  }

  switch (step.type) {
    case 'click': {
      if (!element) return;
      element.focus();
      const rect = element.getBoundingClientRect();
      const clickX = rect.left + rect.width / 2;
      const clickY = rect.top + rect.height / 2;
      element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: clickX, clientY: clickY }));
      element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, clientX: clickX, clientY: clickY }));
      element.click();
      break;
    }
    case 'dblclick': {
      if (!element) return;
      element.focus();
      element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
      element.click();
      element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
      element.click();
      element.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
      break;
    }
    case 'fill': {
      if (!element) return;
      element.focus();
      // Small delay after focus to let focus handlers settle
      await new Promise((resolve) => setTimeout(resolve, 50));
      
      const targetInput = element as HTMLInputElement | HTMLTextAreaElement;
      const val = step.value || '';
      
      // Use native prototype setter to bypass framework overrides (React, Vue, Angular).
      // Direct `.value = x` is silently ignored by React's synthetic event system.
      const nativeSetter = element instanceof HTMLTextAreaElement
        ? Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set
        : Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
      
      if (nativeSetter) {
        nativeSetter.call(targetInput, val);
      } else {
        // Fallback if native setter unavailable
        targetInput.value = val;
      }
      
      // Dispatch input event with proper InputEvent type for maximum compatibility
      element.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: val }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
      
      // Dispatch key events to trigger autocomplete frameworks (like Google Search, React, etc.)
      if (val.length > 0) {
        const lastChar = val[val.length - 1];
        element.dispatchEvent(new KeyboardEvent('keydown', { key: lastChar, bubbles: true }));
        element.dispatchEvent(new KeyboardEvent('keypress', { key: lastChar, bubbles: true }));
        element.dispatchEvent(new KeyboardEvent('keyup', { key: lastChar, bubbles: true }));
      }
      
      // NOTE: We specifically DO NOT call element.blur() here. 
      // Blurring the input immediately causes autocomplete dropdowns to disappear,
      // which breaks subsequent click steps on the dropdown items.
      break;
    }
    case 'select': {
      if (!element) return;
      element.focus();
      (element as HTMLSelectElement).value = step.value || '';
      element.dispatchEvent(new Event('change', { bubbles: true }));
      element.blur();
      break;
    }
    case 'scroll': {
      if (step.scroll) {
        const containerPath = step.scroll.containerPath;
        // 'window' or empty means scroll the main window
        if (!containerPath || containerPath === 'window') {
          window.scrollTo({ top: step.scroll.toY, behavior: 'smooth' });
        } else {
          let container: Element | null = null;
          try {
            container = document.querySelector(containerPath);
          } catch (e) {
            console.warn('Invalid scroll container path, falling back to window:', containerPath);
          }
          if (container) {
            container.scrollTo({ top: step.scroll.toY, behavior: 'smooth' });
          } else {
            // Fallback: scroll window if container not found
            window.scrollTo({ top: step.scroll.toY, behavior: 'smooth' });
          }
        }
      } else if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      }
      // Wait for smooth scroll animation to complete
      await new Promise((resolve) => setTimeout(resolve, 400));
      break;
    }
    case 'keyboard': {
      // element is guaranteed non-null here (we fell back to activeElement/body above)
      const keyTarget = element || document.body;
      keyTarget.focus();
      const keys = (step.key || '').split('+');
      const key = keys[keys.length - 1];
      const ctrlKey = keys.includes('Control');
      const altKey = keys.includes('Alt');
      const shiftKey = keys.includes('Shift');
      const metaKey = keys.includes('Meta');

      // Dispatch the key events (for any JS listeners on the page)
      keyTarget.dispatchEvent(new KeyboardEvent('keydown', { key, ctrlKey, altKey, shiftKey, metaKey, bubbles: true }));
      keyTarget.dispatchEvent(new KeyboardEvent('keypress', { key, ctrlKey, altKey, shiftKey, metaKey, bubbles: true }));
      keyTarget.dispatchEvent(new KeyboardEvent('keyup', { key, ctrlKey, altKey, shiftKey, metaKey, bubbles: true }));

      // Synthetic keyboard events are "untrusted" — the browser will NOT perform
      // default actions (Tab focus movement, Enter submit) for them. 
      // We must manually replicate those behaviors.
      if (key === 'Tab') {
        // Programmatically move focus to the next/previous focusable element
        const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
        const allFocusable = Array.from(document.querySelectorAll(focusableSelector)) as HTMLElement[];
        const currentIdx = allFocusable.indexOf(keyTarget);
        if (currentIdx !== -1) {
          const nextIdx = shiftKey
            ? (currentIdx - 1 + allFocusable.length) % allFocusable.length
            : (currentIdx + 1) % allFocusable.length;
          const nextEl = allFocusable[nextIdx];
          if (nextEl) {
            // Blur current, focus next — replicating native Tab behavior
            keyTarget.blur();
            nextEl.focus();
          }
        }
      } else if (key === 'Enter' && !ctrlKey && !altKey && !metaKey) {
        // Enter submits the nearest form if the target is an input inside a form
        if (keyTarget instanceof HTMLInputElement) {
          const form = keyTarget.closest('form');
          if (form) {
            form.requestSubmit();
          }
        }
        // Enter on a button/link triggers click
        if (keyTarget instanceof HTMLButtonElement || keyTarget instanceof HTMLAnchorElement) {
          keyTarget.click();
        }
      }
      break;
    }
    case 'submit': {
      if (!element) return;
      const form = element instanceof HTMLFormElement ? element : element.closest('form');
      if (form) {
        const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
        form.dispatchEvent(submitEvent);
        if (!submitEvent.defaultPrevented) {
          form.submit();
        }
      } else {
        element.click();
      }
      break;
    }
    case 'wait': {
      const ms = step.value ? parseInt(step.value, 10) : 1000;
      await new Promise((resolve) => setTimeout(resolve, ms));
      break;
    }
  }
}

let postMessagePromiseResolver: ((value: any) => void) | null = null;

window.addEventListener('message', (event) => {
  if (!event.data) return;

  if (event.data.type === 'FORWARD_EXECUTE_STEP') {
    const { step } = event.data;
    simulateAction(step)
      .then(() => {
        // Cast event.source to any since MessageEventSource can be MessagePort/ServiceWorker, but in window message listener it is WindowProxy taking targetOrigin.
        (event.source as any)?.postMessage({ type: 'FORWARD_EXECUTE_STEP_RESPONSE', ok: true }, '*');
      })
      .catch((err) => {
        // If this iframe also contains subframes, try forwarding recursively
        const subIframes = Array.from(document.querySelectorAll('iframe'));
        if (subIframes.length > 0) {
          forwardToIframes(step)
            .then((res) => {
              // Cast event.source to any since MessageEventSource can be MessagePort/ServiceWorker, but in window message listener it is WindowProxy taking targetOrigin.
              (event.source as any)?.postMessage({ type: 'FORWARD_EXECUTE_STEP_RESPONSE', ...res }, '*');
            });
        } else {
          // Cast event.source to any since MessageEventSource can be MessagePort/ServiceWorker, but in window message listener it is WindowProxy taking targetOrigin.
          (event.source as any)?.postMessage({ type: 'FORWARD_EXECUTE_STEP_RESPONSE', ok: false, error: err.message }, '*');
        }
      });
  } else if (event.data.type === 'FORWARD_EXECUTE_STEP_RESPONSE') {
    if (event.data.ok) {
      if (postMessagePromiseResolver) {
        postMessagePromiseResolver({ ok: true });
        postMessagePromiseResolver = null;
      }
    }
  }
});

async function forwardToIframes(step: any): Promise<{ ok: boolean; error?: string }> {
  return new Promise((resolve) => {
    let resolved = false;

    postMessagePromiseResolver = (val) => {
      resolved = true;
      resolve(val);
    };

    // Timeout after 5 seconds
    const timeoutId = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolve({ ok: false, error: 'Replay timed out in subframes' });
      }
    }, 5000);

    const iframes = Array.from(document.querySelectorAll('iframe'));
    if (iframes.length === 0) {
      resolve({ ok: false, error: 'No subframes found to forward action' });
      return;
    }

    for (const iframe of iframes) {
      if (iframe.contentWindow) {
        iframe.contentWindow.postMessage({ type: 'FORWARD_EXECUTE_STEP', step }, '*');
      }
    }
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'TOGGLE_TARGET_PICKER') {
    if (message.payload?.active) {
      enableTargetPicker();
    } else {
      disableTargetPicker();
    }
  } else if (message.type === 'EXECUTE_STEP_ON_TAB') {
    const step = message.payload.step;
    simulateAction(step)
      .then(() => {
        sendResponse({ ok: true });
      })
      .catch((err) => {
        // If we are in the main frame, and the action failed/needs target inside an iframe:
        if (window.self === window.top && step.target?.inIframe) {
          forwardToIframes(step)
            .then((res) => sendResponse(res))
            .catch((e) => sendResponse({ ok: false, error: e.message || 'Iframe forward error' }));
        } else {
          sendResponse({ ok: false, error: err.message || 'Unknown execution error' });
        }
      });
    return true; // Keep response channel open async
  }
});

