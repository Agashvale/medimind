import { test, expect } from '@playwright/test';

test('capture all UI modules', async ({ page }) => {
  // Set viewport to a standard desktop size
  await page.setViewportSize({ width: 1280, height: 800 });

  // Navigate to the app
  await page.goto('http://localhost:3000');
  await page.screenshot({ path: 'verification/debug_start.png' });

  // Accept consent if modal appears
  await page.waitForTimeout(2000); // Wait for modal to potentially load
  const checkbox = page.locator('input[type="checkbox"]');
  if (await checkbox.isVisible()) {
    await checkbox.check();
    await page.click('text=Begin Session');
  }

  // Wait for the app to load
  await page.waitForSelector('text=Digital Twin', { timeout: 10000 }).catch(() => null);

  // 1. Digital Twin (Default)
  await page.screenshot({ path: 'verification/final_01_digital_twin.png' });

  // 2. MindCheck
  await page.click('text=MindCheck');
  await page.waitForSelector('text=Dr. Maya Chen');
  await page.screenshot({ path: 'verification/final_02_mindcheck.png' });

  // 3. MedSafe
  await page.click('text=MedSafe');
  await page.waitForSelector('text=Medication List');
  await page.screenshot({ path: 'verification/final_03_medsafe.png' });

  // 4. NoteEase
  await page.click('text=NoteEase');
  await page.waitForSelector('text=Clinical Transcript');
  await page.screenshot({ path: 'verification/final_04_noteease.png' });

  // 5. Privacy Center
  await page.click('text=Privacy Center');
  await page.waitForSelector('text=Data Sovereignty');
  await page.screenshot({ path: 'verification/final_05_privacy.png' });
});
