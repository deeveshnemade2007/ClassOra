import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './tests',
    testMatch: /.*\.spec\.mjs/,
    timeout: 30000,
    reporter: 'list',
    use: {
        baseURL: 'http://127.0.0.1:4174',
        channel: 'chrome',
        headless: true,
        viewport: { width: 1440, height: 900 }
    },
    webServer: {
        command: 'python -m http.server 4174 --bind 127.0.0.1 --directory public',
        port: 4174,
        reuseExistingServer: true
    }
});
