import { describe, expect, it } from 'vitest';
import { COMBOS, EXAMPLE, LEVELS, LEVEL_SHAPES, combos, countSolutions, digitsOf, findConflicts, generatePuzzle, shapeOf, solve, type Kakuro } from '../lib/kakuro';
import { gradePuzzle } from '../lib/logic';
import { normalizeSeed, puzzleRng, randomSeed, seeded } from '../lib/rng';

/** Every rule of a finished kakuro: digits only in white cells, every run sums to its clue with no repeats. */
function checkSolution(k: Kakuro, sol: number[]) {
    k.white.forEach((v, i) => { if (v) { expect(sol[i]).toBeGreaterThanOrEqual(1); expect(sol[i]).toBeLessThanOrEqual(9); } else expect(sol[i]).toBe(0); });
    for (const run of shapeOf(k).runs) {
        const ds = run.cells.map((c) => sol[c]);
        expect(new Set(ds).size).toBe(ds.length);
        expect(ds.reduce((a, b) => a + b, 0)).toBe(run.sum);
    }
    expect(findConflicts(k, sol).size).toBe(0);
}

describe('combinations', () => {
    it('lists every set of different digits for a length and sum', () => {
        expect(combos(2, 3).map(digitsOf)).toEqual([[1, 2]]);
        expect(combos(2, 17).map(digitsOf)).toEqual([[8, 9]]);
        expect(combos(3, 6).map(digitsOf)).toEqual([[1, 2, 3]]);
        expect(combos(3, 24).map(digitsOf)).toEqual([[7, 8, 9]]);
        expect(combos(9, 45)).toHaveLength(1);
        expect(combos(2, 10).map(digitsOf).sort((a, b) => a[0] - b[0])).toEqual([[1, 9], [2, 8], [3, 7], [4, 6]]);
        expect(combos(2, 2)).toEqual([]);
        expect(combos(2, 18)).toEqual([]);
        // All 2^9 subsets of the digits (the empty one included), each counted once.
        expect(COMBOS.reduce((n, byLen) => n + byLen.reduce((m, list) => m + list.length, 0), 0)).toBe(512);
    });
});

describe('the teaching example', () => {
    it('is a valid puzzle with exactly one solution', () => {
        checkSolution(EXAMPLE.kakuro, EXAMPLE.solution);
        expect(countSolutions(EXAMPLE.kakuro, 2)).toBe(1);
        expect(solve(EXAMPLE.kakuro)).toEqual(EXAMPLE.solution);
    });
});

describe('generator', () => {
    for (const level of LEVELS) {
        it(`level ${level}: unique solution, valid grid and the right grade`, () => {
            const { kakuro, solution, grade } = generatePuzzle(level, puzzleRng('TEST', level, 0));
            const n = LEVEL_SHAPES[level].size;
            expect([kakuro.w, kakuro.h]).toEqual([n, n]);
            checkSolution(kakuro, solution);
            expect(countSolutions(kakuro, 2)).toBe(1);
            expect(solve(kakuro)).toEqual(solution);
            // The top row and left column are blocks; the rest is symmetric under a half turn.
            for (let r = 1; r < n; r++) for (let c = 1; c < n; c++) expect(kakuro.white[(n - r) * n + (n - c)]).toBe(kakuro.white[r * n + c]);
            for (let j = 0; j < n; j++) { expect(kakuro.white[j]).toBe(0); expect(kakuro.white[j * n]).toBe(0); }
            expect(grade).toBe(level); // measured: 15 of 15 at every level graded exactly as asked
            expect(gradePuzzle(kakuro).level).toBe(grade);
        }, 30000);
    }

    it('harder levels need harder techniques', () => {
        const grade = (level: 1 | 4 | 9) => gradePuzzle(generatePuzzle(level, puzzleRng('ORDER', level, 1)).kakuro);
        expect(['last-cell', 'naked-single', 'single-combination']).toContain(grade(1).hardest);
        expect(['hidden-single', 'combination-check']).toContain(grade(4).hardest);
        expect(grade(9).counts.trial).toBeGreaterThan(0);
    }, 30000);

    it('flags repeats and wrong sums as conflicts', () => {
        const { kakuro: k, solution } = EXAMPLE;
        const board = [...solution];
        board[5] = 7; // r2c2 becomes 7 next to the 7 in r2c3
        const bad = findConflicts(k, board);
        expect(bad.has(5)).toBe(true);
        expect(bad.has(6)).toBe(true);
        const partial = new Array(16).fill(0);
        partial[9] = 9; partial[10] = 9; // a repeat in an unfinished run
        expect(findConflicts(k, partial).size).toBe(2);
        expect(findConflicts(k, new Array(16).fill(0)).size).toBe(0);
    });
});

describe('seeding', () => {
    it('same seed gives the same puzzle, a different seed a different one', () => {
        const a = generatePuzzle(6, puzzleRng('ABCD-1234', 6, 3));
        const b = generatePuzzle(6, puzzleRng('abcd 1234', 6, 3)); // normalised to the same seed
        const c = generatePuzzle(6, puzzleRng('ABCD-1235', 6, 3));
        expect(b).toEqual(a);
        expect(c.kakuro).not.toEqual(a.kakuro);
    }, 30000);

    it('each puzzle has its own stream, so counts can change without reshuffling others', () => {
        expect(generatePuzzle(3, puzzleRng('S', 3, 0))).toEqual(generatePuzzle(3, puzzleRng('S', 3, 0)));
        expect(generatePuzzle(3, puzzleRng('S', 3, 0)).kakuro).not.toEqual(generatePuzzle(3, puzzleRng('S', 3, 1)).kakuro);
    });

    it('normalises and generates readable seeds', () => {
        expect(normalizeSeed('  abcd _ 12 ')).toBe('ABCD-12');
        expect(randomSeed()).toMatch(/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
        const v = seeded('x')();
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(1);
    });
});
