import { WorkflowRecording, WorkflowStep, SelectorCandidate } from 'workflow-schema';

/**
 * Normalizes a selector string into Playwright-compatible locator strings.
 * 
 * @param candidate The selector details from selector-engine.
 * @returns Playwright locator string (e.g. page.getByRole() or page.locator()).
 */
function getPlaywrightLocator(candidate: SelectorCandidate): string {
  const { strategy, value } = candidate;
  if (strategy === 'role' && value.startsWith('role=')) {
    // Parse role=button[name="Submit"] -> page.getByRole('button', { name: 'Submit' })
    const match = value.match(/^role=([a-z]+)\[name="(.+)"\]$/);
    if (match) {
      const [, roleName, accessibleName] = match;
      const cleanName = accessibleName.replace(/'/g, "\\'");
      return `page.getByRole('${roleName}', { name: '${cleanName}' })`;
    }
  }
  if (strategy === 'testid') {
    // [data-testid="value"] -> page.getByTestId('value')
    const match = value.match(/^\[data-test(?:id|qa)?="(.+)"\]$/);
    if (match) {
      return `page.getByTestId('${match[1]}')`;
    }
  }
  if (strategy === 'label') {
    return `page.getByLabel('${value.replace(/'/g, "\\'")}')`;
  }
  if (strategy === 'text') {
    return `page.getByText('${value.replace(/'/g, "\\'")}')`;
  }
  // Fallback to page.locator()
  return `page.locator('${value.replace(/'/g, "\\'")}')`;
}

/**
 * Sanitizes a string to be used as a valid JavaScript variable name.
 */
function sanitizeVarName(name: string): string {
  // Remove non-alphanumeric characters, camelCase words
  return name
    .replace(/[^a-zA-Z0-9$_\s]/g, '')
    .split(/\s+/)
    .map((word, idx) => 
      idx === 0 
        ? word.toLowerCase() 
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    )
    .join('');
}

/**
 * Transpiles a FlowScribe WorkflowRecording into clean, executable Playwright TypeScript code.
 * 
 * @param recording The WorkflowRecording to transpile.
 * @returns Clean executable Playwright test script string.
 */
export function generatePlaywright(recording: WorkflowRecording): string {
  const lines: string[] = [];
  
  // 1. Imports
  lines.push(`import { test, expect } from '@playwright/test';`);
  lines.push('');

  // 2. Wrap in test block
  const testName = recording.name || `Recorded Workflow - ${new Date(recording.createdAt).toLocaleString()}`;
  lines.push(`test('${testName.replace(/'/g, "\\'")}', async ({ page }) => {`);

  // 3. Viewport setup
  const viewport = recording.browser?.viewport || { width: 1280, height: 720 };
  lines.push(`  // Set viewport resolution`);
  lines.push(`  await page.setViewportSize({ width: ${viewport.width}, height: ${viewport.height} });`);
  lines.push('');

  let sensitiveCount = 0;

  // 4. Loop steps
  for (const step of recording.steps) {
    lines.push(`  // Step ${step.order}: ${step.intent || step.type.toUpperCase()}`);

    // Add fallback selector comments if present
    if (step.target?.selectors && step.target.selectors.length > 1) {
      lines.push(`  // Locator Fallbacks:`);
      step.target.selectors.slice(1, 4).forEach((candidate) => {
        lines.push(`  // - ${getPlaywrightLocator(candidate)} (${candidate.reason || candidate.strategy})`);
      });
    }

    const bestLocator = step.target?.selectors?.[0] 
      ? getPlaywrightLocator(step.target.selectors[0]) 
      : 'page';

    switch (step.type) {
      case 'navigate': {
        lines.push(`  await page.goto('${step.url}');`);
        break;
      }
      case 'click': {
        lines.push(`  await ${bestLocator}.click();`);
        break;
      }
      case 'fill': {
        if (step.sensitive) {
          sensitiveCount++;
          const envVar = `FLOWSCRIBE_SECRET_${sensitiveCount}`;
          lines.push(`  // Masked sensitive inputs are mapped to env variables`);
          lines.push(`  await ${bestLocator}.fill(process.env.${envVar} || '••••••••');`);
        } else {
          const val = (step.value || '').replace(/'/g, "\\'");
          lines.push(`  await ${bestLocator}.fill('${val}');`);
        }
        break;
      }
      case 'select': {
        const val = (step.value || '').replace(/'/g, "\\'");
        lines.push(`  await ${bestLocator}.selectOption('${val}');`);
        break;
      }
      case 'submit': {
        lines.push(`  // Form submission`);
        lines.push(`  await ${bestLocator}.press('Enter');`);
        break;
      }
      case 'scroll': {
        const scroll = step.scroll || { fromY: 0, toY: 0, containerPath: 'window' };
        if (scroll.containerPath === 'window') {
          lines.push(`  await page.evaluate(() => window.scrollTo(0, ${scroll.toY}));`);
        } else {
          const escapePath = (scroll.containerPath || '').replace(/'/g, "\\'");
          lines.push(`  await page.locator('${escapePath}').evaluate((el) => el.scrollTop = ${scroll.toY});`);
        }
        break;
      }
      case 'keyboard': {
        const key = step.key || '';
        // Map combinations like Control+s -> Control+s (Playwright press supports modifiers separated by +)
        lines.push(`  await page.keyboard.press('${key}');`);
        break;
      }
      default: {
        lines.push(`  // Unsupported step type: ${step.type}`);
        break;
      }
    }
    lines.push('');
  }

  // 5. Extraction Targets processing
  if (recording.extractionTargets && recording.extractionTargets.length > 0) {
    lines.push('  // --- Data Extraction Target Assertions ---');
    
    for (const target of recording.extractionTargets) {
      lines.push(`  // Extract data target: ${target.name}`);
      const varName = sanitizeVarName(target.name) || `extractedData${Date.now()}`;
      const bestLocator = target.element.selectors?.[0]
        ? getPlaywrightLocator(target.element.selectors[0])
        : `page.locator('${target.element.domPath}')`;

      if (target.targetKind === 'table') {
        lines.push(`  const ${varName}Rows = ${bestLocator}.locator('tr');`);
        lines.push(`  const ${varName}Data = await ${varName}Rows.evaluateAll((rows) => {`);
        lines.push(`    return rows.map(row => {`);
        lines.push(`      const cells = Array.from(row.querySelectorAll('td'));`);
        lines.push(`      return cells.map(c => c.textContent?.trim() || '');`);
        lines.push(`    });`);
        lines.push(`  });`);
        lines.push(`  console.log('Extracted table:', ${varName}Data);`);
      } else {
        lines.push(`  const ${varName}Text = await ${bestLocator}.textContent();`);
        lines.push(`  expect(${varName}Text).toBeDefined();`);
        lines.push(`  console.log('Extracted data (${target.name}):', ${varName}Text?.trim());`);
      }
      lines.push('');
    }
  }

  lines.push('});');
  lines.push('');

  return lines.join('\n');
}
