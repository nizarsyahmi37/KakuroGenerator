import { expect, test } from '@playwright/test';
import { cells, emptyCellIndex, fresh, puzzleReady } from './helpers';

test.beforeEach(async ({ page }) => { await fresh(page); await page.goto('/'); await expect(cells(page).first()).toBeVisible(); await puzzleReady(page); });

test('skip link is the first tab stop and moves focus to the main content', async ({ page }) => {
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
});

test('arrow keys move between white cells, skipping blocks, and focus stays on the grid', async ({ page }) => {
    // Work out the expected moves from the board itself: blocks are announced as "block".
    const { w, white } = await page.evaluate(() => {
        const ls = [...document.querySelectorAll('[role=gridcell]')].map((c) => c.getAttribute('aria-label') ?? '');
        return { w: Math.round(Math.sqrt(ls.length)), white: ls.map((l) => !/block/.test(l)) };
    });
    const h = white.length / w;
    const walk = (from: number, dr: number, dc: number) => {
        for (let r = Math.floor(from / w) + dr, c = (from % w) + dc; r >= 0 && r < h && c >= 0 && c < w; r += dr, c += dc) if (white[r * w + c]) return r * w + c;
        return from;
    };
    const rowEnds = (i: number) => { const r = Math.floor(i / w); const row = white.map((v, k) => (v && Math.floor(k / w) === r ? k : -1)).filter((k) => k >= 0); return [row[0], row[row.length - 1]]; };
    const start = white.indexOf(true);
    await cells(page).nth(start).focus();
    let at = walk(start, 0, 1);
    await page.keyboard.press('ArrowRight');
    await expect(cells(page).nth(at)).toBeFocused();
    at = walk(at, 1, 0);
    await page.keyboard.press('ArrowDown');
    await expect(cells(page).nth(at)).toBeFocused();
    await page.keyboard.press('End');
    await expect(cells(page).nth(rowEnds(at)[1])).toBeFocused();
    await page.keyboard.press('Home');
    await expect(cells(page).nth(rowEnds(at)[0])).toBeFocused();
    // Blocks are never focused by the arrow keys.
    for (const key of ['ArrowUp', 'ArrowLeft', 'ArrowUp', 'ArrowLeft']) {
        await page.keyboard.press(key);
        expect(await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '')).not.toMatch(/block/);
    }
});

test('typing a digit fills the cell and keeps focus there; Backspace erases', async ({ page }) => {
    const i = await emptyCellIndex(page);
    const cell = cells(page).nth(i);
    await cell.focus();
    await page.keyboard.press('7');
    await expect(cell).toHaveAttribute('aria-label', /, 7(,|$)/);
    await expect(cell).toBeFocused();
    await page.keyboard.press('Backspace');
    await expect(cell).toHaveAttribute('aria-label', /empty/);
});

test('N toggles pencil notes; undo and redo with Ctrl+Z and Ctrl+Y', async ({ page }) => {
    const i = await emptyCellIndex(page);
    const cell = cells(page).nth(i);
    await cell.focus();
    await page.keyboard.press('n');
    await expect(page.getByRole('button', { name: /^Notes on$/ })).toBeVisible();
    await page.keyboard.press('3');
    await page.keyboard.press('5');
    await expect(cell).toHaveAttribute('aria-label', /notes 3 5/);
    await page.keyboard.press('Control+z');
    await expect(cell).toHaveAttribute('aria-label', /notes 3(?! 5)/);
    await page.keyboard.press('Control+y');
    await expect(cell).toHaveAttribute('aria-label', /notes 3 5/);
});

test('tabs follow the ARIA pattern: arrows move, only the selected tab is a tab stop', async ({ page }) => {
    const play = page.getByRole('tab', { name: 'Play' });
    const book = page.getByRole('tab', { name: 'Make a book' });
    await play.focus();
    await expect(book).toHaveAttribute('tabindex', '-1');
    await page.keyboard.press('ArrowRight');
    await expect(book).toBeFocused();
    await expect(book).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Home');
    await expect(play).toBeFocused();
});

test('keyboard focus is always visible', async ({ page }) => {
    await page.getByRole('button', { name: 'Hint', exact: true }).focus();
    const outline = await page.getByRole('button', { name: 'Hint', exact: true }).evaluate((el) => getComputedStyle(el).outlineStyle + ' ' + getComputedStyle(el).outlineWidth);
    expect(outline).toMatch(/solid 3px/);
});

test('the number pad can be used without a mouse', async ({ page }) => {
    const i = await emptyCellIndex(page);
    await cells(page).nth(i).focus();
    await page.getByRole('group', { name: /^Number pad/ }).getByRole('button', { name: '4', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(cells(page).nth(i)).toHaveAttribute('aria-label', /, 4(,|$)/);
});
