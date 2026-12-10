import { describe, expect, it } from 'vitest';
import { TECHNIQUES, exampleDiagram, parseToken, type Diagram } from '../lib/guide';
import { TECHNIQUE_NAMES } from '../lib/logic';

/** Digits named in a cell's text, such as '79', '×13' or '×1–6'. */
function digitsIn(text = ''): number[] {
    const t = text.replace('×', '');
    const range = t.match(/^(\d)[–-](\d)$/);
    if (range) return Array.from({ length: +range[2] - +range[1] + 1 }, (_, i) => +range[1] + i);
    return t.split('').filter((ch) => /\d/.test(ch)).map(Number);
}

/** Runs of the diagram: white cells in a line, with the clue in front of them (0 when the fragment shows none). */
function runsOf(d: Diagram) {
    const h = d.rows.length, w = d.rows[0].length;
    const white = (r: number, c: number) => r < h && c < w && d.rows[r][c] === '.';
    const runs: { cells: [number, number][]; sum: number }[] = [];
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
        for (const [dr, dc, k] of [[0, 1, 1], [1, 0, 0]] as const) {
            if (!white(r, c) || (r - dr >= 0 && c - dc >= 0 && white(r - dr, c - dc))) continue;
            const cells: [number, number][] = [];
            for (let rr = r, cc = c; white(rr, cc); rr += dr, cc += dc) cells.push([rr, cc]);
            const before = r - dr >= 0 && c - dc >= 0 ? parseToken(d.rows[r - dr][c - dc]) : null;
            if (cells.length > 1) runs.push({ cells, sum: before ? before[k] : 0 });
        }
    }
    return runs;
}

/** Every way to fill the white cells that fits the runs and the digits the diagram shows. */
function fills(d: Diagram): Map<string, number>[] {
    const whites: string[] = [];
    d.rows.forEach((row, r) => row.forEach((tok, c) => { if (tok === '.') whites.push(`${r},${c}`); }));
    const allowed = new Map<string, number[]>(whites.map((k) => [k, [1, 2, 3, 4, 5, 6, 7, 8, 9]]));
    for (const cell of d.cells) {
        const k = `${cell.r - 1},${cell.c - 1}`;
        if (cell.role === 'given' || cell.role === 'pattern') allowed.set(k, digitsIn(cell.text));
    }
    const runs = runsOf(d);
    const out: Map<string, number>[] = [];
    const cur = new Map<string, number>();
    const ok = () => runs.every((run) => {
        const ds = run.cells.map(([r, c]) => cur.get(`${r},${c}`)).filter((v): v is number => v !== undefined);
        if (new Set(ds).size !== ds.length) return false;
        if (!run.sum) return true;
        const total = ds.reduce((a, b) => a + b, 0);
        return ds.length === run.cells.length ? total === run.sum : total < run.sum;
    });
    const go = (i: number) => {
        if (i === whites.length) { out.push(new Map(cur)); return; }
        for (const v of allowed.get(whites[i])!) { cur.set(whites[i], v); if (ok()) go(i + 1); cur.delete(whites[i]); }
    };
    go(0);
    return out;
}

const diagrams = (): [string, Diagram][] => [...TECHNIQUES.map((t) => [t.slug, t.diagram] as [string, Diagram]), ['example', exampleDiagram(false)], ['example solved', exampleDiagram(true)]];

describe('technique guide', () => {
    it('has a page for every technique the solver and hints use, plus trial and error', () => {
        const slugs = TECHNIQUES.map((t) => t.slug);
        for (const k of Object.keys(TECHNIQUE_NAMES)) if (k !== 'trial') expect(slugs).toContain(k);
        expect(slugs).toContain('trial-and-error');
        expect(new Set(slugs).size).toBe(slugs.length);
        for (const t of TECHNIQUES) {
            expect(t.body.join(' ').length, t.slug).toBeGreaterThan(300);
            expect(t.spot.length, t.slug).toBeGreaterThanOrEqual(3);
            expect(t.mistakes.length, t.slug).toBeGreaterThanOrEqual(2);
            expect(t.diagram.alt.length, t.slug).toBeGreaterThan(60);
        }
    });

    it('draws every diagram as a rectangle, with highlights only on white cells and no overlaps', () => {
        for (const [slug, d] of diagrams()) {
            const w = d.rows[0].length;
            for (const row of d.rows) {
                expect(row.length, slug).toBe(w);
                for (const tok of row) expect(tok === '.' || parseToken(tok) !== null, `${slug} ${tok}`).toBe(true);
            }
            const seen = new Set<string>();
            for (const c of d.cells) {
                expect(d.rows[c.r - 1]?.[c.c - 1], `${slug} ${c.r},${c.c}`).toBe('.');
                const k = `${c.r},${c.c}`;
                expect(seen.has(k), `${slug} repeats ${k}`).toBe(false);
                seen.add(k);
            }
        }
    });

    it('every clue starts a run, and every run in a diagram has a clue', () => {
        for (const [slug, d] of diagrams()) {
            d.rows.forEach((row, r) => row.forEach((tok, c) => {
                const clue = parseToken(tok);
                if (!clue) return;
                if (clue[1]) expect(row[c + 1], `${slug} across clue at ${r},${c}`).toBe('.');
                if (clue[0]) expect(d.rows[r + 1]?.[c], `${slug} down clue at ${r},${c}`).toBe('.');
            }));
            for (const run of runsOf(d)) expect(run.sum, `${slug} run at ${run.cells[0]}`).toBeGreaterThan(0);
        }
    });

    it('the reasoning in every diagram holds: targets are forced and cut digits are impossible', () => {
        for (const [slug, d] of diagrams()) {
            const all = fills(d);
            expect(all.length, `${slug} has a solution`).toBeGreaterThan(0);
            for (const c of d.cells) {
                const k = `${c.r - 1},${c.c - 1}`;
                const values = new Set(all.map((f) => f.get(k)));
                if (c.role === 'target') expect([...values], `${slug} target ${k}`).toEqual(digitsIn(c.text));
                if (c.role === 'cut') for (const v of digitsIn(c.text)) expect(values.has(v), `${slug} cut ${v} at ${k}`).toBe(false);
            }
        }
    });

    it('the solved example matches the blank one', () => {
        const blank = exampleDiagram(false), solved = exampleDiagram(true);
        expect(solved.rows).toEqual(blank.rows);
        expect(fills(solved)).toHaveLength(1);
        expect(fills(blank)).toHaveLength(1);
    });
});
