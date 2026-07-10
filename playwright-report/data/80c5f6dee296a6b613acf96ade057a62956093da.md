# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dynamic-spa.test.ts >> records and replays dynamic SPA with delayed elements and synthetic events
- Location: e2e\tests\dynamic-spa.test.ts:4:5

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('[data-type="wait"]')
Expected: visible
Error: strict mode violation: locator('[data-type="wait"]') resolved to 2 elements:
    1) <div data-type="wait" data-active-step="false">…</div> aka locator('div').filter({ hasText: 'wait+0.0s2063' }).nth(4)
    2) <div data-type="wait" data-active-step="false">…</div> aka locator('div').filter({ hasText: 'wait+2.1s3870' }).nth(4)

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('[data-type="wait"]')

```

# Test source

```ts
  1  | import { test, expect } from '../fixtures/test-extension';
  2  | import path from 'path';
  3  | 
  4  | test('records and replays dynamic SPA with delayed elements and synthetic events', async ({ context, extensionId }) => {
  5  |   const page = await context.newPage();
  6  |   const panelPage = await context.newPage();
  7  |   
  8  |   await panelPage.goto(`chrome-extension://${extensionId}/src/sidepanel/index.html`);
  9  |   await panelPage.getByRole('button', { name: 'Start Recording' }).click();
  10 | 
  11 |   const fixtureUrl = 'http://localhost:3000/pages/dynamic-spa.html';
  12 |   await page.goto(fixtureUrl);
  13 |   await page.waitForTimeout(2000); // Wait for content script to initialize
  14 | 
  15 |   // Trigger dynamic load
  16 |   await page.locator('#load-btn').click();
  17 |   
  18 |   // Wait for 3 seconds for content to appear and then interact
  19 |   await page.locator('#spa-input').waitFor({ state: 'visible', timeout: 5000 });
  20 |   
  21 |   // Test filling values correctly (triggering React-like synthetic events)
  22 |   await page.locator('#spa-input').fill('Test SPA Input');
  23 |   await page.locator('#spa-submit').click();
  24 |   
  25 |   // Verify it did something locally
  26 |   await expect(page.locator('#spa-result')).toHaveText('Success: Test SPA Input');
  27 | 
  28 |   // Verify steps were recorded
  29 |   // Navigate, Click (Load SPA), Wait, Fill, Click (Submit)
  30 |   await expect(panelPage.locator('[data-type="fill"]')).toBeVisible();
  31 |   await expect(panelPage.locator('[data-type="click"]')).toHaveCount(2);
> 32 |   await expect(panelPage.locator('[data-type="wait"]')).toBeVisible();
     |                                                         ^ Error: expect(locator).toBeVisible() failed
  33 | 
  34 |   // Stop recording
  35 |   await panelPage.bringToFront();
  36 |   await panelPage.getByRole('button', { name: 'Stop Recording' }).click();
  37 |   
  38 |   // Reset page and Replay
  39 |   await page.bringToFront();
  40 |   await page.reload();
  41 |   
  42 |   await panelPage.bringToFront();
  43 |   await panelPage.getByRole('button', { name: 'Play' }).click();
  44 | 
  45 |   // Wait for replay to finish. It should correctly wait 3s for the element and correctly trigger synthetic events.
  46 |   await expect(panelPage.locator('text=Replay: SUCCESS')).toBeVisible({ timeout: 15000 });
  47 | 
  48 |   await page.bringToFront();
  49 |   await expect(page.locator('#spa-result')).toHaveText('Success: Test SPA Input');
  50 | });
  51 | 
```