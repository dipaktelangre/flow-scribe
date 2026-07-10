import { test, expect } from '../fixtures/test-extension';
import path from 'path';

test('records, exports, deletes, and imports workflows successfully', async ({ context, extensionId }) => {
  const page = await context.newPage();
  const panelPage = await context.newPage();
  
  await panelPage.goto(`chrome-extension://${extensionId}/src/sidepanel/index.html`);
  
  // Start Recording
  await panelPage.getByTitle('Start Recording').click();

  const fixtureUrl = 'http://localhost:3000/pages/keyboard-form.html';
  await page.goto(fixtureUrl);
  await page.waitForTimeout(1000); // Wait for content script to initialize

  // Interact
  await page.locator('#first-name').fill('testuser');
  
  // Stop recording
  await panelPage.bringToFront();
  await panelPage.getByTitle('Stop Recording').click();
  
  // Save recording
  await panelPage.getByTitle('Save Recording').click();
  
  // Fill save recording modal
  await panelPage.getByPlaceholder('e.g. Login Flow Success').fill('Export Import Test');
  await panelPage.getByRole('button', { name: 'Save', exact: true }).click();


  
  // Verify it exists in Library
  await expect(panelPage.getByText('Export Import Test')).toBeVisible();

  // Export all (wait for download)
  const downloadPromise = panelPage.waitForEvent('download');
  await panelPage.getByTitle('Export All').click();
  const download = await downloadPromise;
  
  // Save download to a temporary path
  const exportPath = await download.path();
  expect(exportPath).toBeTruthy();

  // Delete the recording
  // We need to accept the confirm dialog
  panelPage.on('dialog', dialog => dialog.accept());
  await panelPage.getByTitle('Delete').first().click();

  // Verify it is gone
  await expect(panelPage.getByText('Export Import Test')).not.toBeVisible();
  await expect(panelPage.getByText('No recordings saved yet.')).toBeVisible();

  // Import the data
  // The 'Import Data' button triggers a hidden file input.
  const fileChooserPromise = panelPage.waitForEvent('filechooser');
  await panelPage.getByTitle('Import Data').click();
  const fileChooser = await fileChooserPromise;
  await fileChooser.setFiles(exportPath!);

  // Verify import status bar shows success message
  await expect(panelPage.locator('text=Import completed successfully!')).toBeVisible();

  // Verify it is back
  await expect(panelPage.getByText('Export Import Test')).toBeVisible();
});
