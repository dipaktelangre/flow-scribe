import { WorkflowRecording, WorkflowStep, SelectorCandidate } from 'workflow-schema';

/**
 * Checks if a selector consists solely of layout/cosmetic CSS classes.
 */
function isCosmeticSelector(val: string): boolean {
  const cosmeticPatterns = [
    /\.(d|flex|grid|items|justify|p|m|w|h|bg|text|border|rounded|shadow|opacity|z|cursor|overflow|pointer)-\w+/,
    /\b(flex|grid|block|inline|static|relative|absolute|fixed|sticky)\b/,
    /\b(mb\d+|mt\d+|mx\d+|my\d+|pb\d+|pt\d+|px\d+|py\d+)\b/
  ];
  return cosmeticPatterns.some(pat => pat.test(val));
}

/**
 * Prioritizes semantic selector strategies over styling classes and filters out XPaths.
 */
function getOrderedSelectors(selectors: SelectorCandidate[]): SelectorCandidate[] {
  // Completely ban absolute XPaths
  const clean = selectors.filter((c) => c.strategy !== 'xpath' && !c.value.startsWith('/html'));
  
  // Separate semantic/unique strategies from cosmetic classes
  const semantic = clean.filter((c) => !isCosmeticSelector(c.value));
  const cosmetic = clean.filter((c) => isCosmeticSelector(c.value));
  
  return [...semantic, ...cosmetic];
}

/**
 * Normalizes a selector string into a Playwright-compatible locator string.
 * Sanitizes inner text whitespace and uses exact text matches for short strings.
 */
function getPlaywrightLocator(candidate: SelectorCandidate): string | null {
  const { strategy, value } = candidate;
  if (strategy === 'xpath') return null;

  const sanitizeText = (str: string) => str.replace(/\s+/g, ' ').trim().replace(/'/g, "\\'");

  if (strategy === 'role' && value.startsWith('role=')) {
    // Parse role=button[name="Submit"] -> page.getByRole('button', { name: 'Submit', exact: true })
    const match = value.match(/^role=([a-zA-Z0-9_-]+)\[name="(.+)"\]$/);
    if (match) {
      const [, roleName, accessibleName] = match;
      return `page.getByRole('${roleName}', { name: '${sanitizeText(accessibleName)}', exact: true })`;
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
    return `page.getByLabel('${sanitizeText(value)}')`;
  }
  if (strategy === 'text') {
    if (value.length < 50) {
      return `page.getByText('${sanitizeText(value)}', { exact: true })`;
    }
    return `page.getByText('${sanitizeText(value)}')`;
  }
  // Fallback to page.locator()
  return `page.locator('${value.replace(/'/g, "\\'")}')`;
}

/**
 * Chains up to 3 selector candidates using Playwright's native .or() logic.
 */
function buildLocatorChain(candidates: SelectorCandidate[] | undefined): string {
  if (!candidates || candidates.length === 0) {
    return 'page';
  }

  const ordered = getOrderedSelectors(candidates);
  const locatorStrings: string[] = [];
  const seenStrings = new Set<string>();

  for (const candidate of ordered) {
    const loc = getPlaywrightLocator(candidate);
    if (loc && !seenStrings.has(loc)) {
      seenStrings.add(loc);
      locatorStrings.push(loc);
    }
    if (locatorStrings.length >= 3) {
      break;
    }
  }

  if (locatorStrings.length === 0) {
    return 'page';
  }

  let chain = locatorStrings[0];
  for (let i = 1; i < locatorStrings.length; i++) {
    chain += `\n    .or(${locatorStrings[i]})`;
  }
  return chain;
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
  for (let i = 0; i < recording.steps.length; i++) {
    const step = recording.steps[i];

    // Check redundancy for navigation steps
    if (step.type === 'navigate' && i > 0) {
      const prevStep = recording.steps[i - 1];
      const navigableTypes = ['click', 'submit', 'dblclick', 'keyboard'];
      if (navigableTypes.includes(prevStep.type)) {
        lines.push(`  // Step ${step.order}: Navigation to ${step.url} (implicitly handled by previous action)`);
        lines.push('');
        continue;
      }
    }

    // Suppress coordinates scrolling
    if (step.type === 'scroll') {
      lines.push(`  // Step ${step.order}: SCROLL (suppressed, Playwright auto-scrolls to elements)`);
      lines.push('');
      continue;
    }

    lines.push(`  // Step ${step.order}: ${step.intent || step.type.toUpperCase()}`);

    const hasTarget = step.target?.selectors && step.target.selectors.length > 0;
    const locatorChain = hasTarget ? buildLocatorChain(step.target!.selectors) : 'page';

    switch (step.type) {
      case 'navigate': {
        lines.push(`  await page.goto('${step.url}');`);
        break;
      }
      case 'click': {
        const varName = `step${step.order}Locator`;
        lines.push(`  const ${varName} = ${locatorChain};`);
        lines.push(`  await ${varName}.click();`);
        break;
      }
      case 'dblclick': {
        const varName = `step${step.order}Locator`;
        lines.push(`  const ${varName} = ${locatorChain};`);
        lines.push(`  await ${varName}.dblclick();`);
        break;
      }
      case 'fill': {
        const varName = `step${step.order}Locator`;
        lines.push(`  const ${varName} = ${locatorChain};`);
        if (step.sensitive) {
          sensitiveCount++;
          const envVar = `FLOWSCRIBE_SECRET_${sensitiveCount}`;
          lines.push(`  // Masked sensitive inputs are mapped to env variables`);
          lines.push(`  await ${varName}.fill(process.env.${envVar} || '••••••••');`);
        } else {
          const val = (step.value || '').replace(/'/g, "\\'");
          lines.push(`  await ${varName}.fill('${val}');`);
        }
        break;
      }
      case 'select': {
        const varName = `step${step.order}Locator`;
        const val = (step.value || '').replace(/'/g, "\\'");
        lines.push(`  const ${varName} = ${locatorChain};`);
        lines.push(`  await ${varName}.selectOption('${val}');`);
        break;
      }
      case 'submit': {
        const varName = `step${step.order}Locator`;
        lines.push(`  const ${varName} = ${locatorChain};`);
        lines.push(`  await ${varName}.press('Enter');`);
        break;
      }
      case 'keyboard': {
        const key = step.key || '';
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
      
      const locatorChain = buildLocatorChain(target.element.selectors);

      lines.push(`  const ${varName}Locator = ${locatorChain};`);
      lines.push(`  await expect(${varName}Locator).toBeVisible({ timeout: 15000 });`);

      if (target.targetKind === 'table') {
        lines.push(`  const ${varName}Rows = ${varName}Locator.locator('tr');`);
        lines.push(`  const ${varName}Data = await ${varName}Rows.evaluateAll((rows) => {`);
        lines.push(`    return rows.map(row => {`);
        lines.push(`      const cells = Array.from(row.querySelectorAll('td'));`);
        lines.push(`      return cells.map(c => c.textContent?.trim() || '');`);
        lines.push(`    });`);
        lines.push(`  });`);
        lines.push(`  console.log('Extracted table:', ${varName}Data);`);
      } else {
        lines.push(`  const ${varName}Text = await ${varName}Locator.textContent();`);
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
