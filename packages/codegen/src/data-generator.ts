import { WorkflowRecording } from 'workflow-schema';

/**
 * Transpiles a FlowScribe WorkflowRecording into a CSV string.
 * 
 * @param recording The WorkflowRecording to transpile.
 * @returns CSV string of the workflow steps.
 */
export function generateCSV(recording: WorkflowRecording): string {
  const lines: string[] = [];
  
  // Header row
  lines.push('Step,Type,Intent,URL,Selector,Value');
  
  for (const step of recording.steps) {
    const order = step.order;
    const type = step.type;
    const intent = `"${(step.intent || '').replace(/"/g, '""')}"`;
    const url = `"${(step.url || '').replace(/"/g, '""')}"`;
    
    const sel = step.target?.selectors?.[0]?.value || '';
    const selector = `"${sel.replace(/"/g, '""')}"`;
    
    let rawVal = step.value !== undefined ? step.value : '';
    if (step.sensitive) rawVal = '***';
    const value = `"${rawVal.replace(/"/g, '""')}"`;
    
    lines.push(`${order},${type},${intent},${url},${selector},${value}`);
  }

  return lines.join('\n');
}

/**
 * Transpiles a FlowScribe WorkflowRecording into a formatted JSON string.
 */
export function generateJSON(recording: WorkflowRecording): string {
  return JSON.stringify(recording, null, 2);
}
