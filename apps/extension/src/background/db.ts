import Dexie, { Table } from 'dexie';

/**
 * Screenshot blob record stored in IndexedDB.
 */
export interface ScreenshotRecord {
  /** Unique screenshot identifier (UUID). */
  id: string;
  /** Associated workflow recording UUID. */
  workflowId: string;
  /** Associated step UUID. */
  stepId: string;
  /** Screenshot image as a data URL string (base64 PNG). */
  dataUrl: string;
  /** ISO timestamp of when the screenshot was captured. */
  createdAt: string;
}

/**
 * Persisted recording record stored in IndexedDB.
 */
export interface RecordingRecord {
  /** Unique workflow UUID (same as WorkflowRecording.workflowId). */
  workflowId: string;
  /** Optional suite this recording belongs to. */
  suiteId?: string;
  /** User-facing name of the recording. */
  name: string;
  /** The full serialized WorkflowRecording object. */
  // Using `any` here to avoid circular import — validated at runtime via Zod
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  recording: any;
  /** ISO timestamp of creation. */
  createdAt: string;
  /** ISO timestamp of last update. */
  updatedAt: string;
}

/**
 * Test suite grouping record stored in IndexedDB.
 */
export interface SuiteRecord {
  /** Unique suite identifier (UUID). */
  id: string;
  /** User-defined suite name. */
  name: string;
  /** Optional description. */
  description?: string;
  /** Tags for filtering and categorization. */
  tags: string[];
  /** ISO timestamp of creation. */
  createdAt: string;
  /** ISO timestamp of last update. */
  updatedAt: string;
}

/**
 * FlowScribe IndexedDB database using Dexie.
 *
 * Tables:
 * - screenshots: Per-step screenshot blobs keyed by id, indexed by workflowId and stepId
 * - recordings: Persisted workflow recordings keyed by workflowId, indexed by suiteId
 * - suites: Test suite groupings keyed by id
 */
class FlowScribeDB extends Dexie {
  screenshots!: Table<ScreenshotRecord, string>;
  recordings!: Table<RecordingRecord, string>;
  suites!: Table<SuiteRecord, string>;

  constructor() {
    super('FlowScribeDB');

    this.version(1).stores({
      screenshots: 'id, workflowId, stepId',
      recordings: 'workflowId, suiteId, createdAt',
      suites: 'id, createdAt',
    });
  }
}

/** Singleton database instance. */
export const db = new FlowScribeDB();
