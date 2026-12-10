import type { Technique } from './logic';
import { EXAMPLE } from './kakuro';

/** One highlighted white cell in a diagram. Rows and columns count from 1. */
export interface DiagramCell {
    r: number;
    c: number;
    /** given: a digit already placed. pattern: a cell the technique relies on (its text is its candidates).
     *  target: the cell that gets solved. cut: a cell that loses candidates (its text starts with ×). */
    role: 'given' | 'pattern' | 'target' | 'cut';
    text?: string;
}

/**
 * A small piece of a kakuro. Each row is a list of tokens: '.' is a white cell, '#' a block without a clue, and
 * 'down\across' a clue block, such as '17\' (17 down), '\16' (16 across) or '10\23' (both).
 */
export interface Diagram {
    rows: string[][];
    cells: DiagramCell[];
    caption: string;
    alt: string;
}

export interface TechniquePage {
    slug: Technique | 'trial-and-error';
    name: string;
    /** The level where a puzzle first needs it. */
    level: string;
    summary: string;
    body: string[];
    spot: string[];
    diagram: Diagram;
    mistakes: string[];
}

/** Reads a clue token: [down, across], 0 where there is none; null for a white cell. */
export function parseToken(tok: string): [number, number] | null {
    if (tok === '.') return null;
    if (tok === '#') return [0, 0];
    const [d, a] = tok.split('\\');
    return [Number(d) || 0, Number(a) || 0];
}

const g = (r: number, c: number, text: string): DiagramCell => ({ r, c, role: 'given', text });
const p = (r: number, c: number, text?: string): DiagramCell => ({ r, c, role: 'pattern', text });
const t = (r: number, c: number, text: string): DiagramCell => ({ r, c, role: 'target', text });
const x = (r: number, c: number, text = '×'): DiagramCell => ({ r, c, role: 'cut', text });

export const TECHNIQUES: TechniquePage[] = [
    {
        slug: 'single-combination', name: 'Single combination', level: 'Levels 1 and up',
        summary: 'Some clues can only be made from one set of digits. Find those first: they tell you exactly which digits a run holds.',
        body: [
            'Every clue says how much its run adds up to, and the digits in a run must all be different. For most clues that leaves several possible sets of digits, but some sums can only be made one way. Two cells that add up to 3 must hold 1 and 2; two cells that add up to 17 must hold 8 and 9. Three cells that make 6 are 1, 2 and 3, and three cells that make 24 are 7, 8 and 9.',
            'These single combinations are the way into almost every kakuro. They do not tell you the order of the digits, but they cut each cell in the run down to a handful of candidates. The smallest and largest sums for each run length are always single combinations, and so is the sum one step in from each end: 4 and 16 in two cells, 7 and 23 in three, 11 and 29 in four, and so on.',
        ],
        spot: [
            'Look for clues that are very small or very large for the length of their run.',
            'Check the list of single combinations: 3, 4, 16 and 17 in two cells; 6, 7, 23 and 24 in three; 10, 11, 29 and 30 in four; 15, 16, 34 and 35 in five.',
            'Write the digits of the combination as notes in every cell of the run.',
        ],
        diagram: {
            rows: [['#', '15\\', '15\\', '#'], ['\\16', '.', '.', '#'], ['\\23', '.', '.', '.']],
            cells: [p(2, 2, '79'), p(2, 3, '79'), p(3, 2, '689'), p(3, 3, '689'), p(3, 4, '689')],
            caption: '16 in two cells can only be 7 + 9, and 23 in three cells can only be 6 + 8 + 9. Those cells can hold nothing else.',
            alt: 'Part of a kakuro with two down clues of 15, which allow several combinations. The across run with clue 16 has two cells, each marked 7 or 9. The across run below it with clue 23 has three cells, each marked 6, 8 or 9.',
        },
        mistakes: ['Assuming the order is fixed. A single combination says which digits are used, not where each one goes.', 'Forgetting that the run length matters: 16 in two cells is single, but 16 in three cells has eight combinations.'],
    },
    {
        slug: 'last-cell', name: 'Last cell', level: 'Levels 1 and up',
        summary: 'When every cell of a run but one is filled, the last one is the clue minus the digits already there.',
        body: [
            'This is the simplest step in kakuro and the one you will use most. A run must add up to its clue. If all of its cells except one already hold digits, subtract their total from the clue, and what is left is the missing digit. There is nothing to choose: the arithmetic decides.',
            'Last cells appear constantly in the second half of a puzzle, because every digit you place finishes off other runs. After each placement, glance along both runs through that cell. If either now has a single gap, fill it straight away and check that the result is between 1 and 9 and not already used in the run; if it is not, an earlier digit is wrong.',
        ],
        spot: [
            'After placing a digit, look along its across run and its down run.',
            'If one of them has exactly one empty cell, add up the digits it already holds.',
            'Write the clue minus that total in the empty cell.',
        ],
        diagram: {
            rows: [['#', '#', '#', '#'], ['\\24', '.', '.', '.']],
            cells: [g(2, 2, '9'), g(2, 3, '8'), t(2, 4, '7')],
            caption: 'The run for 24 already holds 9 and 8, which make 17. The last cell must be 24 − 17 = 7.',
            alt: 'An across run with clue 24 and three cells. The first two hold 9 and 8. The third, highlighted, must be 7, because 24 minus 17 is 7.',
        },
        mistakes: ['Adding up the wrong run. Make sure the digits you subtract belong to the same run as the empty cell.', 'Accepting a result that repeats a digit in the run or falls outside 1 to 9. That means an earlier digit is wrong.'],
    },
    {
        slug: 'naked-single', name: 'Naked single', level: 'Levels 1 and up',
        summary: 'A cell where its across run and its down run allow only one digit between them.',
        body: [
            'Every white cell belongs to two runs, one across and one down. Each run limits which digits the cell may hold, and the cell can only take a digit that both runs allow. When the two lists share exactly one digit, that digit is the answer. This crossing of two runs is the heart of kakuro, and it is how the puzzle starts to unravel from its single combinations.',
            'It is called naked because, once your notes are written, the cell simply shows one candidate. In the picture, 16 across is 7 and 9 and 17 down is 8 and 9: the cell they share can only be 9. Placing it immediately gives a last cell in each run, 7 on one side and 8 on the other.',
        ],
        spot: [
            'Find a cell where two strongly limited runs cross, such as two single combinations.',
            'Write down the digits each run allows for the cell.',
            'If only one digit is in both lists, place it.',
        ],
        diagram: {
            rows: [['#', '17\\', '#'], ['\\16', '.', '.'], ['#', '.', '#']],
            cells: [t(2, 2, '9'), p(2, 3, '79'), p(3, 2, '89')],
            caption: 'Where 16 across (7 + 9) meets 17 down (8 + 9), the shared cell can only be 9.',
            alt: 'A corner of a kakuro. A cell sits in an across run with clue 16, whose cells can be 7 or 9, and a down run with clue 17, whose cells can be 8 or 9. The shared cell is highlighted as 9, the only digit in both lists.',
        },
        mistakes: ['Looking at only one run. A cell always has two, and both must agree.', 'Leaving out digits already placed in either run, which can never repeat.'],
    },
    {
        slug: 'combination-limits', name: 'Combination limits', level: 'Levels 2 and up',
        summary: 'Even when a clue can be made several ways, some digits appear in none of those ways and can be ruled out.',
        body: [
            'Most clues have more than one combination, but the combinations still leave gaps. Two cells that add up to 10 can be 1 + 9, 2 + 8, 3 + 7 or 4 + 6, and not one of these uses 5 (5 + 5 would repeat a digit). So neither cell can be 5. Three cells that add up to 22 can only be 5 + 8 + 9 or 6 + 7 + 9, so no cell of that run can be 1, 2, 3 or 4.',
            'The same idea works as a run fills up. Take away the digits already placed from the clue, and look at the combinations for what is left in the empty cells. Writing these limits as notes is often all it takes to turn two crossing runs into a naked single. The combinations panel in the game lists every set for the runs through the selected cell, so you can check your reasoning.',
        ],
        spot: [
            'For a clue with several combinations, list them, or look them up in the combinations panel.',
            'Note which digits never appear in any of them.',
            'Remove those digits from every empty cell of the run.',
        ],
        diagram: {
            rows: [['#', '#', '#'], ['\\10', '.', '.']],
            cells: [x(2, 2, '×5'), x(2, 3, '×5')],
            caption: '10 in two cells is 1 + 9, 2 + 8, 3 + 7 or 4 + 6. None of these uses 5, so neither cell can be 5.',
            alt: 'An across run with clue 10 and two cells. Both cells are marked as losing the candidate 5, because no pair of different digits that adds up to 10 contains a 5.',
        },
        mistakes: ['Allowing repeats. 5 + 5 is 10, but a run never uses a digit twice.', 'Forgetting to subtract the digits already in the run before looking at the combinations.'],
    },
    {
        slug: 'hidden-single', name: 'Hidden single', level: 'Levels 3 and up',
        summary: 'A digit that every combination of a run needs, and that fits in only one of its cells.',
        body: [
            'Sometimes a digit is in every possible combination of a run. Three cells that add up to 22 are 5 + 8 + 9 or 6 + 7 + 9, so whichever it is, the run contains a 9. If the crossing runs rule 9 out of every cell but one, that cell must be the 9, even if its notes still list other digits.',
            'It is hidden because the cell looks undecided until you ask where a digit must go, instead of what a cell can hold. Look for required digits in runs with few combinations, especially large sums (which need 9s and 8s) and small ones (which need 1s and 2s).',
        ],
        spot: [
            'Find a digit that appears in every combination of a run.',
            'Check each empty cell of the run to see whether its other run allows that digit.',
            'If only one cell can take it, place it there.',
        ],
        diagram: {
            rows: [['#', '#', '#', '#'], ['\\22', '.', '.', '.']],
            cells: [p(2, 2, '5678'), p(2, 3, '5678'), t(2, 4, '9')],
            caption: '22 in three cells is 5 + 8 + 9 or 6 + 7 + 9, so the run needs a 9. Only the last cell can take one.',
            alt: 'An across run with clue 22 and three cells. The first two cells can only be 5, 6, 7 or 8 because of their down runs. The last cell is highlighted as 9, the digit every combination needs.',
        },
        mistakes: ['Choosing a digit that only some combinations use. It must be in all of them.', 'Missing that a cell already blocks the digit through its other run.'],
    },
    {
        slug: 'combination-check', name: 'Combination check', level: 'Levels 4 and up',
        summary: 'Test each combination of a run against what its cells can hold; the ones that cannot be placed are thrown out.',
        body: [
            'A combination is only possible if every cell of the run can take one of its digits. Suppose 12 in two cells, which can be 3 + 9, 4 + 8 or 5 + 7, and the down run through the first cell only allows 4 or 5 there. Then 3 + 9 is impossible, because the first cell can be neither 3 nor 9. What remains is 4 + 8 or 5 + 7, so the second cell must be 7 or 8.',
            'This is the workhorse of medium kakuro: knowledge flows from one run into the next through the cells they share. Each time a cell loses candidates, recheck the combinations of both its runs. In the middle levels you will do this many times in a row, and the number of checks is what makes level 5 harder than level 4.',
        ],
        spot: [
            'Take a run whose cells already have notes from their crossing runs.',
            'For each combination, ask whether every cell can take one of its digits.',
            'Keep only the combinations that pass, and remove every digit they do not use.',
        ],
        diagram: {
            rows: [['#', '#', '#'], ['\\12', '.', '.']],
            cells: [p(2, 2, '45'), x(2, 3, '×39')],
            caption: '12 in two cells could be 3 + 9, 4 + 8 or 5 + 7. The first cell can only be 4 or 5, so 3 + 9 is out, and the second cell loses 3 and 9.',
            alt: 'An across run with clue 12 and two cells. The first cell can only be 4 or 5. The second cell is marked as losing 3 and 9, because the combination 3 plus 9 no longer fits.',
        },
        mistakes: ['Checking only whether a combination fits the sum, not whether its digits fit the cells.', 'Forgetting that two cells cannot use the same digit of a combination.'],
    },
    {
        slug: 'naked-pair', name: 'Naked pair', level: 'Levels 6 and up',
        summary: 'Two cells in a run that share the same two candidates use up both digits, so the other cells of the run cannot have them.',
        body: [
            'If two cells of the same run can each only be 1 or 3, then between them they hold the 1 and the 3, in one order or the other. Because a run never repeats a digit, no other cell of that run can be 1 or 3. The pair does not tell you which cell is which, but it clears both digits from the rest of the run.',
            'In kakuro, pairs often come from two single combinations crossing the same run, or from a short run of two cells inside a longer one. They are the first step where you reason about two cells together instead of one at a time.',
        ],
        spot: [
            'Look for two cells in the same run whose notes are the same two digits.',
            'Make sure no other digit is left in either cell.',
            'Remove those two digits from the other cells of that run.',
        ],
        diagram: {
            rows: [['#', '#', '#', '#', '#'], ['\\20', '.', '.', '.', '.']],
            cells: [p(2, 2, '13'), p(2, 3, '13'), x(2, 4, '×13'), x(2, 5, '×13')],
            caption: 'Two cells can only be 1 or 3, so the run uses its 1 and 3 there. The other two cells lose 1 and 3.',
            alt: 'An across run with clue 20 and four cells. The first two cells both have the candidates 1 and 3. The other two cells are marked as losing 1 and 3.',
        },
        mistakes: ['Using two cells from different runs. The pair must sit in the run you clear.', 'Using cells that have a third candidate. Then it is not a pair.'],
    },
    {
        slug: 'naked-triple', name: 'Naked triple', level: 'Levels 6 and up',
        summary: 'Three cells in a run whose candidates all come from the same three digits.',
        body: [
            'The naked pair stretches to three cells. If three cells of a run hold between them only three different digits, they will use all three, and the other cells of the run cannot have any of them. The cells do not each need all three digits: {1, 2}, {2, 4} and {1, 4} is a perfect triple.',
            'Triples turn up in long runs with middle-sized sums, where many combinations survive. Spotting one often reveals the combination of the whole run, because the digits left over for the other cells must make up the rest of the sum.',
        ],
        spot: [
            'In a long run, look for three cells with only two or three candidates each.',
            'Check that together they use just three digits.',
            'Remove those digits from the other cells of the run.',
        ],
        diagram: {
            rows: [['#', '#', '#', '#', '#', '#'], ['\\22', '.', '.', '.', '.', '.']],
            cells: [p(2, 2, '12'), p(2, 3, '24'), p(2, 4, '14'), x(2, 5, '×124'), x(2, 6, '×124')],
            caption: 'Three cells share only 1, 2 and 4, which add up to 7. The other two cells lose all three, and must make the remaining 15.',
            alt: 'An across run with clue 22 and five cells. Three cells hold the candidates 1 and 2, 2 and 4, and 1 and 4. The other two cells are marked as losing 1, 2 and 4.',
        },
        mistakes: ['Counting cells that carry a fourth digit.', 'Mixing cells from the across and the down run.'],
    },
    {
        slug: 'run-analysis', name: 'Run analysis', level: 'Levels 6 and up',
        summary: 'Try every way the possible combinations can be arranged in the cells, and remove the digits that never appear in a cell.',
        body: [
            'A combination check asks whether each combination could fit; run analysis goes one step further and asks where each digit could go. Take 15 in three cells, where the first cell can be 1, 2 or 3 and the second 5 or 6. Work through the arrangements: 1 and 5 leave 9 for the third cell, 1 and 6 leave 8, 2 and 5 leave 8, 2 and 6 leave 7, 3 and 5 leave 7, and 3 and 6 would need another 6, which is not allowed. So the third cell can only be 7, 8 or 9.',
            'This is how strong solvers handle long, open runs late in a hard puzzle. It is slower than the other techniques, so use it on runs where most cells are already narrowed down. Levels 6 and 7 need it, a little or a lot.',
        ],
        spot: [
            'Pick a run where most cells have only two or three candidates.',
            'Go through the possible digits of the narrowest cells, and work out what each choice leaves for the others.',
            'Any digit that never shows up in a cell, in any arrangement, can be removed from it.',
        ],
        diagram: {
            rows: [['#', '#', '#', '#'], ['\\15', '.', '.', '.']],
            cells: [p(2, 2, '123'), p(2, 3, '56'), x(2, 4, '×1–6')],
            caption: 'With the first cell 1, 2 or 3 and the second 5 or 6, the third cell works out as 9, 8, 8, 7 or 7. It can only be 7, 8 or 9.',
            alt: 'An across run with clue 15 and three cells. The first cell can be 1, 2 or 3 and the second 5 or 6. The third cell is marked as losing 1 to 6, because every arrangement leaves it 7, 8 or 9.',
        },
        mistakes: ['Forgetting the no-repeat rule when working out the last cell.', 'Stopping after one arrangement. Every arrangement has to be tried before a digit is removed.'],
    },
    {
        slug: 'trial-and-error', name: 'Trial and error', level: 'Levels 8 to 10',
        summary: 'When no named pattern is left, test a guess in one cell and see whether the grid contradicts it.',
        body: [
            'The hardest puzzles in this game need a step that no single run explains. The method is called forcing, or trial and error, and it is logical when done carefully: choose a cell with two candidates, assume one of them, and follow the consequences with the techniques you already know. If you reach a contradiction, such as a cell with no candidates or a run that cannot add up, the assumption is wrong and the other candidate is the answer.',
            'It is not guessing. Every puzzle here has one solution, so a wrong assumption always gives itself away. The skill is choosing a cell wisely: one whose two candidates lead to lots of immediate placements, usually where two short runs cross.',
            'Level 8 asks for a short trial, level 9 for several, and level 10 for long or nested chains. The in-game hint will point out a forced placement and explain the pattern where it can.',
        ],
        spot: [
            'Pick a cell with only two candidates, ideally where it crosses runs that are nearly finished.',
            'Note what you place, and assume the first candidate.',
            'Apply last cells, singles and combination checks. If a contradiction appears, cross the candidate out. If the grid stays consistent, go back and try the other.',
        ],
        diagram: {
            rows: [['#', '6\\', '#'], ['\\4', '.', '.'], ['#', '.', '#']],
            cells: [p(2, 2, '13'), p(2, 3, '13'), p(3, 2, '5')],
            caption: 'Assume the top-left cell is 3. Then 6 down needs a 3 below it, but that cell can only be 5: a contradiction. So the cell is 1. In real puzzles the contradiction shows up a few steps later.',
            alt: 'A corner of a kakuro. A cell with candidates 1 and 3 belongs to an across run with clue 4 and a down run with clue 6. The cell below it can only be 5. Assuming 3 would force a 3 below it, which is impossible, so the cell is 1.',
        },
        mistakes: ['Keeping a trial digit in ink. Always mark trial placements so they can be undone.', 'Starting with a cell that has four or five candidates, which branches too much.'],
    },
];

export const TECHNIQUE_BY_SLUG = Object.fromEntries(TECHNIQUES.map((x) => [x.slug, x])) as Record<TechniquePage['slug'], TechniquePage>;

/** The teaching example from lib/kakuro as a diagram, blank or solved. */
export function exampleDiagram(solved: boolean): Diagram {
    const { kakuro: k, solution } = EXAMPLE;
    const rows = Array.from({ length: k.h }, (_, r) => Array.from({ length: k.w }, (_, c) => {
        const i = r * k.w + c;
        if (k.white[i]) return '.';
        return k.across[i] || k.down[i] ? `${k.down[i] || ''}\\${k.across[i] || ''}` : '#';
    }));
    const cells: DiagramCell[] = solved ? k.white.flatMap((v, i) => (v ? [g(Math.floor(i / k.w) + 1, (i % k.w) + 1, String(solution[i]))] : [])) : [];
    return {
        rows, cells,
        caption: solved
            ? 'The solution: every run adds up to its clue and no run repeats a digit.'
            : 'A small kakuro. Each clue sits in the block just before its run: the number above the diagonal is for the run to the right, the one below it for the run underneath.',
        alt: solved
            ? 'The small kakuro solved. Row 2: 9, 7. Row 3: 8, 2, 4. Row 4: 1, 3.'
            : 'A small kakuro, 4 by 4. Across clues: 16 for the two cells of row 2, 14 for the three cells of row 3, 4 for the two cells of row 4. Down clues: 17 for the two cells of column 2, 10 for the three cells of column 3, 7 for the two cells of column 4.',
    };
}
