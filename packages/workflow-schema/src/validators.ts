import { z } from 'zod';
import { workflowRecordingSchema } from './zod-schemas.js';
import { WorkflowRecording } from './types.js';

/**
 * Result structure returned by validate function.
 */
export type ValidationResult =
  | { ok: true; data: WorkflowRecording }
  | { ok: false; errors: string[] };

/**
 * Parses and validates an unknown object against the WorkflowRecording schema.
 * 
 * @param recording Raw object data to be validated.
 * @returns A ValidationResult indicating success or list of errors.
 */
export function validate(recording: unknown): ValidationResult {
  const result = workflowRecordingSchema.safeParse(recording);
  
  if (result.success) {
    return {
      ok: true,
      data: result.data as WorkflowRecording,
    };
  }

  const errors = result.error.errors.map(
    (err: z.ZodIssue) => `${err.path.join('.') || 'root'}: ${err.message}`
  );

  return {
    ok: false,
    errors,
  };
}
