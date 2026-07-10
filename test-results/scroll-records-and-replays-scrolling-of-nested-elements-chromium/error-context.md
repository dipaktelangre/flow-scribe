# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: scroll.test.ts >> records and replays scrolling of nested elements
- Location: e2e\tests\scroll.test.ts:4:5

# Error details

```
Error: expect(locator).toHaveCount(expected) failed

Locator:  locator('[data-type="scroll"]')
Expected: 3
Received: 0
Timeout:  5000ms

Call log:
  - Expect "toHaveCount" with timeout 5000ms
  - waiting for locator('[data-type="scroll"]')
    14 × locator resolved to 0 elements
       - unexpected value "0"

```

# Test source

```ts
  1  | import { test, expect } from '../fixtures/test-extension';
  2  | import path from 'path';
  3  | 
  4  | test('records and replays scrolling of nested elements', async ({ context, extensionId }) => {
  5  |   const page = await context.newPage();
  6  |   const panelPage = await context.newPage();
  7  |   
  8  |   await panelPage.goto(`chrome-extension://${extensionId}/src/sidepanel/index.html`);
  9  |   await panelPage.getByRole('button', { name: 'Start Recording' }).click();
  10 | 
  11 |   const fixtureUrl = 'http://localhost:3000/pages/scroll-layout.html';
  12 |   await page.goto(fixtureUrl);
  13 |   await page.waitForTimeout(2000); // Wait for content script to initialize
  14 | 
  15 |   // Scroll the inner container down
  16 |   const scrollArea = page.locator('#scroll-area');
  17 |   await scrollArea.evaluate((el) => {
  18 |     el.scrollTo(0, 1000);
  19 |   });
  20 |   
  21 |   // Wait a bit to ensure the scroll is recorded
  22 |   await page.waitForTimeout(2000);
  23 |   
  24 |   // Click the deeply nested button
  25 |   await page.locator('#deep-btn').click();
  26 |   
  27 |   // Verify it did something locally
  28 |   await expect(page.locator('#scroll-result')).toHaveText('Found it!');
  29 | 
  30 |   // Verify steps were recorded
  31 |   // Navigate, 3x scrolls, Click
> 32 |   await expect(panelPage.locator('[data-type="scroll"]')).toHaveCount(3);
     |                                                           ^ Error: expect(locator).toHaveCount(expected) failed
  33 |   await expect(panelPage.locator('[data-type="click"]')).toBeVisible();
  34 | 
  35 |   // Stop recording
  36 |   await panelPage.bringToFront();
  37 |   await panelPage.getByRole('button', { name: 'Stop Recording' }).click();
  38 |   await page.bringToFront();
  39 |   await page.reload();
  40 |   await expect(page.locator('#scroll-result')).toHaveText(''); // Ensure reset
  41 |   
  42 |   await panelPage.bringToFront();
  43 |   await panelPage.getByRole('button', { name: 'Play' }).click();
  44 | 
  45 |   // Wait for replay to finish
  46 |   await expect(panelPage.locator('text=Replay: SUCCESS')).toBeVisible({ timeout: 10000 });
  47 | 
  48 |   await page.bringToFront();
  49 |   await expect(page.locator('#scroll-result')).toHaveText('Found it!');
  50 | });
  51 | 
```