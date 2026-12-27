import type { Metadata } from 'next';
import Link from 'next/link';
import ArticlePage from '../../components/ArticlePage';
import GridDiagram from '../../components/GridDiagram';
import { exampleDiagram } from '../../lib/guide';
import { LEVELS, LEVEL_NAMES, LEVEL_TECHNIQUES } from '../../lib/kakuro';
import { BASE_URL, SITE } from '../../lib/site';

const TITLE = 'How to play kakuro';
const DESCRIPTION = 'The rules of kakuro, how to read the clues, how combinations work, a simple way to start, how to use pencil notes, and what each of the ten difficulty levels asks of you.';
export const metadata: Metadata = { title: `${TITLE} · ${SITE.name}`, description: DESCRIPTION, alternates: { canonical: '/how-to-play' } };

export default function HowToPlayPage() {
    return (
        <ArticlePage
            title={TITLE}
            lead="Kakuro is a crossword made of numbers: small sums, no guessing, only patience and logic. This guide covers the rules, a method for getting started, and how this site's ten levels are built."
            crumbs={[{ href: '/how-to-play', label: 'How to play' }]}
            jsonLd={{ '@context': 'https://schema.org', '@type': 'Article', headline: TITLE, description: DESCRIPTION, mainEntityOfPage: `${BASE_URL}/how-to-play`, inLanguage: 'en' }}
        >
            <h2>The rules</h2>
            <p>
                A kakuro board is a grid of white cells and dark blocks. The white cells form <strong>runs</strong>: unbroken lines of two or more cells, across or down. Each run has a <strong>clue</strong>, a number written in the block just before it.
                In a clue block, the number above the diagonal belongs to the run going right and the number below it belongs to the run going down. Your task is to fill every white cell with a digit from 1 to 9 so that:
            </p>
            <ul>
                <li>the digits in each <strong>run</strong> add up to its clue, and</li>
                <li>no digit appears <strong>twice in the same run</strong>.</li>
            </ul>
            <p>
                A digit may repeat elsewhere in a row or column, as long as the two cells are in different runs. Every puzzle here has exactly one solution, which means you never need to guess: there is always a next step that logic can justify.
            </p>
            {[false, true].map((solved) => {
                const d = exampleDiagram(solved);
                return (
                    <figure key={String(solved)}>
                        <GridDiagram diagram={d} />
                        <figcaption>{d.caption}</figcaption>
                    </figure>
                );
            })}

            <h2>Combinations</h2>
            <p>
                Because digits cannot repeat, many clues can only be made one way. Two cells that add up to 3 must be 1 and 2; two cells that add up to 17 must be 8 and 9. Three cells for 6 are always 1, 2 and 3, and three cells for 24 are always 7, 8 and 9.
                Learning these <Link href="/techniques/single-combination">single combinations</Link> is the first step in every kakuro. Other clues have a few possible sets, and most of the solving is about ruling sets out.
            </p>
            <p>
                You do not need to memorise them. Select a cell and the <strong>Combinations</strong> panel next to the board lists every set of digits for its across and down runs, and strikes out the sets that clash with digits you have already placed.
            </p>

            <h2>Reading the board</h2>
            <p>
                Every white cell belongs to exactly two runs, one across and one down. A digit can go in a cell only if it fits a possible combination of <em>both</em> runs. Almost every kakuro technique is a way of comparing those two runs.
            </p>
            <p>
                In this game, a cell is named by its row and column, for example <em>r3c7</em> for row 3, column 7. Hints use that name, and the board announces it to screen readers as &quot;Row 3, column 7&quot;, along with the clues of its runs.
            </p>

            <h2>A simple way to start</h2>
            <ol>
                <li><strong>Find the single combinations.</strong> Look for small and large clues on short runs, such as 3, 4, 16 or 17 in two cells. Their digits are known even before you know the order.</li>
                <li><strong>Cross the runs.</strong> Where a run that must be 1 and 2 crosses a run that must be 1 and 3, the shared cell can only be 1. This is how most digits are first placed. It is a <Link href="/techniques/naked-single">naked single</Link>.</li>
                <li><strong>Finish nearly full runs.</strong> When every cell of a run but one is filled, the last one is the clue minus the rest. That is a <Link href="/techniques/last-cell">last cell</Link>.</li>
                <li><strong>When you get stuck, write candidates.</strong> Turn on pencil notes, or press Fill notes to write every digit that still fits both runs of each cell and keep those notes up to date as you play. Many patterns only show up in notes.</li>
                <li><strong>Learn one new technique at a time.</strong> The <Link href="/techniques">techniques guide</Link> explains each one with a picture, in the order the levels need them.</li>
            </ol>

            <h2>Using this game</h2>
            <h3>Entering numbers and notes</h3>
            <p>
                Select a white cell and type 1 to 9, or use the number pad. Arrow keys move between white cells and skip over the blocks.
                Press <kbd>N</kbd> to switch to pencil notes, which add small candidate digits to a cell instead of a final answer. By default the game removes a note automatically when you place that digit in one of the cell&apos;s runs, and
                <strong> Fill notes</strong> (<kbd>F</kbd>) writes every candidate that fits both runs into all empty cells, then keeps them up to date by itself: each digit you place or erase updates the notes of the other cells. Notes you cross out by hand stay crossed out. Press it again to turn automatic notes off.
            </p>
            <h3>Checking, hints and undo</h3>
            <p>
                <strong>Check</strong> tells you whether anything on the board is wrong or in conflict. <strong>Hint</strong> (<kbd>H</kbd>) finds the next logical step, names the technique, highlights the cells involved and explains in words why the move is right.
                If one of your digits is wrong, the hint points it out instead of building on it. Undo and redo (<kbd>Ctrl</kbd>+<kbd>Z</kbd>, <kbd>Ctrl</kbd>+<kbd>Y</kbd>) cover moves and notes.
            </p>
            <h3>Timer, pause and the mistake limit</h3>
            <p>
                The clock starts the first time you touch the board, not when the page loads. Pause (<kbd>P</kbd>) hides the board and stops the clock, and a hidden browser tab pauses automatically.
                If you want a stricter game, choose a mistake limit of 3 or 5 wrong digits before starting a new game.
            </p>
            <h3>Daily puzzle, saving and sharing</h3>
            <p>
                The <strong>daily puzzle</strong> is the same for everybody on a given day and gets harder through the week. Your game is saved in your browser, so a refresh puts you back where you were.
                <strong> Share puzzle</strong> makes a link that opens exactly the same puzzle for a friend. In the statistics panel you can see your best and average times and your daily streak, and you can save your progress to a file and open it on another device.
            </p>

            <h2>The ten levels</h2>
            <p>
                Levels here are graded by what a human solver needs, not by the size of the grid alone. A built-in solver works through each puzzle the way a person would and scores the hardest technique it must use.
                A level 1 puzzle can be finished with single combinations and last cells alone; level 10 needs long chains of trial and error. If a puzzle comes out a little easier than the level you asked for, the game tells you so and counts it as the level it really is.
            </p>
            <table>
                <caption className="sr-only">The ten levels and what they need</caption>
                <thead><tr><th scope="col">Level</th><th scope="col">Name</th><th scope="col">What you need</th></tr></thead>
                <tbody>
                    {LEVELS.map((l) => <tr key={l}><th scope="row">{l}</th><td>{LEVEL_NAMES[l]}</td><td>{LEVEL_TECHNIQUES[l]}</td></tr>)}
                </tbody>
            </table>

            <h2>Tips from experienced solvers</h2>
            <ul>
                <li>Start at the edges of the puzzle and at the short runs. Two-cell runs with extreme clues give the most information per minute.</li>
                <li>Think in sets, not cells: first decide which digits a run uses, then where they go.</li>
                <li>Use the limits: the smallest three distinct digits sum to 6 and the largest to 24, so a clue close to either end forces big or small digits.</li>
                <li>If a puzzle seems impossible, suspect a mistake. Use Check or Undo to look for a wrong digit before hunting for exotic patterns.</li>
                <li>Do not guess. If you find yourself wanting to, you have probably skipped an easier technique; try writing out notes.</li>
            </ul>

            <h2>Keyboard and screen reader use</h2>
            <p>
                The whole game can be played from the keyboard: arrow keys move between white cells, <kbd>Home</kbd> and <kbd>End</kbd> jump along a row, and <kbd>?</kbd> shows every shortcut.
                The board is announced cell by cell, with run clues, notes and conflicts described in words. Read more in the <Link href="/accessibility">accessibility statement</Link>.
            </p>

            <h2>Next steps</h2>
            <p>
                Ready for more? Learn the patterns in the <Link href="/techniques">solving techniques guide</Link>, or turn puzzles into a printable booklet with the <Link href="/book-guide">puzzle book guide</Link>.
            </p>
        </ArticlePage>
    );
}
