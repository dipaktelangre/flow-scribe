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

Locator: locator('text=Replay: SUCCESS')
Expected: visible
Timeout: 15000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 15000ms
  - waiting for locator('text=Replay: SUCCESS')

```

```yaml
- banner:
  - text: FS
  - heading "FlowScribe" [level=1]
  - text: IDLE
  - button "Recording Library":
    - img
- button "Start Recording" [disabled]
- paragraph: "Replay: PLAYING"
- button "Pause Replay":
  - img
- button "Stop Replay":
  - img
- button "Go to Dashboard / Close Recording" [disabled]:
  - img
- button "Save Recording" [disabled]:
  - img
- button "Export Code" [disabled]:
  - img
- button "Discard Recording" [disabled]:
  - img
- main:
  - text: Timeline · 7 Replaying step 7 of 7...
  - img
  - text: ✓ navigate 0s
  - paragraph
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: ✓ navigate +0.0s
  - paragraph: http://localhost:3000/pages/dynamic-spa
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: ✓ wait +0.0s 2061
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: ✓ click ‹button› +2.1s
  - paragraph: role=button[name="Load Async Content"]
  - button "Screenshot of step 4 Screenshot":
    - img "Screenshot of step 4"
    - img
    - text: Screenshot
    - button "Download screenshot":
      - img
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: ✓ wait +2.1s 4004
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: fill ‹input› +6.1s
  - paragraph: "#spa-input"
  - text: Test SPA Input
  - button "Screenshot of step 6 Screenshot":
    - img "Screenshot of step 6"
    - img
    - text: Screenshot
    - button "Download screenshot":
      - img
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: click ‹button› +6.2s
  - paragraph: role=button[name="Submit SPA"]
  - button "Screenshot of step 7 Screenshot":
    - img "Screenshot of step 7"
    - img
    - text: Screenshot
    - button "Download screenshot":
      - img
  - button "Edit step":
    - img
  - button "Delete step":
    - img
- contentinfo:
  - paragraph: FlowScribe v1.0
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
  32 |   await expect(panelPage.locator('[data-type="wait"]').first()).toBeVisible();
  33 | 
  34 |   // Stop recording
  35 |   await panelPage.bringToFront();
  36 |   await panelPage.getByRole('button', { name: 'Stop Recording' }).click();
  37 |   
  38 |   // Reset page and Replay
  39 |   await page.bringToFront();
  40 |   await page.reload();
  41 |   
  42 |   // Play back (keep target tab 'page' active in window by not bringing panelPage to front)
  43 |   await panelPage.getByRole('button', { name: 'Play' }).click();
  44 | 
  45 |   // Wait for replay to finish. It should correctly wait 3s for the element and correctly trigger synthetic events.
> 46 |   await expect(panelPage.locator('text=Replay: SUCCESS')).toBeVisible({ timeout: 15000 });
     |                                                           ^ Error: expect(locator).toBeVisible() failed
  47 | 
  48 |   await page.bringToFront();
  49 |   await expect(page.locator('#spa-result')).toHaveText('Success: Test SPA Input');
  50 | });
  51 | 
```