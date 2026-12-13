import type { Metadata } from 'next';
import Link from 'next/link';
import ArticlePage from '../../components/ArticlePage';
import { TECHNIQUES } from '../../lib/guide';
import { BASE_URL, SITE } from '../../lib/site';

const TITLE = 'Kakuro solving techniques';
const DESCRIPTION = 'Every technique used in this game, from single combinations and last cells to combination checks, run analysis and trial and error, each explained step by step with a diagram.';
export const metadata: Metadata = { title: `${TITLE} · ${SITE.name}`, description: DESCRIPTION, alternates: { canonical: '/techniques' } };

export default function TechniquesPage() {
    return (
        <ArticlePage
            title={TITLE}
            lead="Kakuro techniques are ways of proving which digits a run can use and where they go. Learn them in order and each level opens up. Every technique below has its own page with a picture, how to spot it and common mistakes."
            crumbs={[{ href: '/techniques', label: 'Techniques' }]}
            jsonLd={{ '@context': 'https://schema.org', '@type': 'ItemList', name: TITLE, itemListElement: TECHNIQUES.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, url: `${BASE_URL}/techniques/${t.slug}` })) }}
        >
            <h2>How the techniques fit together</h2>
            <p>
                There are two kinds of progress in kakuro: <strong>placing</strong> a digit, and <strong>eliminating</strong> a candidate, which means proving that a digit cannot go in a cell.
                Last cells, naked singles and hidden singles place digits. The others work on combinations: which sets of different digits can make a clue, and which of those sets the cells of the run can actually hold.
            </p>
            <p>
                This game grades each puzzle by the hardest technique a solver must use, and by how often the harder ones are needed. The list below follows that order, which is also a good order for learning.
                If you are new, read <Link href="/how-to-play">how to play</Link> first, and keep the combinations panel in view: it lists every set of digits for the runs through the selected cell.
            </p>

            <h2>All techniques</h2>
            <ul className="tech-cards">
                {TECHNIQUES.map((t) => (
                    <li key={t.slug}><Link href={`/techniques/${t.slug}`}><strong>{t.name}</strong><span>{t.level}. {t.summary}</span></Link></li>
                ))}
            </ul>

            <h2>Which level needs what</h2>
            <p>
                Level 1 needs only single combinations, last cells and naked singles. Level 2 adds combination limits and level 3 hidden singles.
                Levels 4 and 5 are built on combination checks, a few and then many. Levels 6 and 7 bring naked pairs and triples and run analysis, and levels 8 to 10 add trial and error of growing length.
                The full table is on the <Link href="/how-to-play">how to play</Link> page.
            </p>

            <h2>Using hints to learn</h2>
            <p>
                The in-game hint names the technique it found, highlights the cells and says why the move works. A good way to learn is to play a level or two above your comfort zone, press Hint when you are stuck,
                and then read the matching page here to see the idea from the beginning.
            </p>
        </ArticlePage>
    );
}
