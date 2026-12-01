import { ALL, bit, cellName as nameOf, combos, digitsOf, pop, shapeOf, type Board, type Kakuro, type Run, type Shape } from './kakuro';

/** Solving techniques a person would use, from easiest to hardest. */
export type Technique =
    | 'last-cell' | 'single-combination' | 'naked-single' | 'combination-limits' | 'hidden-single'
    | 'combination-check' | 'naked-pair' | 'naked-triple' | 'run-analysis';

export const TECHNIQUE_NAMES: Record<Technique, string> = {
    'last-cell': 'Last cell', 'single-combination': 'Single combination', 'naked-single': 'Naked single',
    'combination-limits': 'Combination limits', 'hidden-single': 'Hidden single', 'combination-check': 'Combination check',
    'naked-pair': 'Naked pair', 'naked-triple': 'Naked triple', 'run-analysis': 'Run analysis',
};

/** How hard each technique is; a puzzle's level comes from the hardest one it needs. */
const TIER: Record<Technique, number> = {
    'last-cell': 1, 'single-combination': 1, 'naked-single': 1, 'combination-limits': 2, 'hidden-single': 3,
    'combination-check': 4, 'naked-pair': 5, 'naked-triple': 6, 'run-analysis': 7,
};

/** How much each technique adds to a puzzle's difficulty score. */
const WEIGHT: Record<Technique, number> = {
    'last-cell': 1, 'single-combination': 1, 'naked-single': 1.2, 'combination-limits': 2, 'hidden-single': 2.6,
    'combination-check': 3.3, 'naked-pair': 4.4, 'naked-triple': 4.8, 'run-analysis': 5,
};

const ORDER: Technique[] = ['last-cell', 'naked-single', 'single-combination', 'combination-limits', 'hidden-single', 'combination-check', 'naked-pair', 'naked-triple', 'run-analysis'];

export interface Step {
    tech: Technique;
    place?: { cell: number; digit: number };
    elim: Array<{ cell: number; digits: number[] }>;
    /** Cells that make the technique work (for highlighting). */
    cells: number[];
    text: string;
}

const join = (ds: Array<number | string>) => ds.length > 2 ? `${ds.slice(0, -1).join(', ')} and ${ds[ds.length - 1]}` : ds.join(' and ');
const comboText = (m: number) => digitsOf(m).join(' + ');
const orList = (ds: number[]) => ds.length > 2 ? `${ds.slice(0, -1).join(', ')} or ${ds[ds.length - 1]}` : ds.join(' or ');

interface State { k: Kakuro; s: Shape; board: Board; cand: number[] }

const runName = (st: State, run: Run) => `the ${run.dir} run ${run.sum} in ${run.cells.length} (${nameOf(st.k, run.cells[0])}–${nameOf(st.k, run.cells[run.cells.length - 1])})`;

function init(k: Kakuro, board: Board): State {
    const s = shapeOf(k);
    const b = [...board];
    const cand = new Array(k.w * k.h).fill(0);
    for (const i of s.whites) {
        if (b[i]) continue;
        let m = ALL;
        for (const id of [s.acrossOf[i], s.downOf[i]]) for (const c of s.runs[id].cells) if (b[c]) m &= ~bit(b[c]);
        cand[i] = m;
    }
    return { k, s, board: b, cand };
}

function place(st: State, cell: number, d: number) {
    st.board[cell] = d;
    st.cand[cell] = 0;
    for (const id of [st.s.acrossOf[cell], st.s.downOf[cell]]) for (const c of st.s.runs[id].cells) st.cand[c] &= ~bit(d);
}

function applyStep(st: State, s: Step) {
    if (s.place) place(st, s.place.cell, s.place.digit);
    for (const e of s.elim) for (const d of e.digits) st.cand[e.cell] &= ~bit(d);
}

/** What is left of a run: its digits so far, the sum still needed and its empty cells. */
function rest(st: State, run: Run) {
    let placed = 0, placedSum = 0, union = 0;
    const empties: number[] = [];
    for (const c of run.cells) {
        if (st.board[c]) { placed |= bit(st.board[c]); placedSum += st.board[c]; }
        else { empties.push(c); union |= st.cand[c]; }
    }
    const rem = run.sum - placedSum;
    /** Combinations that fit the sum and do not reuse a placed digit. */
    const limits = combos(empties.length, rem).filter((m) => !(m & placed));
    return { placed, rem, empties, union, limits };
}

/** Combinations that can actually be placed: every empty cell can take one of their digits, and every digit has a cell. */
const fitting = (st: State, empties: number[], union: number, limits: number[]) =>
    limits.filter((m) => !(m & ~union) && empties.every((c) => st.cand[c] & m));

/** Collects the eliminations a technique would make; null when it would change nothing. */
function eliminations(st: State, cells: number[], keep: number) {
    const out: Array<{ cell: number; digits: number[] }> = [];
    for (const c of cells) {
        const ds = digitsOf(st.cand[c] & ~keep);
        if (ds.length) out.push({ cell: c, digits: ds });
    }
    return out.length ? out : null;
}

// ---------------- the techniques ----------------

function lastCell(st: State): Step | null {
    for (const run of st.s.runs) {
        const { empties, rem, placed } = rest(st, run);
        if (empties.length !== 1 || rem < 1 || rem > 9 || placed & bit(rem)) continue;
        const cell = empties[0];
        const others = run.cells.filter((c) => c !== cell).map((c) => st.board[c]);
        return { tech: 'last-cell', place: { cell, digit: rem }, elim: [], cells: run.cells,
            text: `Last cell: ${runName(st, run)} already holds ${join(others)}, which add up to ${run.sum - rem}. So ${nameOf(st.k, cell)} must be ${run.sum} − ${run.sum - rem} = ${rem}.` };
    }
    return null;
}

function nakedSingle(st: State): Step | null {
    for (const i of st.s.whites) {
        if (!st.board[i] && pop(st.cand[i]) === 1) {
            const d = digitsOf(st.cand[i])[0];
            return { tech: 'naked-single', place: { cell: i, digit: d }, elim: [], cells: [i],
                text: `Naked single: ${nameOf(st.k, i)} can only be ${d}. Its across and down runs have ruled out every other digit.` };
        }
    }
    return null;
}

function singleCombination(st: State): Step | null {
    for (const run of st.s.runs) {
        const { empties, rem, limits, placed } = rest(st, run);
        if (empties.length < 2 || limits.length !== 1) continue;
        const el = eliminations(st, empties, limits[0]);
        if (!el) continue;
        const what = placed ? `the ${empties.length} empty cells of ${runName(st, run)} must add up to ${rem}` : `${runName(st, run)} must add up to ${rem}`;
        return { tech: 'single-combination', elim: el, cells: empties,
            text: `Single combination: ${what}, and the only way to make that with different digits is ${comboText(limits[0])}. So those cells can only hold ${join(digitsOf(limits[0]))}.` };
    }
    return null;
}

function combinationLimits(st: State): Step | null {
    for (const run of st.s.runs) {
        const { empties, rem, limits } = rest(st, run);
        if (empties.length < 2 || !limits.length) continue;
        const allowed = limits.reduce((m, x) => m | x, 0);
        const el = eliminations(st, empties, allowed);
        if (!el) continue;
        const gone = digitsOf(el.reduce((m, e) => e.digits.reduce((a, d) => a | bit(d), m), 0));
        const list = limits.length <= 5 ? ` The combinations are ${join(limits.map(comboText))}.` : '';
        return { tech: 'combination-limits', elim: el, cells: empties,
            text: `Combination limits: in ${runName(st, run)}, ${rem} in ${empties.length} cells can never use ${join(gone)}.${list} So ${gone.length > 1 ? 'those digits' : gone[0]} can be removed from its cells.` };
    }
    return null;
}

function hiddenSingle(st: State): Step | null {
    for (const run of st.s.runs) {
        const { empties, rem, limits } = rest(st, run);
        if (empties.length < 2 || !limits.length) continue;
        const required = limits.reduce((m, x) => m & x, ALL);
        for (const d of digitsOf(required)) {
            const where = empties.filter((c) => st.cand[c] & bit(d));
            if (where.length !== 1) continue;
            return { tech: 'hidden-single', place: { cell: where[0], digit: d }, elim: [], cells: [where[0]],
                text: `Hidden single: every way to make ${rem} in ${empties.length} cells for ${runName(st, run)} uses ${d}, and ${d} fits in only one of its cells, ${nameOf(st.k, where[0])}.` };
        }
    }
    return null;
}

function combinationCheck(st: State): Step | null {
    for (const run of st.s.runs) {
        const { empties, rem, union, limits } = rest(st, run);
        if (empties.length < 2 || !limits.length) continue;
        const fit = fitting(st, empties, union, limits);
        if (!fit.length || fit.length === limits.length) continue;
        const allowed = fit.reduce((m, x) => m | x, 0);
        const el = eliminations(st, empties, allowed);
        if (!el) continue;
        const dropped = limits.filter((m) => !fit.includes(m));
        const tight = empties.filter((c) => pop(st.cand[c]) <= 3).slice(0, 2);
        const why = tight.length ? ` because ${join(tight.map((c) => `${nameOf(st.k, c)} can only be ${orList(digitsOf(st.cand[c]))}`))}` : ' with the candidates its cells have left';
        return { tech: 'combination-check', elim: el, cells: [...new Set([...tight, ...el.map((e) => e.cell)])],
            text: `Combination check: in ${runName(st, run)}, ${rem} in ${empties.length} cells could be ${join(limits.map(comboText))}, but ${dropped.length === 1 ? comboText(dropped[0]) : join(dropped.map(comboText))} no longer fit${dropped.length === 1 ? 's' : ''}${why}. What is left is ${join(fit.map(comboText))}, so ${join(el.map((e) => `${nameOf(st.k, e.cell)} loses ${join(e.digits)}`))}.` };
    }
    return null;
}

function kSets<T>(items: T[], k: number): T[][] {
    const out: T[][] = [];
    const rec = (start: number, cur: T[]) => {
        if (cur.length === k) { out.push([...cur]); return; }
        for (let i = start; i < items.length; i++) { cur.push(items[i]); rec(i + 1, cur); cur.pop(); }
    };
    rec(0, []);
    return out;
}

function nakedSubset(st: State, size: 2 | 3): Step | null {
    for (const run of st.s.runs) {
        const { empties } = rest(st, run);
        if (empties.length <= size) continue;
        const open = empties.filter((c) => pop(st.cand[c]) >= 2 && pop(st.cand[c]) <= size);
        for (const group of kSets(open, size)) {
            const union = group.reduce((m, c) => m | st.cand[c], 0);
            if (pop(union) !== size) continue;
            const el = eliminations(st, empties.filter((c) => !group.includes(c)), ALL & ~union);
            if (el) return { tech: size === 2 ? 'naked-pair' : 'naked-triple', elim: el, cells: group,
                text: `Naked ${size === 2 ? 'pair' : 'triple'}: ${join(group.map((c) => nameOf(st.k, c)))} can only hold ${join(digitsOf(union))}. A run never repeats a digit, so the other cells of ${runName(st, run)} cannot be ${orList(digitsOf(union))}.` };
        }
    }
    return null;
}

/** True when the empty cells can take the digits of `mask`, one each, with `fixed` already given its digit. */
function canArrange(st: State, empties: number[], mask: number, fixedCell: number, fixedDigit: number): boolean {
    if (!(mask & bit(fixedDigit))) return false;
    const cells = empties.filter((c) => c !== fixedCell);
    const memo = new Map<number, boolean>();
    const rec = (i: number, left: number): boolean => {
        if (i === cells.length) return true;
        const key = i * 1024 + left;
        const hit = memo.get(key);
        if (hit !== undefined) return hit;
        let ok = false;
        for (const d of digitsOf(left & st.cand[cells[i]])) if (rec(i + 1, left & ~bit(d))) { ok = true; break; }
        memo.set(key, ok);
        return ok;
    };
    return rec(0, mask & ~bit(fixedDigit));
}

function runAnalysis(st: State): Step | null {
    for (const run of st.s.runs) {
        const { empties, rem, union, limits } = rest(st, run);
        if (empties.length < 2) continue;
        const fit = fitting(st, empties, union, limits);
        for (const c of empties) {
            const gone = digitsOf(st.cand[c]).filter((d) => !fit.some((m) => canArrange(st, empties, m, c, d)));
            if (!gone.length) continue;
            return { tech: 'run-analysis', elim: [{ cell: c, digits: gone }], cells: empties,
                text: `Run analysis: in ${runName(st, run)}, ${rem} in ${empties.length} cells can be ${join(fit.map(comboText))}. Trying every way to arrange those digits in the cells' candidates, ${nameOf(st.k, c)} is never ${orList(gone)}, so ${gone.length > 1 ? 'they' : 'it'} can be removed.` };
        }
    }
    return null;
}

const FINDERS: Record<Technique, (st: State) => Step | null> = {
    'last-cell': lastCell, 'single-combination': singleCombination, 'naked-single': nakedSingle,
    'combination-limits': combinationLimits, 'hidden-single': hiddenSingle, 'combination-check': combinationCheck,
    'naked-pair': (s) => nakedSubset(s, 2), 'naked-triple': (s) => nakedSubset(s, 3), 'run-analysis': runAnalysis,
};

/** The easiest technique that makes progress, or null when none of the known ones do. */
function nextStep(st: State): Step | null {
    for (const t of ORDER) { const s = FINDERS[t](st); if (s) return s; }
    return null;
}

// ---------------- forcing (trying a digit and seeing it fail) ----------------

type Outcome = 'solved' | 'unknown' | 'bad';
const clone = (st: State): State => ({ ...st, board: [...st.board], cand: [...st.cand] });
const done = (st: State) => st.s.whites.every((i) => st.board[i]);

/** True when the position can no longer be completed: an empty cell with no candidates, or a run that cannot add up. */
function broken(st: State): boolean {
    for (const i of st.s.whites) if (!st.board[i] && st.cand[i] === 0) return true;
    for (const run of st.s.runs) {
        let seen = 0;
        for (const c of run.cells) if (st.board[c]) { if (seen & bit(st.board[c])) return true; seen |= bit(st.board[c]); }
        const { empties, rem, union, limits } = rest(st, run);
        if (!empties.length) { if (rem !== 0) return true; continue; }
        if (!fitting(st, empties, union, limits).length) return true;
    }
    return false;
}

/** The quick techniques only: fast enough to run inside many trial branches. */
function propagate(st: State): Outcome {
    for (let guard = 0; guard < 400; guard++) {
        if (broken(st)) return 'bad';
        if (done(st)) return 'solved';
        const step = lastCell(st) ?? nakedSingle(st) ?? singleCombination(st) ?? combinationLimits(st) ?? hiddenSingle(st) ?? combinationCheck(st);
        if (!step) return 'unknown';
        applyStep(st, step);
    }
    return 'unknown';
}

/** Repeatedly tries digits that would lead to a contradiction within `depth` levels and removes them. */
function reduce(st: State, depth: number, stat?: { trials: number }): Outcome {
    for (let round = 0; round < 80; round++) {
        const r = propagate(st);
        if (r !== 'unknown' || depth === 0) return r;
        const cells = st.s.whites.filter((i) => !st.board[i] && (depth > 1 ? pop(st.cand[i]) === 2 : pop(st.cand[i]) <= 3));
        cells.sort((a, b) => pop(st.cand[a]) - pop(st.cand[b]));
        let progress = false;
        for (const c of cells.slice(0, 40)) {
            for (const d of digitsOf(st.cand[c])) {
                const trial = clone(st);
                place(trial, c, d);
                if (reduce(trial, depth - 1) === 'bad') { st.cand[c] &= ~bit(d); progress = true; if (stat) stat.trials++; }
            }
            if (progress) break;
        }
        if (!progress) return 'unknown';
    }
    return 'unknown';
}

export interface Grade {
    /** Continuous difficulty: the hardest technique, plus a little for every extra advanced step. */
    score: number;
    /** Level 1 to 10. Level 10 means the puzzle needs more than the techniques above (long chains or guessing). */
    level: number;
    /** False when grading stopped early because the cap was reached or no technique applied. */
    solved: boolean;
    hardest: Technique | null;
    counts: Partial<Record<Technique | 'trial', number>>;
}

/** Score value that means "needs more than the techniques above". */
const UNSOLVED = 99;

/** Solves like a person would and reports a difficulty score and the hardest technique needed. */
export function gradePuzzle(k: Kakuro, capScore = Infinity, board: Board = new Array(k.w * k.h).fill(0)): Grade {
    const st = init(k, board);
    const counts: Partial<Record<Technique | 'trial', number>> = {};
    let hardestW = 0, hardest: Technique | null = null, steps = 0, advanced = 0, deep = 0;
    // Volume counts too, but never so much that a puzzle without trial and error reaches the trial-and-error levels.
    const score = () => hardestW + Math.min(1.5, 0.08 * advanced + 0.07 * deep + 0.02 * (counts['hidden-single'] ?? 0) + 0.002 * steps);
    for (let guard = 0; guard < 2000; guard++) {
        if (done(st)) break;
        const s = nextStep(st);
        if (!s) {
            if (capScore < 7) return { score: UNSOLVED, level: 10, solved: false, hardest, counts };
            const stat = { trials: 0 };
            if (reduce(clone(st), 1, stat) === 'solved') {
                counts.trial = stat.trials;
                const sc = 7 + 0.35 * stat.trials + Math.min(1, 0.05 * advanced);
                return { score: sc, level: levelOf(sc), solved: true, hardest, counts };
            }
            return { score: UNSOLVED, level: 10, solved: false, hardest, counts };
        }
        applyStep(st, s);
        counts[s.tech] = (counts[s.tech] ?? 0) + 1;
        steps++;
        if (WEIGHT[s.tech] >= 3) advanced++;
        if (WEIGHT[s.tech] >= 4) deep++;
        if (WEIGHT[s.tech] > hardestW) { hardestW = WEIGHT[s.tech]; hardest = s.tech; }
        if (score() >= capScore) return { score: score(), level: levelOf(score()), solved: false, hardest, counts };
    }
    return { score: score(), level: levelOf(score()), solved: true, hardest, counts };
}

/** Lower score bound of each level 1..10 (level n covers LEVEL_BOUNDS[n-1] up to LEVEL_BOUNDS[n]). */
export const LEVEL_BOUNDS = [0, 1.8, 2.4, 3.1, 4.0, 5.0, 6.3, 7.4, 8.2, 9.2, Infinity];
export const levelOf = (score: number) => { let l = 1; while (l < 10 && score >= LEVEL_BOUNDS[l]) l++; return l; };

export interface Hint {
    /** Every step explained, ending with a placement. */
    steps: Step[];
    place: { cell: number; digit: number };
    text: string;
    cells: number[];
    technique: Technique | null;
}

/**
 * Finds the next move from the current board and explains why. If the board holds a digit that is wrong, it points at
 * that instead.
 */
export function explainNext(k: Kakuro, board: Board, solution: Board): Hint | { wrong: number } {
    const { whites } = shapeOf(k);
    for (const i of whites) if (board[i] && board[i] !== solution[i]) return { wrong: i };
    const st = init(k, board);
    const steps: Step[] = [];
    for (let guard = 0; guard < 80; guard++) {
        const s = nextStep(st);
        if (!s) break;
        steps.push(s);
        if (s.place) {
            const hardest = steps.reduce((a, b) => (TIER[b.tech] > TIER[a.tech] ? b : a));
            const cells = [...new Set(steps.flatMap((x) => x.cells).concat(s.place.cell))];
            // Long chains of eliminations are summarised: the last few steps carry the reasoning that matters.
            const shown = steps.length > 4 ? [`First, ${steps.length - 3} simpler steps narrow down the candidates.`, ...steps.slice(-3).map((x) => x.text)] : steps.map((x) => x.text);
            return { steps, place: s.place, text: shown.join(' Then '), cells, technique: hardest.tech };
        }
        applyStep(st, s);
    }
    // No known technique applies: fall back to the stored solution and say so honestly.
    const empty = whites.find((i) => !board[i]);
    const cell = empty === undefined ? whites[0] : empty;
    return {
        steps: [], place: { cell, digit: solution[cell] }, cells: [cell], technique: null,
        text: `No simple technique applies here. Looking ahead shows ${nameOf(k, cell)} must be ${solution[cell]}.`,
    };
}

/**
 * The digits each empty cell could still hold, judged one run at a time: no repeats, and only digits that belong to
 * some combination of the sum still needed. This is what "Fill notes" writes.
 */
export function possibleDigits(k: Kakuro, board: Board): number[] {
    const st = init(k, board);
    for (const run of st.s.runs) {
        const { empties, limits } = rest(st, run);
        const allowed = limits.reduce((m, x) => m | x, 0);
        for (const c of empties) st.cand[c] &= allowed;
    }
    return st.cand;
}

export { cellName } from './kakuro';
