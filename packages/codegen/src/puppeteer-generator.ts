import { WorkflowRecording, WorkflowStep, SelectorCandidate } from 'workflow-schema';

/**
 * Normalizes a selector string into Puppeteer-compatible locator strings.
 */
function getPuppeteerLocator(candidate: SelectorCandidate): string {
  const { strategy, value } = candidate;
  
  // Puppeteer has basic support for XPath (starting with //) and CSS
  if (strategy === 'xpath' || value.startsWith('//')) {
    return `page.$x('${value.replace(/'/g, "\\'")}')`;
  }
  
  // Standard CSS selectors
  return `page.waitForSelector('${value.replace(/'/g, "\\'")}')`;
}

/**
 * Returns the CSS selector string for fallback
 */
function getCssSelector(candidate: SelectorCandidate): string {
  if (candidate.strategy === 'xpath' || candidate.value.startsWith('//')) {
    // Return empty for xpath since it can't be used in standard page.$ calls easily
    return '';
  }
  return candidate.value.replace(/'/g, "\\'");
}

/**
 * Transpiles a FlowScribe WorkflowRecording into a Puppeteer script.
 * 
 * @param recording The WorkflowRecording to transpile.
 * @returns Executable Puppeteer script string.
 */
export function generatePuppeteer(recording: WorkflowRecording): string {
  const lines: string[] = [];
  
  lines.push(`const puppeteer = require('puppeteer');`);
  lines.push('');
  lines.push(`(async () => {`);
  lines.push(`  const browser = await puppeteer.launch({ headless: false });`);
  lines.push(`  const page = await browser.newPage();`);
  
  const viewport = recording.browser?.viewport || { width: 1280, height: 720 };
  lines.push(`  await page.setViewport({ width: ${viewport.width}, height: ${viewport.height} });`);
  lines.push('');
  lines.push(`  try {`);
  
  for (const step of recording.steps) {
    if (step.intent) {
      lines.push(`    // ${step.intent}`);
    }

    const sel = step.target?.selectors?.[0];
    const locator = sel ? getPuppeteerLocator(sel) : '';
    const cssSel = sel ? getCssSelector(sel) : '';

    switch (step.type) {
      case 'navigate':
        lines.push(`    await page.goto('${step.url}');`);
        break;
      case 'click':
        if (locator) {
          if (locator.startsWith('page.$x')) {
            lines.push(`    const [element${step.order}] = await ${locator};`);
            lines.push(`    if (element${step.order}) await element${step.order}.click();`);
          } else {
            lines.push(`    await ${locator};`);
            lines.push(`    await page.click('${cssSel}');`);
          }
        }
        break;
      case 'dblclick':
        if (locator) {
          if (locator.startsWith('page.$x')) {
            lines.push(`    const [dblElement${step.order}] = await ${locator};`);
            lines.push(`    if (dblElement${step.order}) await dblElement${step.order}.click({ clickCount: 2 });`);
          } else {
            lines.push(`    await ${locator};`);
            lines.push(`    await page.click('${cssSel}', { clickCount: 2 });`);
          }
        }
        break;
      case 'fill':
      case 'select':
        if (locator) {
          const val = step.value?.replace(/'/g, "\\'") || '';
          if (locator.startsWith('page.$x')) {
            lines.push(`    const [fillElement${step.order}] = await ${locator};`);
            lines.push(`    if (fillElement${step.order}) await fillElement${step.order}.type('${val}');`);
          } else {
            lines.push(`    await ${locator};`);
            lines.push(`    await page.type('${cssSel}', '${val}');`);
          }
        }
        break;
      case 'submit':
        if (locator) {
          lines.push(`    await ${locator};`);
          lines.push(`    await page.evaluate(() => document.querySelector('${cssSel}')?.submit());`);
        }
        break;
      case 'keyboard':
        if (step.key) {
          lines.push(`    await page.keyboard.press('${step.key}');`);
        }
        break;
      case 'scroll':
        if (step.scroll) {
          lines.push(`    await page.evaluate(() => {`);
          lines.push(`      window.scrollTo(0, ${step.scroll.toY || 0});`);
          lines.push(`    });`);
        }
        break;
      case 'wait':
        lines.push(`    await new Promise(r => setTimeout(r, ${(step as any).durationMs || 1000}));`);
        break;
      case 'extract':
        lines.push(`    // Data extraction target`);
        if (cssSel) {
          lines.push(`    const extracted${step.order} = await page.$eval('${cssSel}', el => el.textContent);`);
          lines.push(`    console.log('Extracted data:', extracted${step.order});`);
        }
        break;
    }
  }

  lines.push('');
  lines.push(`    console.log('Workflow completed successfully.');`);
  lines.push(`  } catch (error) {`);
  lines.push(`    console.error('Workflow failed:', error);`);
  lines.push(`  } finally {`);
  lines.push(`    await browser.close();`);
  lines.push(`  }`);
  lines.push(`})();`);

  return lines.join('\n');
}
