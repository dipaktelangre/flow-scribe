import { WorkflowRecording, WorkflowStep, SelectorCandidate } from 'workflow-schema';

/**
 * Normalizes a selector string into a Cypress-compatible locator string.
 */
function getCypressLocator(candidate: SelectorCandidate): string {
  const { strategy, value } = candidate;

  if (strategy === 'testid') {
    const match = value.match(/^\[data-test(?:id|qa)?="(.+)"\]$/);
    if (match) {
      return `cy.get('[data-testid="${match[1]}"]')`;
    }
  }
  if (strategy === 'text') {
    return `cy.contains('${value.replace(/'/g, "\\'")}')`;
  }
  
  // Basic fallback to cy.get()
  return `cy.get('${value.replace(/'/g, "\\'")}')`;
}

/**
 * Transpiles a FlowScribe WorkflowRecording into a Cypress test script.
 * 
 * @param recording The WorkflowRecording to transpile.
 * @returns Executable Cypress test script string.
 */
export function generateCypress(recording: WorkflowRecording): string {
  const lines: string[] = [];
  
  lines.push(`/// <reference types="cypress" />`);
  lines.push('');
  lines.push(`describe('${recording.name || 'Generated FlowScribe Test'}', () => {`);
  lines.push(`  it('should execute recorded workflow', () => {`);
  
  const viewport = recording.browser?.viewport || { width: 1280, height: 720 };
  lines.push(`    cy.viewport(${viewport.width}, ${viewport.height});`);
  lines.push('');
  
  for (const step of recording.steps) {
    if (step.intent) {
      lines.push(`    // ${step.intent}`);
    }

    const sel = step.target?.selectors?.[0];
    const locator = sel ? getCypressLocator(sel) : '';

    switch (step.type) {
      case 'navigate':
        lines.push(`    cy.visit('${step.url}');`);
        break;
      case 'click':
        if (locator) {
          lines.push(`    ${locator}.click();`);
        }
        break;
      case 'dblclick':
        if (locator) {
          lines.push(`    ${locator}.dblclick();`);
        }
        break;
      case 'fill':
        if (locator) {
          const val = step.value?.replace(/'/g, "\\'") || '';
          lines.push(`    ${locator}.clear().type('${val}');`);
        }
        break;
      case 'select':
        if (locator) {
          const val = step.value?.replace(/'/g, "\\'") || '';
          lines.push(`    ${locator}.select('${val}');`);
        }
        break;
      case 'submit':
        if (locator) {
          lines.push(`    ${locator}.submit();`);
        }
        break;
      case 'keyboard':
        if (step.key) {
          lines.push(`    cy.get('body').type('{${step.key}}');`);
        }
        break;
      case 'scroll':
        if (step.scroll) {
          lines.push(`    cy.scrollTo(0, ${step.scroll.toY || 0});`);
        }
        break;
      case 'wait':
        lines.push(`    cy.wait(${(step as any).durationMs || 1000});`);
        break;
      case 'extract':
        if (locator) {
          lines.push(`    ${locator}.invoke('text').then((text) => {`);
          lines.push(`      cy.log('Extracted: ' + text);`);
          lines.push(`    });`);
        }
        break;
    }
  }

  lines.push(`  });`);
  lines.push(`});`);

  return lines.join('\n');
}
