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

Locator: locator('[data-type="click"]')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('[data-type="click"]')

```

```yaml
- banner:
  - text: FS
  - heading "FlowScribe" [level=1]
  - text: REC
  - button "Recording Library":
    - img
- button "Stop Recording"
- paragraph: Recording...
- button "Mark Data Target":
  - img
- text: "5"
- main:
  - text: Timeline · 5
  - img
  - text: navigate 0s
  - paragraph
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: navigate +0.0s
  - paragraph: http://localhost:3000/pages/iframe-page
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: wait +0.0s 2587
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: fill ‹input› +2.6s
  - paragraph: "#demo-input"
  - text: Playwright Test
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
  - text: submit ‹form› +3.2s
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
  29 |   // 6. Verify steps were recorded
  30 |   // Step 1: Navigate, Step 2: Fill, Step 3: Click
  31 |   await expect(panelPage.locator('[data-type="fill"]')).toBeVisible();
> 32 |   await expect(panelPage.locator('[data-type="click"]')).toBeVisible();
     |                                                          ^ Error: expect(locator).toBeVisible() failed
  33 | 
  34 |   // 5. Stop recording
  35 |   await panelPage.bringToFront();
  36 |   await panelPage.getByRole('button', { name: 'Stop Recording' }).click();
  37 | 
  38 |   // 7. Reset the page and replay
  39 |   await page.bringToFront();
  40 |   await page.reload();
  41 |   const resetFrame = page.frameLocator('iframe[name="output-frame"]');
  42 |   await expect(resetFrame.locator('#result')).toHaveText(''); // Empty again
  43 |   
  44 |   await panelPage.bringToFront();
  45 |   await panelPage.getByRole('button', { name: 'Play' }).click();
  46 | 
  47 |   // Wait for replay to finish
  48 |   await expect(panelPage.locator('text=Replay: SUCCESS')).toBeVisible({ timeout: 10000 });
  49 | 
  50 |   // Verify the replay successfully inputted text and clicked submit inside the iframe
  51 |   await page.bringToFront();
  52 |   await expect(resetFrame.locator('#result')).toHaveText('Submitted: Playwright Test');
  53 | });
  54 | 
```