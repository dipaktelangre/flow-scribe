import { test, expect } from '../fixtures/test-extension';
import path from 'path';

test('records and replays clicks inside nested iframes', async ({ context, extensionId }) => {
  const page = await context.newPage();
  
  // 1. Open the extension sidepanel
  const panelPage = await context.newPage();
  await panelPage.goto(`chrome-extension://${extensionId}/src/sidepanel/index.html`);
  
  // 2. Start recording
  await panelPage.getByRole('button', { name: 'Start Recording' }).click();
  // Wait for the recording state to be fully active in storage and UI before navigating
  await expect(panelPage.getByRole('button', { name: 'Stop Recording' })).toBeVisible();

  // 3. Navigate to iframe test page
  const fixtureUrl = 'http://localhost:3000/pages/iframe-page.html';
  await page.goto(fixtureUrl);
  await page.waitForTimeout(2000); // Wait for content script to initialize

  // 4. Interact with iframe
  const frame = page.frameLocator('iframe[name="output-frame"]');
  await frame.locator('#demo-input').fill('Playwright Test');
  await frame.locator('#submit-btn').click();
  
  // Verify it did something locally
  await expect(frame.locator('#result')).toHaveText('Submitted: Playwright Test');

  // Step 1: Navigate, Step 2: Fill, Step 3: Click/Submit
  await expect(panelPage.locator('[data-type="fill"]')).toBeVisible();
  await expect(panelPage.locator('[data-type="click"]').or(panelPage.locator('[data-type="submit"]'))).toBeVisible();

  // 5. Stop recording
  await panelPage.bringToFront();
  await panelPage.getByRole('button', { name: 'Stop Recording' }).click();

  // 7. Reset the page and replay
  await page.bringToFront();
  await page.reload();
  const resetFrame = page.frameLocator('iframe[name="output-frame"]');
  await expect(resetFrame.locator('#result')).toHaveText(''); // Empty again
  
  // Play back (keep target tab 'page' active in window by not bringing panelPage to front)
  await panelPage.getByRole('button', { name: 'Play' }).click();

  // Wait for replay to finish
  await expect(panelPage.locator('text=Replay: SUCCESS')).toBeVisible({ timeout: 10000 });

  // Verify the replay successfully inputted text and clicked submit inside the iframe
  await page.bringToFront();
  await expect(resetFrame.locator('#result')).toHaveText('Submitted: Playwright Test');
});
