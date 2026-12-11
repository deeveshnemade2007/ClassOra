import { test, expect } from '@playwright/test';
import path from 'node:path';

const SHOTS_DIR = process.env.CLASSORA_SHOTS_DIR || '';

test.describe('ClassOra end-to-end verification', () => {
    test('all views, A/B/C-Wing rooms, allocation, library 300-seat flow, and responsive layout work with zero errors', async ({ page }) => {
        const consoleErrors = [];
        const pageErrors = [];

        page.on('console', msg => {
            if (msg.type() === 'error') consoleErrors.push(msg.text());
        });
        page.on('pageerror', err => {
            pageErrors.push(err.message);
        });

        await page.goto('/index.html');
        await expect(page.locator('h1')).toContainText('Every space.');

        // Load optional sample campus dataset
        await page.getByRole('button', { name: 'Load sample campus data' }).click();
        await expect(page.getByText('Campus wings & library capacity')).toBeVisible();
        await expect(page.getByText('A-Wing').first()).toBeVisible();
        await expect(page.getByText('B-Wing').first()).toBeVisible();
        await expect(page.getByText('C-Wing').first()).toBeVisible();

        if (SHOTS_DIR) {
            await page.screenshot({ path: path.join(SHOTS_DIR, 'overview-desktop.png'), fullPage: false });
        }

        // Rooms: verify A/B/C-Wing quick filter pills and add a room in C-Wing
        await page.goto('/index.html#rooms');
        await expect(page.getByRole('button', { name: /A-Wing/ })).toBeVisible();
        await expect(page.getByRole('button', { name: /B-Wing/ })).toBeVisible();
        await expect(page.getByRole('button', { name: /C-Wing/ })).toBeVisible();

        await page.locator('#rf input[name="name"]').fill('C-205');
        await page.locator('#rf select[name="building"]').selectOption('C-Wing');
        await page.locator('#rf input[name="cap"]').fill('48');
        await page.getByRole('button', { name: 'Add room' }).click();
        await expect(page.locator('table').getByText('C-205', { exact: true })).toBeVisible();

        await page.getByRole('button', { name: /^C-Wing/ }).click();
        await expect(page.locator('table').getByText('C-205', { exact: true })).toBeVisible();

        // Allocation: recommend room and submit request
        await page.goto('/index.html#allocate');
        await page.locator('#af input[name="subject"]').fill('Distributed Systems');
        await page.locator('#af input[name="division"]').fill('CS-C');
        await page.locator('#af input[name="faculty"]').fill('FAC-209');
        await page.locator('#af input[name="students"]').fill('42');
        await page.locator('#af select[name="day"]').selectOption('0');
        await page.locator('#af select[name="slot"]').selectOption('2');
        await page.locator('#af input[type="checkbox"][value="Projector"]').check();
        await page.getByRole('button', { name: 'Recommend room' }).click();
        await expect(page.getByText('Recommendations')).toBeVisible();
        await page.getByRole('button', { name: 'Send for approval' }).first().click();

        // Timetable: verify weekly grid and CSV export button
        await page.goto('/index.html#timetable');
        await expect(page.locator('.tt-table')).toBeVisible();
        if (SHOTS_DIR) {
            await page.screenshot({ path: path.join(SHOTS_DIR, 'timetable-desktop.png'), fullPage: false });
        }

        // Library: 300-seat student entry & exit
        await page.goto('/index.html#library');
        await expect(page.getByRole('heading', { name: /Library occupancy \(300 seats\)/ })).toBeVisible();
        await page.getByRole('button', { name: 'Reset to 0' }).click();
        await expect(page.locator('.kpi').nth(1)).toContainText('0');
        await expect(page.locator('.kpi').nth(2)).toContainText('300');

        await page.locator('#libf input[name="student"]').fill('2024CS042');
        await page.locator('#libf input[name="count"]').fill('25');
        await page.getByRole('button', { name: 'Enter Library' }).click();
        await expect(page.locator('.kpi').nth(1)).toContainText('25');
        await expect(page.locator('.kpi').nth(2)).toContainText('275');
        await expect(page.locator('table').getByText('2024CS042', { exact: true })).toBeVisible();

        await page.getByRole('button', { name: '+10 Enter' }).click();
        await expect(page.locator('.kpi').nth(1)).toContainText('35');
        await expect(page.locator('.kpi').nth(2)).toContainText('265');

        await page.getByRole('button', { name: '-5 Exit' }).click();
        await expect(page.locator('.kpi').nth(1)).toContainText('30');
        await expect(page.locator('.kpi').nth(2)).toContainText('270');

        if (SHOTS_DIR) {
            await page.screenshot({ path: path.join(SHOTS_DIR, 'library-desktop.png'), fullPage: false });
        }

        // Occupancy, Conflicts, Analytics
        for (const hash of ['#occupancy', '#conflicts', '#analytics']) {
            await page.goto(`/index.html${hash}`);
            const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
            expect(overflow).toBe(false);
        }

        // Admin: set passcode and approve valid request
        await page.goto('/index.html#admin');
        await page.locator('#lf input[name="pw"]').fill('1234');
        await page.getByRole('button', { name: 'Set passcode' }).click();
        await expect(page.getByText('Admin dashboard')).toBeVisible();
        await page.getByRole('button', { name: 'Accept' }).first().click();

        // Mobile viewport check (390x844)
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/index.html#overview');
        await expect(page.locator('#sidebar')).toBeHidden();
        await page.locator('#burger').click();
        await expect(page.locator('#sidebar')).toBeVisible();
        await page.locator('#sidebar-close').click();
        await expect(page.locator('#sidebar')).toBeHidden();

        const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        expect(mobileOverflow).toBe(false);

        if (SHOTS_DIR) {
            await page.screenshot({ path: path.join(SHOTS_DIR, 'overview-mobile.png'), fullPage: false });
        }

        expect(consoleErrors).toEqual([]);
        expect(pageErrors).toEqual([]);
    });
});
