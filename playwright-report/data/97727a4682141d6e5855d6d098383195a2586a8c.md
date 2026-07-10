# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: keyboard.test.ts >> records and replays keyboard Tab navigation and Enter submission
- Location: e2e\tests\keyboard.test.ts:4:5

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('[data-type="click"]').or(locator('[data-type="submit"]'))
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('[data-type="click"]').or(locator('[data-type="submit"]'))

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
- text: "6"
- main:
  - text: Timeline · 6
  - img
  - text: navigate 0s
  - paragraph
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: navigate +0.0s
  - paragraph: http://localhost:3000/pages/keyboard-form
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: keyboard ‹input› +2.1s
  - paragraph: "#first-name"
  - text: Tab
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: keyboard ‹input› +2.1s
  - paragraph: "#last-name"
  - text: Tab
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: keyboard ‹button› +2.1s
  - paragraph: role=button[name="Submit"]
  - text: Enter
  - button "Edit step":
    - img
  - button "Delete step":
    - img
  - img
  - text: submit ‹form› +2.1s
  - paragraph: "#key-form"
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
  4  | test('records and replays keyboard Tab navigation and Enter submission', async ({ context, extensionId }) => {
  5  |   const page = await context.newPage();
  6  |   const panelPage = await context.newPage();
  7  |   
  8  |   await panelPage.goto(`chrome-extension://${extensionId}/src/sidepanel/index.html`);
  9  |   await panelPage.getByRole('button', { name: 'Start Recording' }).click();
  10 | 
  11 |   const fixtureUrl = 'http://localhost:3000/pages/keyboard-form.html';
  12 |   await page.goto(fixtureUrl);
  13 |   await page.waitForTimeout(2000); // Wait for content script to initialize
  14 | 
  15 |   // Use raw keyboard events to fill the form without clicking
  16 |   await page.locator('#first-name').click(); // Initial focus
  17 |   await page.keyboard.type('John');
  18 |   await page.keyboard.press('Tab');
  19 |   await page.keyboard.type('Doe');
  20 |   await page.keyboard.press('Tab');
  21 |   await page.keyboard.press('Enter');
  22 |   
  23 |   // Verify it did something locally
  24 |   await expect(page.locator('#key-result')).toHaveText('Form Submitted');
  25 | 
  26 |   // Verify steps were recorded as keyboard actions
  27 |   await expect(panelPage.locator('text=Tab')).toHaveCount(2);
  28 |   // Pressing Enter on a submit button records a click/submit step, not a raw keyboard event
> 29 |   await expect(panelPage.locator('[data-type="click"]').or(panelPage.locator('[data-type="submit"]'))).toBeVisible();
     |                                                                                                        ^ Error: expect(locator).toBeVisible() failed
  30 | 
  31 |   // Stop recording
  32 |   await panelPage.bringToFront();
  33 |   await panelPage.getByRole('button', { name: 'Stop Recording' }).click();
  34 |   
  35 |   // Reset page and Replay
  36 |   await page.bringToFront();
  37 |   await page.reload();
  38 |   await expect(page.locator('#key-result')).toHaveText(''); // Ensure reset
  39 |   
  40 |   await panelPage.bringToFront();
  41 |   await panelPage.getByRole('button', { name: 'Play' }).click();
  42 | 
  43 |   // Wait for replay to finish
  44 |   await expect(panelPage.locator('text=Replay: SUCCESS')).toBeVisible({ timeout: 10000 });
  45 | 
  46 |   await page.bringToFront();
  47 |   await expect(page.locator('#key-result')).toHaveText('Form Submitted');
  48 |   await expect(page.locator('#first-name')).toHaveValue('John');
  49 |   await expect(page.locator('#last-name')).toHaveValue('Doe');
  50 | });
  51 | 
```