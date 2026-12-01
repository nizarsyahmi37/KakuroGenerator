/** Source of randomness in [0, 1). Pass a seeded generator to make output repeatable. */
export type Rand = () => number;

import { LEVEL_BOUNDS, gradePuzzle } from './logic';

/** Digits on the board, one per cell, row-major. 0 means empty (blocks are always 0). */
export type Board = number[];
export type Level = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export const LEVELS: Level[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/**
 * The shape of a kakuro: which cells are to be filled in and which are blocks, and the clue sums the blocks carry.
 * `across[i]` is the sum of the run that starts just right of block i, `down[i]` the sum of the run that starts just below it (0 = no run).
 */
export interface Kakuro {
    w: number;
    h: number;
    /** 1 for a cell to fill in, 0 for a block. */
    white: number[];
    across: number[];
    down: number[];
}

/** One run: an unbroken line of white cells that must add up to its clue, with no digit repeated. */
export interface Run {
    id: number;
    dir: 'across' | 'down';
    /** The block that carries the clue. */
    head: number;
    cells: number[];
    sum: number;
}

export interface Shape {
    runs: Run[];
    /** For each cell, the id of its across run and down run (-1 for blocks). */
    acrossOf: number[];
    downOf: number[];
    whites: number[];
}

/**
 * What a player needs to solve each level. Levels are graded by the hardest technique a human solver must use,
 * not by the size of the grid (although harder levels also get larger grids).
 */
export const LEVEL_TECHNIQUES: Record<Level, string> = {
    1: 'Single combinations and last cells',
    2: 'Combination limits',
    3: 'Hidden singles in runs',
    4: 'Combination checks',
    5: 'Many combination checks',
    6: 'Run analysis, naked pairs and triples',
    7: 'Lots of run analysis',
    8: 'A little trial and error',
    9: 'More trial and error',
    10: 'Heavy trial and error',
};

export const LEVEL_NAMES: Record<Level, string> = {
    1: 'Beginner', 2: 'Very easy', 3: 'Easy', 4: 'Casual', 5: 'Medium',
    6: 'Tricky', 7: 'Hard', 8: 'Very hard', 9: 'Expert', 10: 'Master',
};

/** Grid size (including the clue row and column), the longest run allowed and how many blocks to scatter. */
interface LevelShape {
    size: number;
    maxRun: number;
    density: number;
    /** 0 to 1: how often a run leans to its lowest or highest digits while filling, which gives sums with one combination. */
    easy: number;
    /** The reasoning the generator aims for (see propagate). */
    strength: number;
    /** Unsettled cells allowed before checking for a unique solution: above 0, puzzles may need more than `strength`. */
    deep: number;
}
export const LEVEL_SHAPES: Record<Level, LevelShape> = {
    1: { size: 6, maxRun: 4, density: 0.25, easy: 0.9, strength: 0, deep: 0 },
    2: { size: 7, maxRun: 4, density: 0.25, easy: 0.6, strength: 1, deep: 0 },
    3: { size: 8, maxRun: 5, density: 0.28, easy: 0.4, strength: 2, deep: 0 },
    4: { size: 8, maxRun: 5, density: 0.28, easy: 0.3, strength: 3, deep: 0 },
    5: { size: 9, maxRun: 5, density: 0.28, easy: 0.3, strength: 3, deep: 2 },
    6: { size: 9, maxRun: 6, density: 0.28, easy: 0.2, strength: 3, deep: 4 },
    7: { size: 10, maxRun: 6, density: 0.28, easy: 0.2, strength: 3, deep: 8 },
    8: { size: 10, maxRun: 6, density: 0.28, easy: 0.1, strength: 3, deep: 10 },
    9: { size: 11, maxRun: 6, density: 0.28, easy: 0, strength: 3, deep: 14 },
    10: { size: 11, maxRun: 6, density: 0.28, easy: 0, strength: 3, deep: 18 },
};

/**
 * How many puzzles are made before settling for the closest one. The budget is a count, not a time, so the same seed
 * always gives the same puzzle.
 */
const ATTEMPTS: Record<Level, number> = { 1: 30, 2: 40, 3: 40, 4: 50, 5: 60, 6: 80, 7: 80, 8: 60, 9: 60, 10: 60 };

// ---------------- digits and combinations ----------------

export const bit = (d: number) => 1 << d;
export const ALL = 0x3fe;
export const pop = (m: number) => { let n = 0; for (; m; m &= m - 1) n++; return n; };
export const digitsOf = (m: number) => { const out: number[] = []; for (let d = 1; d <= 9; d++) if (m & bit(d)) out.push(d); return out; };
const sumOf = (m: number) => { let s = 0; for (let d = 1; d <= 9; d++) if (m & bit(d)) s += d; return s; };

/** COMBOS[n][s]: every set of n different digits from 1 to 9 that adds up to s, as a bitmask (bit d = digit d). */
export const COMBOS: number[][][] = Array.from({ length: 10 }, () => Array.from({ length: 46 }, () => [] as number[]));
for (let m = 0; m < 512; m++) { const mask = m << 1; COMBOS[pop(mask)][sumOf(mask)].push(mask); }
export const combos = (n: number, s: number): number[] => (n >= 0 && n <= 9 && s >= 0 && s <= 45 ? COMBOS[n][s] : []);

// ---------------- shape ----------------

const shapes = new WeakMap<Kakuro, Shape>();

/** The runs of a kakuro, worked out once and remembered. */
export function shapeOf(k: Kakuro): Shape {
    const hit = shapes.get(k);
    if (hit) return hit;
    const s = buildShape(k.w, k.h, k.white, k.across, k.down);
    shapes.set(k, s);
    return s;
}

export function buildShape(w: number, h: number, white: number[], across?: number[], down?: number[]): Shape {
    const runs: Run[] = [];
    const acrossOf = new Array(w * h).fill(-1), downOf = new Array(w * h).fill(-1);
    for (let r = 0; r < h; r++) {
        for (let c = 0; c < w; c++) {
            const i = r * w + c;
            if (white[i]) continue;
            if (c + 1 < w && white[i + 1]) {
                const cells: number[] = [];
                for (let x = c + 1; x < w && white[r * w + x]; x++) cells.push(r * w + x);
                const id = runs.length;
                runs.push({ id, dir: 'across', head: i, cells, sum: across?.[i] ?? 0 });
                cells.forEach((x) => { acrossOf[x] = id; });
            }
            if (r + 1 < h && white[i + w]) {
                const cells: number[] = [];
                for (let y = r + 1; y < h && white[y * w + c]; y++) cells.push(y * w + c);
                const id = runs.length;
                runs.push({ id, dir: 'down', head: i, cells, sum: down?.[i] ?? 0 });
                cells.forEach((x) => { downOf[x] = id; });
            }
        }
    }
    const whites = white.flatMap((v, i) => (v ? [i] : []));
    return { runs, acrossOf, downOf, whites };
}

export const isWhite = (k: Kakuro, i: number) => k.white[i] === 1;
export const cellName = (k: Pick<Kakuro, 'w'>, i: number) => `r${Math.floor(i / k.w) + 1}c${(i % k.w) + 1}`;

/** The cells a cell shares a run with (they may not repeat its digit). */
export function peersOf(k: Kakuro, i: number): number[] {
    const s = shapeOf(k), out: number[] = [];
    for (const id of [s.acrossOf[i], s.downOf[i]]) if (id >= 0) for (const c of s.runs[id].cells) if (c !== i) out.push(c);
    return out;
}

// ---------------- layout ----------------

function shuffle<T>(arr: T[], rand: Rand): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

/**
 * A symmetric pattern of blocks: the top row and left column are blocks (they carry the first clues), every run is 2 to
 * `maxRun` cells long, and all white cells are connected. Returns null when the random pattern does not work out.
 */
export function makeLayout(n: number, p: LevelShape, rand: Rand): number[] | null {
    const w = n, h = n;
    const white = new Array(w * h).fill(0);
    for (let r = 1; r < h; r++) for (let c = 1; c < w; c++) white[r * w + c] = 1;
    // 180° symmetry around the centre of the white area.
    const mirror = (i: number) => { const r = Math.floor(i / w), c = i % w; return (h - r) * w + (w - c); };
    const block = (i: number) => { white[i] = 0; white[mirror(i)] = 0; };
    for (let r = 1; r < h; r++) for (let c = 1; c < w; c++) {
        const i = r * w + c;
        if (i <= mirror(i) && rand() < p.density) block(i);
    }
    for (let guard = 0; guard < 200; guard++) {
        let changed = false;
        const s = buildShape(w, h, white);
        for (const run of s.runs) {
            if (run.cells.length === 1) { block(run.cells[0]); changed = true; break; }
            if (run.cells.length > p.maxRun) {
                // Split a long run where both parts stay at least two cells long.
                const options = run.cells.slice(2, -2);
                if (!options.length) { block(run.cells[0]); changed = true; break; }
                block(options[Math.floor(rand() * options.length)]);
                changed = true;
                break;
            }
        }
        if (!changed) break;
    }
    const s = buildShape(w, h, white);
    if (s.runs.some((r) => r.cells.length < 2 || r.cells.length > p.maxRun)) return null;
    if (s.whites.length < (w - 1) * (h - 1) * 0.55) return null;
    // Every white cell must belong to two runs, and all of them must be connected.
    if (s.whites.some((i) => s.acrossOf[i] < 0 || s.downOf[i] < 0)) return null;
    const seen = new Set([s.whites[0]]), queue = [s.whites[0]];
    while (queue.length) {
        const i = queue.pop()!;
        for (const j of [i - 1, i + 1, i - w, i + w]) {
            if (j < 0 || j >= w * h || !white[j] || seen.has(j)) continue;
            if ((j === i - 1 || j === i + 1) && Math.floor(j / w) !== Math.floor(i / w)) continue;
            seen.add(j); queue.push(j);
        }
    }
    return seen.size === s.whites.length ? white : null;
}

/** Fills the white cells with digits so that no run repeats one. `easy` (0 to 1) favours runs with only one combination. */
export function fillDigits(w: number, h: number, white: number[], s: Shape, easy: number, rand: Rand): Board | null {
    const board = new Array(w * h).fill(0);
    const used = new Array(s.runs.length).fill(0);
    // Easy puzzles: decide for some runs that they will hold the lowest or highest digits, which gives sums with one combination.
    const lean = s.runs.map(() => (rand() < easy ? (rand() < 0.5 ? -1 : 1) : 0));
    const order = s.whites;
    let budget = 20000;
    const go = (k: number): boolean => {
        if (k === order.length) return true;
        if (--budget < 0) return false;
        const i = order[k], a = s.acrossOf[i], d = s.downOf[i];
        const free = ALL & ~used[a] & ~used[d];
        let ds = shuffle(digitsOf(free), rand);
        const bias = lean[a] + lean[d];
        if (bias) ds = ds.sort((x, y) => (bias < 0 ? x - y : y - x) + (rand() - 0.5) * 3);
        for (const v of ds) {
            board[i] = v; used[a] |= bit(v); used[d] |= bit(v);
            if (go(k + 1)) return true;
            used[a] &= ~bit(v); used[d] &= ~bit(v); board[i] = 0;
        }
        return false;
    };
    return go(0) ? board : null;
}

export function clues(w: number, h: number, s: Shape, board: Board) {
    const across = new Array(w * h).fill(0), down = new Array(w * h).fill(0);
    for (const run of s.runs) (run.dir === 'across' ? across : down)[run.head] = run.cells.reduce((n, c) => n + board[c], 0);
    return { across, down };
}

// ---------------- solver ----------------

interface SState { board: number[]; cand: number[] }

/**
 * Narrows every cell to the digits that fit some combination of its runs, and places forced digits. Returns false on a
 * contradiction. `strength` limits the reasoning to what an easier level may use:
 * 0 = only runs with a single combination (and last cells), 1 = also combination limits, 2 = also hidden singles,
 * 3 = combinations checked against the candidates of the cells, 4 = also digits every fitting combination needs
 * (what the solver uses; it finds deductions a person needs pairs, run analysis or trials for).
 */
function propagate(s: Shape, st: SState, sums: number[] = s.runs.map((r) => r.sum), strength = 4): boolean {
    for (let guard = 0; guard < 500; guard++) {
        let changed = false;
        for (const run of s.runs) {
            let placed = 0, placedSum = 0, union = 0;
            const empties: number[] = [];
            for (const c of run.cells) {
                const v = st.board[c];
                if (v) { if (placed & bit(v)) return false; placed |= bit(v); placedSum += v; }
                else { empties.push(c); union |= st.cand[c]; }
            }
            const rem = sums[run.id] - placedSum;
            if (!empties.length) { if (rem !== 0) return false; continue; }
            let allowed = 0, required = ALL, count = 0;
            for (const m of combos(empties.length, rem)) {
                if (m & placed) continue;
                if (strength < 4) required &= m; // hidden singles look at the sum alone, as a person would
                if (strength >= 3 && (m & ~union || empties.some((c) => !(st.cand[c] & m)))) continue;
                if (strength >= 4) required &= m;
                allowed |= m; count++;
            }
            if (!allowed) return false;
            if (strength === 0 && count > 1) continue;
            for (const c of empties) {
                const nc = st.cand[c] & allowed & ~placed;
                if (nc !== st.cand[c]) { if (!nc) return false; st.cand[c] = nc; changed = true; }
            }
            if (strength >= 2) {
                for (const d of digitsOf(required)) {
                    const where = empties.filter((c) => st.cand[c] & bit(d));
                    if (!where.length) return false;
                    if (where.length === 1 && st.cand[where[0]] !== bit(d)) { st.cand[where[0]] = bit(d); changed = true; }
                }
            }
        }
        for (const i of s.whites) {
            if (st.board[i] || pop(st.cand[i]) !== 1) continue;
            const v = digitsOf(st.cand[i])[0];
            st.board[i] = v; st.cand[i] = 0; changed = true;
            for (const id of [s.acrossOf[i], s.downOf[i]]) for (const c of s.runs[id].cells) if (!st.board[c]) st.cand[c] &= ~bit(v);
        }
        if (!changed) return true;
    }
    return true;
}

/** Backtracking with propagation. Calls onSolution for each solution; stops once it returns true. */
function search(k: Kakuro, board: Board, onSolution: (b: Board) => boolean, budget = { nodes: 200000 }): boolean {
    const s = shapeOf(k);
    const st: SState = { board: [...board], cand: board.map((v, i) => (k.white[i] && !v ? ALL : 0)) };
    for (const i of s.whites) if (st.board[i]) for (const p of peersOf(k, i)) st.cand[p] &= ~bit(st.board[i]);
    const rec = (st: SState): boolean => {
        if (--budget.nodes < 0) return true;
        if (!propagate(s, st)) return false;
        let best = -1, bestN = 10;
        for (const i of s.whites) if (!st.board[i]) { const n = pop(st.cand[i]); if (n < bestN) { best = i; bestN = n; } }
        if (best < 0) return onSolution(st.board);
        for (const v of digitsOf(st.cand[best])) {
            const next: SState = { board: [...st.board], cand: [...st.cand] };
            next.board[best] = v; next.cand[best] = 0;
            for (const p of peersOf(k, best)) next.cand[p] &= ~bit(v);
            if (rec(next)) return true;
        }
        return false;
    };
    return rec(st);
}

/** Returns a solved copy of the board, or null if unsolvable. */
export function solve(k: Kakuro, board: Board = new Array(k.w * k.h).fill(0)): Board | null {
    let result: Board | null = null;
    search(k, board, (b) => { result = [...b]; return true; });
    return result;
}

/** Counts solutions, stopping early at `limit`. A search that runs out of budget counts as "more than one". */
export function countSolutions(k: Kakuro, limit = 2, board: Board = new Array(k.w * k.h).fill(0)): number {
    let n = 0;
    const budget = { nodes: 200000 };
    search(k, board, () => ++n >= limit, budget);
    return budget.nodes < 0 ? limit : n;
}

export function otherSolution(k: Kakuro, sol: Board): Board | null {
    let other: Board | null = null;
    const budget = { nodes: 60000 };
    search(k, new Array(k.w * k.h).fill(0), (b) => {
        if (b.some((v, i) => v !== sol[i])) { other = [...b]; return true; }
        return false;
    }, budget);
    if (budget.nodes < 0) return sol.map((v) => (v ? (v % 9) + 1 : 0)); // too hard to tell: treat as not unique
    return other;
}

export interface Puzzle {
    kakuro: Kakuro;
    solution: Board;
    /** The level this puzzle actually grades as (equals the requested level unless the attempt budget ran out). */
    grade: number;
}

/** The cells that pure constraint propagation (run combinations plus singles) cannot settle, or null on a contradiction. */
function unresolved(s: Shape, size: number, sums: number[], strength: number): { open: number[]; weight: number } | null {
    const st: SState = { board: new Array(size).fill(0), cand: new Array(size).fill(0) };
    for (const i of s.whites) st.cand[i] = ALL;
    if (!propagate(s, st, sums, strength)) return null;
    const open = s.whites.filter((i) => !st.board[i]);
    return { open, weight: open.reduce((n, i) => n + pop(st.cand[i]), 0) };
}

/**
 * One kakuro with a unique solution, or null. Digits are filled at random, then improved by hill climbing: a digit in a
 * cell that the clues do not yet pin down is changed (which changes two clues) whenever that leaves fewer such cells.
 * Easy levels climb until every cell follows from the runs alone; hard levels stop as soon as the puzzle has one
 * solution, while some cells still need deeper reasoning.
 */
export function makeUnique(p: LevelShape, rand: Rand): { kakuro: Kakuro; solution: Board } | null {
    const n = p.size, size = n * n;
    let white: number[] | null = null;
    for (let t = 0; t < 60 && !white; t++) white = makeLayout(n, p, rand);
    if (!white) return null;
    const s = buildShape(n, n, white);
    const sol = fillDigits(n, n, white, s, p.easy, rand);
    if (!sol) return null;
    const sums = s.runs.map((r) => r.cells.reduce((t, c) => t + sol[c], 0));
    const finish = () => {
        const { across, down } = clues(n, n, s, sol);
        return { kakuro: { w: n, h: n, white: white as number[], across, down }, solution: [...sol] };
    };
    const set = (i: number, v: number) => {
        const delta = v - sol[i];
        sums[s.acrossOf[i]] += delta; sums[s.downOf[i]] += delta; sol[i] = v;
    };
    let cur = unresolved(s, size, sums, p.strength);
    let lastChecked = -1;
    for (let step = 0; step < 150 && cur; step++) {
        const open = cur.open;
        if (!open.length) return finish();
        if (open.length <= p.deep && cur.weight !== lastChecked) {
            lastChecked = cur.weight;
            const made = finish();
            if (countSolutions(made.kakuro, 2) === 1) return made;
        }
        let best: Array<[number, number]> = [], bestW = Infinity;
        for (const i of shuffle(open, rand).slice(0, 5)) {
            const used = [s.acrossOf[i], s.downOf[i]].reduce((m, id) => m | s.runs[id].cells.reduce((u, c) => (c === i ? u : u | bit(sol[c])), 0), 0);
            const was = sol[i];
            for (const v of digitsOf(ALL & ~used & ~bit(was))) {
                set(i, v);
                const left = unresolved(s, size, sums, p.strength);
                set(i, was);
                if (!left) continue;
                if (left.weight < bestW) { bestW = left.weight; best = [[i, v]]; }
                else if (left.weight === bestW) best.push([i, v]);
            }
        }
        if (!best.length) return null;
        const [i, v] = best[Math.floor(rand() * best.length)];
        set(i, v);
        cur = unresolved(s, size, sums, p.strength);
    }
    return null;
}

/**
 * Generates a kakuro with a unique solution whose logical difficulty matches `level`. Candidates are graded by a
 * human-style solver; the first one that grades exactly at the level is kept, otherwise the closest one that is not harder.
 * With a seeded `rand` the same seed always yields the same puzzle.
 */
export function generatePuzzle(level: Level = 5, rand: Rand = Math.random): Puzzle {
    const p = LEVEL_SHAPES[level];
    let best: Puzzle | null = null;
    const better = (g: number) => !best || (g <= level && (best.grade > level || g > best.grade)) || (g > level && best.grade > level && g < best.grade);
    for (let attempt = 0; (attempt < ATTEMPTS[level] || !best) && attempt < 500; attempt++) {
        const made = makeUnique(p, rand);
        if (!made) continue;
        let g = gradePuzzle(made.kakuro, LEVEL_BOUNDS[level]).level;
        if (g < level && level >= 5) {
            const hard = harden(made, level, rand);
            g = hard.grade;
            Object.assign(made, hard.puzzle);
        }
        if (better(g)) best = { ...made, grade: g };
        if (g === level) break;
    }
    const final = best as Puzzle;
    return { ...final, grade: gradePuzzle(final.kakuro).level };
}

/**
 * Makes a puzzle harder without losing its single solution: a random cell gets a new digit (so its two clues change),
 * and the change is kept when the solution stays unique and a person would need at least as much reasoning as before.
 * Stops once the puzzle grades at `level`.
 */
function harden(made: { kakuro: Kakuro; solution: Board }, level: Level, rand: Rand): { puzzle: { kakuro: Kakuro; solution: Board }; grade: number } {
    const { w, h, white } = made.kakuro;
    const s = buildShape(w, h, white);
    const sol = [...made.solution];
    let cur = made, now = gradePuzzle(made.kakuro);
    for (let step = 0; step < HARDEN_STEPS[level] && now.level < level; step++) {
        const i = s.whites[Math.floor(rand() * s.whites.length)];
        const used = [s.acrossOf[i], s.downOf[i]].reduce((m, id) => m | s.runs[id].cells.reduce((u, c) => (c === i ? u : u | bit(sol[c])), 0), 0);
        const options = digitsOf(ALL & ~used & ~bit(sol[i]));
        if (!options.length) continue;
        const was = sol[i];
        sol[i] = options[Math.floor(rand() * options.length)];
        const { across, down } = clues(w, h, s, sol);
        const kakuro: Kakuro = { w, h, white, across, down };
        if (countSolutions(kakuro, 2) === 1) {
            const g = gradePuzzle(kakuro);
            if (g.level <= level && g.score >= now.score) { cur = { kakuro, solution: [...sol] }; now = g; continue; }
        }
        sol[i] = was;
    }
    return { puzzle: cur, grade: now.level };
}

/** How many changes the hardening step may try per puzzle. */
const HARDEN_STEPS: Record<Level, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 20, 6: 30, 7: 40, 8: 60, 9: 80, 10: 100 };

/**
 * Cells whose digit breaks a rule: a digit repeated within a run, or a run that is full (or already too large) and does
 * not add up to its clue.
 */
export function findConflicts(k: Kakuro | null, board: Board): Set<number> {
    const bad = new Set<number>();
    if (!k) return bad;
    for (const run of shapeOf(k).runs) {
        let total = 0, filled = 0;
        for (const c of run.cells) {
            if (!board[c]) continue;
            total += board[c]; filled++;
            for (const d of run.cells) if (d !== c && board[d] === board[c]) bad.add(c);
        }
        if ((filled === run.cells.length && total !== run.sum) || total > run.sum) run.cells.forEach((c) => { if (board[c]) bad.add(c); });
    }
    return bad;
}

/** Number of cells the player fills in. */
export const whiteCount = (k: Kakuro) => shapeOf(k).whites.length;

// ---------------- describing a grid in words (for screen readers and PDF alt text) ----------------

/** Every clue in words: the across runs, then the down runs, each with its sum, length and first cell. */
export function describeClues(k: Kakuro): string {
    const s = shapeOf(k);
    const list = (dir: Run['dir']) => s.runs.filter((r) => r.dir === dir).map((r) => `${r.sum} in ${r.cells.length} from ${cellName(k, r.cells[0])}`).join('; ');
    return `A ${k.w} by ${k.h} grid with ${s.whites.length} cells to fill. Across clues: ${list('across')}. Down clues: ${list('down')}.`;
}

/** The digits row by row, with blocks named as such. Rows made only of blocks are left out. */
export function describeRows(k: Kakuro, board: Board): string {
    const rows: string[] = [];
    for (let r = 0; r < k.h; r++) {
        const cells = Array.from({ length: k.w }, (_, c) => r * k.w + c);
        if (!cells.some((i) => k.white[i])) continue;
        rows.push(`Row ${r + 1}: ${cells.map((i) => (k.white[i] ? board[i] || 'blank' : 'block')).join(', ')}`);
    }
    return rows.join('. ');
}

/**
 * A tiny kakuro used to teach the rules (in the guides and the book's how-to-play page). The 16 across and 17 down
 * meet in r2c2: 16 is only 7 + 9 and 17 only 8 + 9, so that cell is 9, and the rest follows.
 */
export const EXAMPLE: { kakuro: Kakuro; solution: Board } = {
    kakuro: {
        w: 4, h: 4,
        white: [0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 0, 1, 1],
        across: [0, 0, 0, 0, 16, 0, 0, 0, 14, 0, 0, 0, 0, 4, 0, 0],
        down: [0, 17, 10, 0, 0, 0, 0, 7, 0, 0, 0, 0, 0, 0, 0, 0],
    },
    solution: [0, 0, 0, 0, 0, 9, 7, 0, 0, 8, 2, 4, 0, 0, 1, 3],
};
