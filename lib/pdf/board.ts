import type { Theme } from '../themes';
import { describeClues, describeRows, type Board, type Kakuro } from '../kakuro';
import { Kit, type FontSet } from './kit';
import { drawKakuro, spotOf } from './grid';

export interface BoardInput {
    kakuro: Kakuro;
    solution: Board;
    level: number;
    levelName: string;
}

export type BoardKind = 'blank' | 'solved' | 'both';

/** Tagged, themed PDF of one puzzle (one page per board). */
export async function buildBoardPdf(input: BoardInput, kind: BoardKind, t: Theme, fonts: FontSet): Promise<Uint8Array> {
    const W = 210, H = 297, M = 22;
    const spot = spotOf(t);
    const title = `Kakuro, level ${input.level}, ${input.levelName}`;
    const k = new Kit({ title, subject: 'Kakuro puzzle' }, fonts);
    const pages: Array<'blank' | 'solved'> = kind === 'both' ? ['blank', 'solved'] : [kind];

    pages.forEach((p, n) => {
        k.newPage(W, H);
        k.artifact(() => k.rect(0, 0, W, H, { fill: t.page }), 'Page');
        const size = W - 2 * M, y = 78;
        k.tag('P', () => k.text('KAKURO', M, 34, { font: 'sansBold', size: 9, color: spot, track: 1.6 }));
        k.tag(n === 0 ? 'H1' : 'H2', () => {
            k.text(`Level ${input.level}`, M, 52, { font: 'serifBold', size: 34, color: t.ink });
        }, { actual: `${title}${p === 'solved' ? ', solution' : ''}` });
        k.tag('P', () => k.text(`${input.levelName}${p === 'solved' ? '  ·  Solution' : ''}`, M, 63, { font: 'serifItalic', size: 14, color: t.muted }));
        const alt = p === 'solved'
            ? `Solution to the kakuro puzzle, level ${input.level}. ${describeRows(input.kakuro, input.solution)}.`
            : `Kakuro puzzle, level ${input.level}. ${describeClues(input.kakuro)}`;
        drawKakuro(k, t, M, y, size, input.kakuro, p === 'solved' ? input.solution : null, alt);
    });
    return k.finish();
}
