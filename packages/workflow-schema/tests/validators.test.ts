import { describe, it, expect } from 'vitest';
import { validate } from '../src/validators';
import { WorkflowRecording } from '../src/types';

describe('Workflow Recording Validator', () => {
  const validMinimalRecording: WorkflowRecording = {
    schemaVersion: '1.0.0',
    workflowId: 'b75f822b-2f63-4b68-80f0-c534165507a2',
    name: 'Minimal Recording',
    startUrl: 'https://example.com',
    createdAt: '2026-07-09T08:00:00.000Z',
    browser: {
      name: 'Chrome',
      userAgent: 'Mozilla/5.0...',
      viewport: { width: 1280, height: 720 },
    },
    steps: [],
    extractionTargets: [],
    networkMappings: [],
    privacy: {
      maskingRules: [],
      sensitiveFieldsMasked: 0,
    },
  };

  it('should validate a valid minimal recording', () => {
    const res = validate(validMinimalRecording);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.name).toBe('Minimal Recording');
    }
  });

  it('should validate a valid full recording with steps and mappings', () => {
    const fullRecording: WorkflowRecording = {
      ...validMinimalRecording,
      steps: [
        {
          id: 'step-1',
          order: 1,
          type: 'click',
          timestampOffsetMs: 120,
          url: 'https://example.com',
          target: {
            tagName: 'BUTTON',
            role: 'button',
            accessibleName: 'Submit',
            attributes: { id: 'submit-btn' },
            boundingBox: { x: 10, y: 20, width: 100, height: 40 },
            domPath: 'body > button',
            inShadowDom: false,
            inIframe: false,
            selectors: [
              { strategy: 'testid', value: 'submit-test', confidence: 1.0, unique: true },
            ],
          },
        },
      ],
      extractionTargets: [
        {
          id: 'target-1',
          name: 'Extract Table',
          targetKind: 'table',
          element: {
            tagName: 'TABLE',
            attributes: { id: 'data-table' },
            boundingBox: { x: 50, y: 100, width: 600, height: 300 },
            domPath: 'body > table',
            inShadowDom: false,
            inIframe: false,
            selectors: [{ strategy: 'css', value: '#data-table', confidence: 0.9, unique: true }],
          },
          strategy: 'dom',
          schemaHint: {
            id: 'number',
            name: 'string',
          },
        },
      ],
      networkMappings: [
        {
          id: 'net-1',
          triggeredByStepId: 'step-1',
          method: 'POST',
          urlPattern: '/api/submit',
          classification: 'possible-data-source',
        },
      ],
    };

    const res = validate(fullRecording);
    expect(res.ok).toBe(true);
  });

  it('should fail on an invalid schemaVersion', () => {
    const invalidVersion = {
      ...validMinimalRecording,
      schemaVersion: '2.0.0', // Const: '1.0.0'
    };
    const res = validate(invalidVersion);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors[0]).toContain('schemaVersion');
    }
  });

  it('should fail when missing required fields', () => {
    const missingFields = {
      schemaVersion: '1.0.0',
      workflowId: 'b75f822b-2f63-4b68-80f0-c534165507a2',
      // missing 'name', 'startUrl', etc.
    };
    const res = validate(missingFields);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors.length).toBeGreaterThan(0);
    }
  });

  it('should fail on invalid boundingBox values', () => {
    const invalidBoundingBox = {
      ...validMinimalRecording,
      steps: [
        {
          id: 'step-1',
          order: 1,
          type: 'click',
          timestampOffsetMs: 120,
          url: 'https://example.com',
          target: {
            tagName: 'BUTTON',
            attributes: {},
            boundingBox: { x: 10, y: 20, width: -100, height: 40 }, // Width cannot be negative
            domPath: 'body > button',
            inShadowDom: false,
            inIframe: false,
            selectors: [],
          },
        },
      ],
    };
    const res = validate(invalidBoundingBox);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors.join(', ')).toContain('boundingBox.width');
    }
  });

  it('should fail on invalid step type', () => {
    const invalidStepType = {
      ...validMinimalRecording,
      steps: [
        {
          id: 'step-1',
          order: 1,
          type: 'invalid-type-xyz', // Invalid StepType
          timestampOffsetMs: 120,
          url: 'https://example.com',
        },
      ],
    };
    const res = validate(invalidStepType);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors.join(', ')).toContain('type');
    }
  });
});
