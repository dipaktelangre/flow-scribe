import { SelectorCandidate } from 'workflow-schema';
import { getAccessibleName } from './accessible-name.js';
import { calculateStabilityMultiplier } from './stability-scorer.js';

export * from './accessible-name.js';
export * from './stability-scorer.js';
export * from './resolver.js';

/**
 * Checks if a selector uniquely queries exactly one element under the target root.
 * 
 * @param selector The CSS selector string to test.
 * @param root The query root context (Document or ShadowRoot).
 * @returns true if the element match is unique.
 */
function isUnique(selector: string, root: Document | ShadowRoot): boolean {
  try {
    return root.querySelectorAll(selector).length === 1;
  } catch {
    return false;
  }
}

/**
 * Computes a standard absolute XPath for a DOM element.
 * 
 * @param element The target element.
 * @returns The XPath query string.
 */
function getXPath(element: Element): string {
  if (element.id && !/[a-zA-Z0-9]+-\d+/.test(element.id)) {
    return `//*[@id="${element.id}"]`;
  }
  const paths: string[] = [];
  let current: Element | null = element;
  while (current && current.nodeType === Node.ELEMENT_NODE) {
    let index = 0;
    let sibling = current.previousElementSibling;
    while (sibling) {
      if (sibling.nodeName === current.nodeName) {
        index++;
      }
      sibling = sibling.previousElementSibling;
    }
    const tagName = current.nodeName.toLowerCase();
    const pathIndex = index > 0 ? `[${index + 1}]` : '';
    paths.unshift(`${tagName}${pathIndex}`);
    current = current.parentElement;
  }
  return `/${paths.join('/')}`;
}

/**
 * Computes a structural DOM CSS path selector.
 * 
 * @param element The target element.
 * @returns The CSS path string.
 */
function getDOMPath(element: Element): string {
  const path: string[] = [];
  let current: Element | null = element;
  while (current && current.tagName.toLowerCase() !== 'body' && current.parentElement) {
    let segment = current.tagName.toLowerCase();
    if (current.id && !/[a-zA-Z0-9]+-\d+/.test(current.id)) {
      try {
        segment += `#${CSS.escape(current.id)}`;
      } catch {
        segment += `#${current.id}`;
      }
      path.unshift(segment);
      break;
    } else {
      const index = Array.from(current.parentElement.children).indexOf(current);
      segment += `:nth-child(${index + 1})`;
    }
    path.unshift(segment);
    current = current.parentElement;
  }
  return path.join(' > ');
}

/**
 * Formats a clean role selector (e.g. role=button[name="Submit"]).
 * 
 * @param role The ARIA role string.
 * @param name The accessible name string.
 * @returns Formatted Playwright-style selector.
 */
function formatRoleSelector(role: string, name: string): string {
  return `role=${role}[name="${name.replace(/"/g, '\\"')}"]`;
}

/**
 * Build all selector candidates for a DOM element, sorted by priority and confidence.
 * 
 * @param el Target element to inspect.
 * @param queryRoot The context root to check uniqueness in. Defaults to document.
 * @returns Array of SelectorCandidate structures.
 */
export function buildSelectorCandidates(
  el: Element,
  queryRoot?: Document | ShadowRoot
): SelectorCandidate[] {
  const root = queryRoot || document;
  const candidates: SelectorCandidate[] = [];
  const tagName = el.tagName.toLowerCase();

  // 1. data-testid / data-test / data-qa
  const testIdAttrs = ['data-testid', 'data-test', 'data-qa'];
  for (const attr of testIdAttrs) {
    const val = el.getAttribute(attr);
    if (val) {
      const sel = `[${attr}="${val}"]`;
      candidates.push({
        strategy: 'testid',
        value: sel,
        confidence: 1.0,
        unique: isUnique(sel, root),
        reason: `Matched via ${attr} attribute`,
      });
      break;
    }
  }

  // 2. ARIA Role + Accessible Name
  const role = el.getAttribute('role') || undefined;
  const accessibleName = getAccessibleName(el);
  if (role && accessibleName) {
    const sel = formatRoleSelector(role, accessibleName);
    candidates.push({
      strategy: 'role',
      value: sel,
      confidence: 0.9,
      unique: true, // Role selectors are treated as uniquely identifiable by testing frameworks
      reason: 'Matched via ARIA role and accessibility name',
    });
  } else if (accessibleName && ['button', 'a', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(tagName)) {
    // Infer role from standard tags
    const inferredRole = tagName === 'a' ? 'link' : tagName.startsWith('h') ? 'heading' : tagName;
    const sel = formatRoleSelector(inferredRole, accessibleName);
    candidates.push({
      strategy: 'role',
      value: sel,
      confidence: 0.85,
      unique: true,
      reason: `Matched via inferred ARIA role for <${tagName}>`,
    });
  }

  // 3. Associated Label (for form inputs)
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
    if (el.id) {
      const label = document.querySelector(`label[for="${el.id}"]`);
      const text = label?.textContent?.trim();
      if (text) {
        candidates.push({
          strategy: 'label',
          value: text,
          confidence: 0.8,
          unique: false,
          reason: 'Matched via associated label element',
        });
      }
    }
    const parentLabel = el.closest('label');
    const text = parentLabel?.textContent?.trim();
    if (text) {
      candidates.push({
        strategy: 'label',
        value: text,
        confidence: 0.78,
        unique: false,
        reason: 'Matched via wrapping parent label element',
      });
    }
  }

  // 4. Stable visible text
  if (accessibleName && accessibleName.length < 50) {
    const isSemanticTag = ['button', 'a', 'label'].includes(tagName);
    const confidenceOffset = isSemanticTag ? 0 : 0.2; // Lower confidence for generic tags
    
    candidates.push({
      strategy: 'text',
      value: `exact:${accessibleName}`,
      confidence: 0.76 - confidenceOffset,
      unique: false,
      reason: isSemanticTag ? 'Matched via exact stable inner text content' : 'Matched via exact inner text on non-semantic tag',
    });
    candidates.push({
      strategy: 'text',
      value: accessibleName,
      confidence: 0.75 - confidenceOffset,
      unique: false,
      reason: isSemanticTag ? 'Matched via stable inner text content' : 'Matched via inner text on non-semantic tag',
    });
  }

  // 4.5. Placeholder, Alt, Title attributes
  const placeholder = el.getAttribute('placeholder');
  if (placeholder) {
    candidates.push({
      strategy: 'placeholder',
      value: placeholder,
      confidence: 0.72,
      unique: false,
      reason: 'Matched via placeholder attribute',
    });
  }

  const altText = el.getAttribute('alt');
  if (altText) {
    candidates.push({
      strategy: 'alt',
      value: altText,
      confidence: 0.71,
      unique: false,
      reason: 'Matched via alt text attribute',
    });
  }

  const titleText = el.getAttribute('title');
  if (titleText) {
    candidates.push({
      strategy: 'title',
      value: titleText,
      confidence: 0.70,
      unique: false,
      reason: 'Matched via title attribute',
    });
  }

  // 5. Stable CSS Attributes (id if not autogenerated, name, aria-label)
  if (el.id) {
    const idMult = calculateStabilityMultiplier(el.id, false);
    const sel = `#${el.id}`;
    candidates.push({
      strategy: 'css',
      value: sel,
      confidence: 0.7 * idMult,
      unique: isUnique(sel, root),
      reason: idMult < 1.0 ? 'Matched via autogenerated ID' : 'Matched via stable ID',
    });
  }

  const nameVal = el.getAttribute('name');
  if (nameVal) {
    const sel = `${tagName}[name="${nameVal}"]`;
    candidates.push({
      strategy: 'css',
      value: sel,
      confidence: 0.65,
      unique: isUnique(sel, root),
      reason: 'Matched via name attribute selector',
    });
  }

  // Classes check
  const className = el.className;
  if (typeof className === 'string' && className.trim()) {
    const classes = className.split(/\s+/).filter(Boolean);
    const stableClasses = classes.filter((c) => calculateStabilityMultiplier(c, true) === 1.0);
    if (stableClasses.length > 0) {
      const sel = `${tagName}.${stableClasses.join('.')}`;
      candidates.push({
        strategy: 'css',
        value: sel,
        confidence: 0.6,
        unique: isUnique(sel, root),
        reason: 'Matched via stable CSS class attributes',
      });
    }
  }

  // 6. Structural CSS Selector (DOM path)
  const pathSel = getDOMPath(el);
  candidates.push({
    strategy: 'css',
    value: pathSel,
    confidence: 0.5,
    unique: isUnique(pathSel, root),
    reason: 'Structural CSS DOM path fallback',
  });

  // 7. XPath Fallback
  candidates.push({
    strategy: 'xpath',
    value: getXPath(el),
    confidence: 0.3,
    unique: true,
    reason: 'Absolute XPath fallback',
  });

  // 8. Coordinates Fallback
  const rect = el.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    candidates.push({
      strategy: 'coordinates',
      value: `${Math.round(rect.x + window.scrollX)},${Math.round(rect.y + window.scrollY)}`,
      confidence: 0.1,
      unique: true,
      reason: 'Absolute screen coordinates fallback',
    });
  }

  // Sort candidates: unique matches first, then order by confidence score descending
  return candidates.sort((a, b) => {
    if (a.unique !== b.unique) {
      return a.unique ? -1 : 1;
    }
    return b.confidence - a.confidence;
  });
}
