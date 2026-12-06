import Link from 'next/link';
import Game from '../components/Game';

export default function Page() {
    return (
        <>
            <Game />
            <section className="panel home-intro" aria-labelledby="about-kakuro">
                <h2 id="about-kakuro">Kakuro for every level, with hints that teach</h2>
                <p>
                    Kakuro is a logic puzzle, a crossword made of numbers: fill the white cells with digits 1 to 9 so that each run adds up to the clue beside it, with no digit repeated in a run. This site offers ten levels, from a gentle first puzzle to master puzzles that need long chains of reasoning.
                    Levels are graded by the technique a human solver needs, not by the size of the grid, and every puzzle has exactly one solution.
                </p>
                <p>
                    Stuck? Ask for a hint. It names the technique, highlights the cells and explains in words why the move works, so you learn the pattern instead of just seeing the answer.
                    You can also turn any set of puzzles into a printable or digital puzzle book, with a cover, an answer key and print-on-demand options.
                </p>
                <ul>
                    <li><Link href="/how-to-play">How to play kakuro</Link></li>
                    <li><Link href="/techniques">Solving techniques explained</Link></li>
                    <li><Link href="/book-guide">How to make a puzzle book</Link></li>
                    <li><Link href="/about">About this site</Link></li>
                </ul>
            </section>
        </>
    );
}
