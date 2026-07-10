import { test, expect } from '../fixtures/test-extension';
import path from 'path';

test('records and replays scrolling of nested elements', async ({ context, extensionId }) => {
  const page = await context.newPage();
  const panelPage = await context.newPage();
  
  await panelPage.goto(`chrome-extension://${extensionId}/src/sidepanel/index.html`);
  await panelPage.getByRole('button', { name: 'Start Recording' }).click();

  const fixtureUrl = 'http://localhost:3000/pages/scroll-layout.html';
  await page.goto(fixtureUrl);
  await page.waitForTimeout(2000); // Wait for content script to initialize

  // Scroll the inner container down
  const scrollArea = page.locator('#scroll-area');
  await scrollArea.evaluate((el) => {
    el.scrollTo(0, 1000);
  });
  
  // Wait a bit to ensure the scroll is recorded
  await page.waitForTimeout(2000);
  
  // Click the deeply nested button
  await page.locator('#deep-btn').click();
  
  // Verify it did something locally
  await expect(page.locator('#scroll-result')).toHaveText('Found it!');

  // Verify steps were recorded
  // Navigate, scroll(s), Click
  await expect(panelPage.locator('[data-type="scroll"]').first()).toBeVisible();
  await expect(panelPage.locator('[data-type="click"]')).toBeVisible();

  // Stop recording
  await panelPage.bringToFront();
  await panelPage.getByRole('button', { name: 'Stop Recording' }).click();
  // Reset page and Replay
  await page.bringToFront();
  await page.reload();
  await expect(page.locator('#scroll-result')).toHaveText(''); // Ensure reset
  
  // Play back (keep target tab 'page' active in window by not bringing panelPage to front)
  await panelPage.getByRole('button', { name: 'Play' }).click();

  // Wait for replay to finish
  await expect(panelPage.locator('text=Replay: SUCCESS')).toBeVisible({ timeout: 10000 });

  await page.bringToFront();
  await expect(page.locator('#scroll-result')).toHaveText('Found it!');
});
