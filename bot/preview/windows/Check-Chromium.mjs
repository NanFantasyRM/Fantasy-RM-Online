import { chromium } from 'playwright';

try {
  const browser = await chromium.launch();
  await browser.close();
} catch {
  console.error('O Chromium nao abriu.');
  process.exitCode = 1;
}
