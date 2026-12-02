import { describe, expect, it } from 'vitest';
import { explainNext, gradePuzzle, possibleDigits } from '../lib/logic';
import { EXAMPLE, generatePuzzle } from '../lib/kakuro';
import { puzzleRng } from '../lib/rng';

const { kakuro: K, solution: SOL } = EXAMPLE;
const blank = () => new Array(K.w * K.h).fill(0);

describe('human-style solver', () => {
    it('grades the small example as an easy puzzle', () => {
        const g = gradePuzzle(K);
        expect(g.solved).toBe(true);
        expect(g.level).toBeLessThanOrEqual(2);
    });

    it('explains the next move in words and points at cells', () => {
        const hint = explainNext(K, blank(), SOL);
        expect('wrong' in hint).toBe(false);
        if (!('wrong' in hint)) {
            expect(hint.text.length).toBeGreaterThan(20);
            expect(hint.place.digit).toBe(SOL[hint.place.cell]);
            expect(hint.cells).toContain(hint.place.cell);
        }
    });

    it('spots a wrong digit instead of hinting on top of it', () => {
        const board = blank();
        board[5] = 8; // r2c2 is really 9
        expect(explainNext(K, board, SOL)).toEqual({ wrong: 5 });
    });

    it('lists candidates that fit both runs of each cell', () => {
        const cand = possibleDigits(K, blank());
        // r2c2: 16 across in two cells is {7,9}; 17 down in two cells is {8,9}: only 9 fits both.
        expect(cand[5]).toBe(1 << 9);
        expect(cand[0]).toBe(0);
        K.white.forEach((v, i) => { if (v) expect(cand[i] & (1 << SOL[i])).not.toBe(0); });
    });

    it('can always find a move on generated puzzles, at every level', () => {
        for (const level of [2, 5, 8] as const) {
            const { kakuro, solution } = generatePuzzle(level, puzzleRng('HINT', level, 0));
            const hint = explainNext(kakuro, new Array(kakuro.w * kakuro.h).fill(0), solution);
            expect('wrong' in hint).toBe(false);
            if (!('wrong' in hint)) expect(hint.place.digit).toBe(solution[hint.place.cell]);
        }
    }, 30000);
});
