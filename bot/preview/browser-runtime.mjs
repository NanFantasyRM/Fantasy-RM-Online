import { chromium } from 'playwright';

export const useSystemChrome = process.platform === 'win32';

export function launchMediaBrowser() {
  return chromium.launch(useSystemChrome ? { channel: 'chrome', headless: true } : {});
}
