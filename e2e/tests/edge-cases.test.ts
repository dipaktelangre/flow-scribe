import { test, expect } from '../fixtures/test-extension';

test('records and replays sensitive field masking and select dropdown changes', async ({ context, extensionId }) => {
  const page = await context.newPage();
  const panelPage = await context.newPage();
  
  await panelPage.goto(`chrome-extension://${extensionId}/src/sidepanel/index.html`);
  await panelPage.getByRole('button', { name: 'Start Recording' }).click();
  // Wait for recording to start
  await expect(panelPage.getByRole('button', { name: 'Stop Recording' })).toBeVisible();

  const fixtureUrl = 'http://localhost:3000/pages/edge-cases.html';
  await page.goto(fixtureUrl);
  await page.waitForTimeout(2000); // Wait for content script to initialize

  // Fill password
  await page.locator('#password-input').fill('mySecretPassword');
  // Fill CVV (sensitive keyword)
  await page.locator('#cvv-input').fill('123');
  
  // Select option from dropdown
  await page.locator('#theme-select').selectOption('cyberpunk');
  
  // Submit the form
  await page.locator('#submit-btn').click();
  
  // Verify it did something locally
  await expect(page.locator('#edge-result')).toHaveText('Submitted successfully');

  // Verify steps were recorded on panel page
  // There should be two masked sensitive inputs
  await expect(panelPage.locator('text=••••••••')).toHaveCount(2);
  // There should be a select step with value cyberpunk
  await expect(panelPage.locator('text=cyberpunk')).toBeVisible();
  // There should be a click or submit step
  await expect(panelPage.locator('[data-type="click"]').or(panelPage.locator('[data-type="submit"]'))).toBeVisible();

  // Stop recording
  await panelPage.bringToFront();
  await panelPage.getByRole('button', { name: 'Stop Recording' }).click();
  
  // Reset page and Replay
  await page.bringToFront();
  await page.reload();
  await expect(page.locator('#edge-result')).toHaveText(''); // Ensure reset
  
  // Play back (keep target tab 'page' active in window by not bringing panelPage to front)
  await panelPage.getByRole('button', { name: 'Play' }).click();

  // Wait for replay to finish
  await expect(panelPage.locator('text=Replay: SUCCESS')).toBeVisible({ timeout: 15000 });

  await page.bringToFront();
  await expect(page.locator('#edge-result')).toHaveText('Submitted successfully');
  await expect(page.locator('#theme-select')).toHaveValue('cyberpunk');
});
