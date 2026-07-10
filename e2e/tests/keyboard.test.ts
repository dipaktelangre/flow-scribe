import { test, expect } from '../fixtures/test-extension';
import path from 'path';

test('records and replays keyboard Tab navigation and Enter submission', async ({ context, extensionId }) => {
  const page = await context.newPage();
  const panelPage = await context.newPage();
  
  await panelPage.goto(`chrome-extension://${extensionId}/src/sidepanel/index.html`);
  await panelPage.getByRole('button', { name: 'Start Recording' }).click();

  const fixtureUrl = 'http://localhost:3000/pages/keyboard-form.html';
  await page.goto(fixtureUrl);
  await page.waitForTimeout(2000); // Wait for content script to initialize

  // Fill first name and navigate via Tab
  await page.locator('#first-name').focus();
  await page.keyboard.type('John');
  await page.keyboard.press('Tab');

  // Fill last name and navigate via Tab
  await page.locator('#last-name').focus();
  await page.keyboard.type('Doe');
  await page.keyboard.press('Tab');

  // Submit via Enter key
  await page.keyboard.press('Enter');
  
  // Verify it did something locally
  await expect(page.locator('#key-result')).toHaveText('Form Submitted');

  // Verify steps were recorded as keyboard actions
  await expect(panelPage.locator('text=Tab')).toHaveCount(2);
  // Pressing Enter on a submit button records a click/submit step, not a raw keyboard event
  await expect(panelPage.locator('[data-type="click"]').or(panelPage.locator('[data-type="submit"]')).first()).toBeVisible();

  // Stop recording
  await panelPage.bringToFront();
  await panelPage.getByRole('button', { name: 'Stop Recording' }).click();
  
  // Reset page and Replay
  await page.bringToFront();
  await page.reload();
  await expect(page.locator('#key-result')).toHaveText(''); // Ensure reset
  
  await panelPage.bringToFront();
  await panelPage.getByRole('button', { name: 'Play' }).click();

  // Wait for replay to finish
  await expect(panelPage.locator('text=Replay: SUCCESS')).toBeVisible({ timeout: 15000 });

  await page.bringToFront();
  await expect(page.locator('#key-result')).toHaveText('Form Submitted');
  await expect(page.locator('#first-name')).toHaveValue('John');
  await expect(page.locator('#last-name')).toHaveValue('Doe');
});
