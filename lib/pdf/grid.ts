import { ensure, mix, type RGB } from '../palette';
import type { Theme } from '../themes';
import type { Board, Kakuro } from '../kakuro';
import type { Kit } from './kit';

/** The spot colour of a theme: the colour used for solved digits and small headings. */
export const spotOf = (t: Theme): RGB => (t.motif === 'classic' ? t.accent : t.primary);

const PT = 2.83465; // points per mm

/**
 * Draws one kakuro inside a square of `size` mm at (x, y), centred when the grid is not square. Blocks, lines and the
 * diagonals are artifacts; the clue sums and digits are the content of a Figure with a full text alternative.
 * Blocks are solid ink with the clues in paper colour, which keeps them readable in every theme and in ink-saver mode.
 */
export function drawKakuro(k: Kit, t: Theme, x: number, y: number, size: number, kakuro: Kakuro, solution: Board | null, alt: string, lineScale = 1) {
    const { w, h } = kakuro;
    const cell = size / Math.max(w, h);
    const gw = cell * w, gh = cell * h;
    const x0 = x + (size - gw) / 2, y0 = y + (size - gh) / 2;
    const thin = ensure(mix(t.page, t.ink, 0.38), t.page, 3.1);
    const spot = spotOf(t);
    k.artifact(() => {
        for (let i = 0; i < w * h; i++) {
            if (kakuro.white[i]) continue;
            const cx = x0 + (i % w) * cell, cy = y0 + Math.floor(i / w) * cell;
            k.rect(cx, cy, cell, cell, { fill: t.ink });
            if (kakuro.across[i] || kakuro.down[i]) k.line(cx, cy, cx + cell, cy + cell, t.page, Math.max(0.12, cell / 60));
        }
        for (let i = 1; i < w; i++) k.line(x0 + i * cell, y0, x0 + i * cell, y0 + gh, thin, 0.12 * lineScale);
        for (let i = 1; i < h; i++) k.line(x0, y0 + i * cell, x0 + gw, y0 + i * cell, thin, 0.12 * lineScale);
        k.rect(x0, y0, gw, gh, { stroke: t.ink, lw: Math.max(0.7, size / 100) * lineScale });
    });
    k.tag('Figure', () => {
        const clue = cell * PT * 0.3, digit = cell * PT * 0.6;
        for (let i = 0; i < w * h; i++) {
            const cx = x0 + (i % w) * cell, cy = y0 + Math.floor(i / w) * cell;
            if (!kakuro.white[i]) {
                if (kakuro.across[i]) k.text(String(kakuro.across[i]), cx + cell * 0.9, cy + cell * 0.3, { font: 'sansBold', size: clue, color: t.page, align: 'right', baseline: 'middle' });
                if (kakuro.down[i]) k.text(String(kakuro.down[i]), cx + cell * 0.1, cy + cell * 0.72, { font: 'sansBold', size: clue, color: t.page, align: 'left', baseline: 'middle' });
            } else if (solution?.[i]) {
                k.text(String(solution[i]), cx + cell / 2, cy + cell / 2, { font: 'sans', size: digit, color: spot, align: 'center', baseline: 'middle' });
            }
        }
    }, { alt });
}
