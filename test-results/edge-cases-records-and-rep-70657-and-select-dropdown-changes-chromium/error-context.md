# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: edge-cases.test.ts >> records and replays sensitive field masking and select dropdown changes
- Location: e2e\tests\edge-cases.test.ts:3:5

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
- text: "7"
- main:
  - text: Timeline · 7 🔒 2
  - img
  - text: navigate 0s
  - paragraph
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: navigate +0.0s
  - paragraph: http://localhost:3000/pages/edge-cases
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: wait +0.0s 2072
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: fill ‹input› +2.1s
  - paragraph: "#password-input"
  - text: ••••••••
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
  - text: select ‹select› +2.1s
  - paragraph: "#theme-select"
  - text: cyberpunk
  - button "Screenshot of step 5 Screenshot":
    - img "Screenshot of step 5"
    - img
    - text: Screenshot
    - button "Download screenshot":
      - img
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: fill ‹input› +2.6s
  - paragraph: "#cvv-input"
  - text: ••••••••
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: submit ‹form› +3.1s
  - paragraph: "#edge-form"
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
  2  | 
  3  | test('records and replays sensitive field masking and select dropdown changes', async ({ context, extensionId }) => {
  4  |   const page = await context.newPage();
  5  |   const panelPage = await context.newPage();
  6  |   
  7  |   await panelPage.goto(`chrome-extension://${extensionId}/src/sidepanel/index.html`);
  8  |   await panelPage.getByRole('button', { name: 'Start Recording' }).click();
  9  |   // Wait for recording to start
  10 |   await expect(panelPage.getByRole('button', { name: 'Stop Recording' })).toBeVisible();
  11 | 
  12 |   const fixtureUrl = 'http://localhost:3000/pages/edge-cases.html';
  13 |   await page.goto(fixtureUrl);
  14 |   await page.waitForTimeout(2000); // Wait for content script to initialize
  15 | 
  16 |   // Fill password
  17 |   await page.locator('#password-input').fill('mySecretPassword');
  18 |   // Fill CVV (sensitive keyword)
  19 |   await page.locator('#cvv-input').fill('123');
  20 |   
  21 |   // Select option from dropdown
  22 |   await page.locator('#theme-select').selectOption('cyberpunk');
  23 |   
  24 |   // Submit the form
  25 |   await page.locator('#submit-btn').click();
  26 |   
  27 |   // Verify it did something locally
  28 |   await expect(page.locator('#edge-result')).toHaveText('Submitted successfully');
  29 | 
  30 |   // Verify steps were recorded on panel page
  31 |   // There should be two masked sensitive inputs
  32 |   await expect(panelPage.locator('text=••••••••')).toHaveCount(2);
  33 |   // There should be a select step with value cyberpunk
  34 |   await expect(panelPage.locator('text=cyberpunk')).toBeVisible();
  35 |   // There should be a click step on submit-btn
> 36 |   await expect(panelPage.locator('[data-type="click"]')).toBeVisible();
     |                                                          ^ Error: expect(locator).toBeVisible() failed
  37 | 
  38 |   // Stop recording
  39 |   await panelPage.bringToFront();
  40 |   await panelPage.getByRole('button', { name: 'Stop Recording' }).click();
  41 |   
  42 |   // Reset page and Replay
  43 |   await page.bringToFront();
  44 |   await page.reload();
  45 |   await expect(page.locator('#edge-result')).toHaveText(''); // Ensure reset
  46 |   
  47 |   await panelPage.bringToFront();
  48 |   await panelPage.getByRole('button', { name: 'Play' }).click();
  49 | 
  50 |   // Wait for replay to finish
  51 |   await expect(panelPage.locator('text=Replay: SUCCESS')).toBeVisible({ timeout: 15000 });
  52 | 
  53 |   await page.bringToFront();
  54 |   await expect(page.locator('#edge-result')).toHaveText('Submitted successfully');
  55 |   await expect(page.locator('#theme-select')).toHaveValue('cyberpunk');
  56 | });
  57 | 
```