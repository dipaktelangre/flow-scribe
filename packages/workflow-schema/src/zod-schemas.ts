import { z } from 'zod';
import { SCHEMA_VERSION } from './types.js';

/**
 * Zod schema for validation of StepType enum values.
 */
export const stepTypeSchema = z.enum([
  'navigate',
  'click',
  'dblclick',
  'fill',
  'select',
  'submit',
  'scroll',
  'keyboard',
  'wait',
  'extract',
]);

/**
 * Zod schema for validation of SelectorCandidate structures.
 */
export const selectorCandidateSchema = z.object({
  strategy: z.enum(['testid', 'role', 'label', 'text', 'css', 'xpath']),
  value: z.string(),
  confidence: z.number().min(0).max(1),
  unique: z.boolean(),
  reason: z.string().optional(),
});

/**
 * Zod schema for validation of ElementMetadata structures.
 */
export const elementMetadataSchema = z.object({
  tagName: z.string(),
  role: z.string().optional(),
  accessibleName: z.string().optional(),
  label: z.string().optional(),
  text: z.string().optional(),
  attributes: z.record(z.string(), z.string()),
  boundingBox: z.object({
    x: z.number(),
    y: z.number(),
    width: z.number().min(0),
    height: z.number().min(0),
  }),
  domPath: z.string(),
  scrollContainerPath: z.string().optional(),
  inShadowDom: z.boolean(),
  inIframe: z.boolean(),
  selectors: z.array(selectorCandidateSchema),
});

/**
 * Zod schema for validation of WorkflowStep actions.
 */
export const workflowStepSchema = z.object({
  id: z.string(), // Using generic string to tolerate non-UUIDs or generated mock IDs
  order: z.number().int().positive(),
  type: stepTypeSchema,
  intent: z.string().optional(),
  timestampOffsetMs: z.number().nonnegative(),
  url: z.string(), // Tolerates file://, chrome:// and http:// schemes during testing
  target: elementMetadataSchema.optional(),
  value: z.string().optional(),
  sensitive: z.boolean().optional(),
  scroll: z.object({
    fromY: z.number(),
    toY: z.number(),
    containerPath: z.string().optional(),
  }).optional(),
  key: z.string().optional(),
  screenshotRef: z.string().optional(),
  networkRequestIds: z.array(z.string()).optional(),
  frameId: z.number().optional(),
});

/**
 * Zod schema for validation of ExtractionTarget user marks.
 */
export const extractionTargetSchema = z.object({
  id: z.string(),
  name: z.string(),
  targetKind: z.enum(['table', 'card', 'widget', 'text', 'custom']),
  element: elementMetadataSchema,
  strategy: z.enum(['dom', 'network', 'ocr']),
  schemaHint: z.record(z.enum(['string', 'number', 'boolean'])).optional(),
});

/**
 * Zod schema for validation of NetworkMapping captures.
 */
export const networkMappingSchema = z.object({
  id: z.string(),
  triggeredByStepId: z.string(),
  method: z.string(),
  urlPattern: z.string(),
  classification: z.enum(['possible-data-source', 'auth', 'telemetry', 'other']).optional(),
});

/**
 * Zod schema for validation of WorkflowRecording objects.
 */
export const workflowRecordingSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  workflowId: z.string(),
  name: z.string(),
  description: z.string().optional(),
  application: z.string().optional(),
  startUrl: z.string(),
  createdAt: z.string(), // Tolerates raw timestamp strings in tests
  browser: z.object({
    name: z.string(),
    userAgent: z.string(),
    viewport: z.object({
      width: z.number().int().positive(),
      height: z.number().int().positive(),
    }),
  }),
  steps: z.array(workflowStepSchema),
  extractionTargets: z.array(extractionTargetSchema),
  networkMappings: z.array(networkMappingSchema),
  privacy: z.object({
    maskingRules: z.array(z.string()),
    sensitiveFieldsMasked: z.number().int().nonnegative(),
  }),
});
