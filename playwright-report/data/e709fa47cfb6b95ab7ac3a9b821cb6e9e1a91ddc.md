# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: iframe.test.ts >> records and replays clicks inside nested iframes
- Location: e2e\tests\iframe.test.ts:4:5

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('text=Replay: SUCCESS')
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 10000ms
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
- paragraph: "Replay: FAILURE"
- button "Replay Recording":
  - img
- button "Go to Dashboard / Close Recording":
  - img
- button "Save Recording":
  - img
- button "Export Code":
  - img
- button "Discard Recording":
  - img
- main:
  - text: Timeline · 4
  - img
  - text: Replay Failed Step simulation failed
  - img
  - text: ✓ navigate +0.1s
  - paragraph: http://localhost:3000/pages/iframe-page
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: ✓ wait +0.1s 2152
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: fill ‹input› +2.2s
  - paragraph: "#demo-input"
  - text: Playwright Test
  - button "Screenshot of step 3 Screenshot":
    - img "Screenshot of step 3"
    - img
    - text: Screenshot
    - button "Download screenshot":
      - img
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: submit ‹form› +2.2s
  - paragraph: form:nth-child(3)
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
  4  | test('records and replays clicks inside nested iframes', async ({ context, extensionId }) => {
  5  |   const page = await context.newPage();
  6  |   
  7  |   // 1. Open the extension sidepanel
  8  |   const panelPage = await context.newPage();
  9  |   await panelPage.goto(`chrome-extension://${extensionId}/src/sidepanel/index.html`);
  10 |   
  11 |   // 2. Start recording
  12 |   await panelPage.getByRole('button', { name: 'Start Recording' }).click();
  13 |   // Wait for the recording state to be fully active in storage and UI before navigating
  14 |   await expect(panelPage.getByRole('button', { name: 'Stop Recording' })).toBeVisible();
  15 | 
  16 |   // 3. Navigate to iframe test page
  17 |   const fixtureUrl = 'http://localhost:3000/pages/iframe-page.html';
  18 |   await page.goto(fixtureUrl);
  19 |   await page.waitForTimeout(2000); // Wait for content script to initialize
  20 | 
  21 |   // 4. Interact with iframe
  22 |   const frame = page.frameLocator('iframe[name="output-frame"]');
  23 |   await frame.locator('#demo-input').fill('Playwright Test');
  24 |   await frame.locator('#submit-btn').click();
  25 |   
  26 |   // Verify it did something locally
  27 |   await expect(frame.locator('#result')).toHaveText('Submitted: Playwright Test');
  28 | 
  29 |   // Step 1: Navigate, Step 2: Fill, Step 3: Click/Submit
  30 |   await expect(panelPage.locator('[data-type="fill"]')).toBeVisible();
  31 |   await expect(panelPage.locator('[data-type="click"]').or(panelPage.locator('[data-type="submit"]'))).toBeVisible();
  32 | 
  33 |   // 5. Stop recording
  34 |   await panelPage.bringToFront();
  35 |   await panelPage.getByRole('button', { name: 'Stop Recording' }).click();
  36 | 
  37 |   // 7. Reset the page and replay
  38 |   await page.bringToFront();
  39 |   await page.reload();
  40 |   const resetFrame = page.frameLocator('iframe[name="output-frame"]');
  41 |   await expect(resetFrame.locator('#result')).toHaveText(''); // Empty again
  42 |   
  43 |   await panelPage.bringToFront();
  44 |   await panelPage.getByRole('button', { name: 'Play' }).click();
  45 | 
  46 |   // Wait for replay to finish
> 47 |   await expect(panelPage.locator('text=Replay: SUCCESS')).toBeVisible({ timeout: 10000 });
     |                                                           ^ Error: expect(locator).toBeVisible() failed
  48 | 
  49 |   // Verify the replay successfully inputted text and clicked submit inside the iframe
  50 |   await page.bringToFront();
  51 |   await expect(resetFrame.locator('#result')).toHaveText('Submitted: Playwright Test');
  52 | });
  53 | 
```