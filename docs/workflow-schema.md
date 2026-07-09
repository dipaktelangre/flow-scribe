# FlowScribe Workflow Recording Schema Specification

This document defines the schema metadata format used to serialize recorded user flows. The schema is framework-agnostic and versioned.

## Main Schema Fields

The primary recording payload represents a `WorkflowRecording` object containing the following keys:

| Field | Type | Required | Description |
|---|---|---|---|
| `schemaVersion` | `string` | Yes | The specification version. Must be `"1.0.0"`. |
| `workflowId` | `string` | Yes | Unique UUID for the workflow session. |
| `name` | `string` | Yes | User-defined name of the recording. |
| `description` | `string` | No | Optional notes explaining the purpose of the flow. |
| `application` | `string` | No | Optional name/domain of the application being recorded. |
| `startUrl` | `string` | Yes | Initial URL when the recording session was started. |
| `createdAt` | `string` | Yes | ISO 8601 timestamp when the recording was created. |
| `browser` | `object` | Yes | Object detailing the recording host context. Contains `name`, `userAgent`, and `viewport` (`width` / `height`). |
| `steps` | `array` | Yes | Sequence of actions chronologically recorded. |
| `extractionTargets` | `array` | Yes | User-defined DOM nodes tagged as data extraction markers. |
| `networkMappings` | `array` | Yes | Sniffed and correlated HTTP tab requests mapped to steps. |
| `privacy` | `object` | Yes | Contains the applied masking rules lists and counts. |

---

## Action Steps Schema (`WorkflowStep`)

Chronological steps are recorded as array items under the `steps` key:

```typescript
export interface WorkflowStep {
  id: string;
  order: number;
  type: StepType;
  intent?: string;             // human/AI-readable
  timestampOffsetMs: number;
  url: string;
  target?: ElementMetadata;
  value?: string;              // for fill/select
  sensitive?: boolean;
  scroll?: { fromY: number; toY: number; containerPath?: string };
  key?: string;                // for keyboard
  screenshotRef?: string;      // id in blob storage
  networkRequestIds?: string[];
}
```

### Action Types (`StepType`)
- `navigate`: Loaded or pushed a new page state.
- `click`: Standard mouse click event.
- `dblclick`: Mouse double-click event.
- `fill`: User entered or modified an input field.
- `select`: Selected an option from a drop-down select element.
- `submit`: A form submission was triggered.
- `scroll`: Debounced viewport or container scrolling.
- `keyboard`: Meaningful keys pressed (like Enter, Escape, Tab).
- `wait`: Forced delays or pause steps.
- `extract`: Explicit assertion or extraction checkpoint step.

---

## Element Metadata (`ElementMetadata`)

DOM metadata is captured for steps targeting specific elements:

```typescript
export interface ElementMetadata {
  tagName: string;
  role?: string;
  accessibleName?: string;
  label?: string;
  text?: string;
  attributes: Record<string, string>;
  boundingBox: { x: number; y: number; width: number; height: number };
  domPath: string;
  scrollContainerPath?: string;
  inShadowDom: boolean;
  inIframe: boolean;
  selectors: SelectorCandidate[]; // ordered by priority
}
```

### Selector Strategy Priority (`SelectorCandidate`)
FlowScribe prioritizes locator strategies in the following order:
1. `testid`: Matches targeting `data-testid` / `data-test` / `data-qa` attributes.
2. `role`: Accessibility roles paired with accessibility names (e.g. `role=button[name="Submit"]`).
3. `label`: Inputs matched via associated label text elements.
4. `text`: Stable visible text matches.
5. `css`: Custom CSS classes (stable class names only).
6. `xpath`: XPath hierarchy tree fallback.

---

## Extraction Targets (`ExtractionTarget`)

User-marked extraction widgets are logged to structure automation scripts:

```typescript
export interface ExtractionTarget {
  id: string;
  name: string;
  targetKind: 'table' | 'card' | 'widget' | 'text' | 'custom';
  element: ElementMetadata;
  strategy: 'dom' | 'network' | 'ocr';
  schemaHint?: Record<string, 'string' | 'number' | 'boolean'>;
}
```
If `targetKind` is `"table"`, the column headers are read to construct the `schemaHint` map, specifying formatting hints for columns (e.g. `{"price": "number", "name": "string"}`).
