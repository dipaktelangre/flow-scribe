/**
 * FlowScribe Schema version constant.
 */
export const SCHEMA_VERSION = '1.0.0';

/**
 * Valid action step types recorded by FlowScribe.
 */
export type StepType =
  | 'navigate'
  | 'click'
  | 'dblclick'
  | 'fill'
  | 'select'
  | 'submit'
  | 'scroll'
  | 'keyboard'
  | 'wait'
  | 'extract';

/**
 * Single selector strategy candidate computed for a DOM element.
 */
export interface SelectorCandidate {
  /** The locator strategy employed (e.g., testid, role, text). */
  strategy: 'testid' | 'role' | 'label' | 'text' | 'css' | 'xpath' | 'placeholder' | 'alt' | 'title' | 'coordinates';
  /** The generated selector value string. */
  value: string;
  /** Floating confidence score between 0 and 1. */
  confidence: number;
  /** Whether the selector uniquely matches the target element on the page. */
  unique: boolean;
  /** Optional explanation of the strategy score rating or failure reasons. */
  reason?: string;
}

/**
 * Complete metadata capture structure for a target DOM element.
 */
export interface ElementMetadata {
  /** The HTML tag name of the target element. */
  tagName: string;
  /** Optional ARIA role identifier. */
  role?: string;
  /** Optional computed accessibility name text. */
  accessibleName?: string;
  /** Optional text content of an associated label tag. */
  label?: string;
  /** Stable inner text content of the element. */
  text?: string;
  /** Captured attributes key-value map. */
  attributes: Record<string, string>;
  /** Bounding box coordinates and dimensions. */
  boundingBox: { x: number; y: number; width: number; height: number };
  /** Absolute full DOM path selector. */
  domPath: string;
  /** Path to the nearest scrollable parent container. */
  scrollContainerPath?: string;
  /** Whether this element exists inside a Shadow DOM. */
  inShadowDom: boolean;
  /** Whether this element is loaded within an iframe. */
  inIframe: boolean;
  /** Ranked list of computed locator candidates. */
  selectors: SelectorCandidate[];
}

/**
 * Single user action or trigger recorded during a workflow session.
 */
export interface WorkflowStep {
  /** Unique step identifier (typically UUID). */
  id: string;
  /** 1-based chronological step sequence order number. */
  order: number;
  /** Action classification type. */
  type: StepType;
  /** Optional human-readable action description. */
  intent?: string;
  /** Milliseconds offset from the start of the recording session. */
  timestampOffsetMs: number;
  /** The active browser tab URL when the step was captured. */
  url: string;
  /** Captured DOM element metadata if the step targets a specific element. */
  target?: ElementMetadata;
  /** Input value string associated with fill or select actions. */
  value?: string;
  /** Flag denoting if the input contents were masked due to sensitive privacy rules. */
  sensitive?: boolean;
  /** Bounding box details for scroll events. */
  scroll?: { fromY: number; toY: number; containerPath?: string };
  /** Specific keyboard code identifier for keyboard events. */
  key?: string;
  /** Identifier reference to a saved screenshot blob. */
  screenshotRef?: string;
  /** Correlated web request IDs triggered by this step. */
  networkRequestIds?: string[];
  /** Optional ID of the iframe the step occurred in. */
  frameId?: number;
}

/**
 * Target DOM element marked by the user for automated data extraction.
 */
export interface ExtractionTarget {
  /** Unique target identifier. */
  id: string;
  /** User-defined name of the extraction target. */
  name: string;
  /** Target container layout classification. */
  targetKind: 'table' | 'card' | 'widget' | 'text' | 'custom';
  /** Target element metadata. */
  element: ElementMetadata;
  /** Core extraction strategy style. */
  strategy: 'dom' | 'network' | 'ocr';
  /** Expected schema properties format map. */
  schemaHint?: Record<string, 'string' | 'number' | 'boolean'>;
}

/**
 * Tab-correlated network request details mapped to steps.
 */
export interface NetworkMapping {
  /** Unique request mapping identifier. */
  id: string;
  /** ID of the workflow step that triggered the network call. */
  triggeredByStepId: string;
  /** Request HTTP verb. */
  method: string;
  /** Cleaned URL matching pattern. */
  urlPattern: string;
  /** Optional categorization classification. */
  classification?: 'possible-data-source' | 'auth' | 'telemetry' | 'other';
}

/**
 * The master object representing a complete recorded workflow sequence.
 */
export interface WorkflowRecording {
  /** Schema specification version constant. */
  schemaVersion: typeof SCHEMA_VERSION;
  /** Unique session workflow UUID. */
  workflowId: string;
  /** User-defined recording name. */
  name: string;
  /** Optional recording description notes. */
  description?: string;
  /** Application or domain name recorded. */
  application?: string;
  /** Start URL where the recording session was initiated. */
  startUrl: string;
  /** Created timestamp in ISO format. */
  createdAt: string;
  /** Browser details captured during session start. */
  browser: { name: string; userAgent: string; viewport: { width: number; height: number } };
  /** Array of chronological steps. */
  steps: WorkflowStep[];
  /** Marked extraction areas metadata. */
  extractionTargets: ExtractionTarget[];
  /** Sniffed tab requests correlation map. */
  networkMappings: NetworkMapping[];
  /** Privacy and masking rules applied. */
  privacy: { maskingRules: string[]; sensitiveFieldsMasked: number };
}
