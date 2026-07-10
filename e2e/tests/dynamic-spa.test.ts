import { test, expect } from '../fixtures/test-extension';
import path from 'path';

test('records and replays dynamic SPA with delayed elements and synthetic events', async ({ context, extensionId }) => {
  const page = await context.newPage();
  const panelPage = await context.newPage();
  
  await panelPage.goto(`chrome-extension://${extensionId}/src/sidepanel/index.html`);
  await panelPage.getByRole('button', { name: 'Start Recording' }).click();

  const fixtureUrl = 'http://localhost:3000/pages/dynamic-spa.html';
  await page.goto(fixtureUrl);
  await page.waitForTimeout(2000); // Wait for content script to initialize

  // Trigger dynamic load
  await page.locator('#load-btn').click();
  
  // Wait for 3 seconds for content to appear and then interact
  await page.locator('#spa-input').waitFor({ state: 'visible', timeout: 5000 });
  
  // Test filling values correctly (triggering React-like synthetic events)
  await page.locator('#spa-input').fill('Test SPA Input');
  await page.locator('#spa-submit').click();
  
  // Verify it did something locally
  await expect(page.locator('#spa-result')).toHaveText('Success: Test SPA Input');

  // Verify steps were recorded
  // Navigate, Click (Load SPA), Wait, Fill, Click (Submit)
  await expect(panelPage.locator('[data-type="fill"]')).toBeVisible();
  await expect(panelPage.locator('[data-type="click"]')).toHaveCount(2);
  await expect(panelPage.locator('[data-type="wait"]').first()).toBeVisible();

  // Stop recording
  await panelPage.bringToFront();
  await panelPage.getByRole('button', { name: 'Stop Recording' }).click();
  
  // Reset page and Replay
  await page.bringToFront();
  await page.reload();
  
  // Play back (keep target tab 'page' active in window by not bringing panelPage to front)
  await panelPage.getByRole('button', { name: 'Play' }).click();

  // Wait for replay to finish. It should correctly wait 3s for the element and correctly trigger synthetic events.
  await expect(panelPage.locator('text=Replay: SUCCESS')).toBeVisible({ timeout: 15000 });

  await page.bringToFront();
  await expect(page.locator('#spa-result')).toHaveText('Success: Test SPA Input');
});
