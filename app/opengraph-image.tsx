import { ImageResponse } from 'next/og';
import { SITE } from '../lib/site';

export const alt = `${SITE.name}: play kakuro and make puzzle books`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** A finished 5 × 5 kakuro: '#' is a plain block, 'down\\across' a clue block, a digit a white cell. */
const GRID = [
    ['#', '17\\', '16\\', '#', '#'],
    ['\\16', '9', '7', '10\\', '#'],
    ['\\24', '8', '9', '7', '4\\'],
    ['#', '#', '\\4', '1', '3'],
    ['#', '#', '\\3', '2', '1'],
];
const CELL = 90;

export default function Image() {
    return new ImageResponse(
        (
            <div style={{ width: '100%', height: '100%', display: 'flex', background: '#14213d', color: '#fff', padding: 64 }}>
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', flex: 1, paddingRight: 48 }}>
                    <div style={{ fontSize: 28, letterSpacing: 8, color: '#fca311', fontWeight: 700 }}>PLAY · LEARN · PRINT</div>
                    <div style={{ fontSize: 96, fontWeight: 800, marginTop: 16, lineHeight: 1.05 }}>{SITE.name}</div>
                    <div style={{ fontSize: 34, marginTop: 24, color: '#e5e5e5', lineHeight: 1.35 }}>Ten levels graded by technique, hints that explain why, and printable puzzle books.</div>
                </div>
                <div style={{ position: 'relative', display: 'flex', width: CELL * 5, height: CELL * 5, alignSelf: 'center' }}>
                    {GRID.flatMap((row, r) => row.map((tok, c) => {
                        const box = { position: 'absolute' as const, left: c * CELL, top: r * CELL, width: CELL, height: CELL, display: 'flex' };
                        if (/^\d$/.test(tok)) {
                            return <div key={`${r}-${c}`} style={{ ...box, alignItems: 'center', justifyContent: 'center', background: '#14213d', border: '1px solid #4a5a82', fontSize: 48, fontWeight: 700, color: '#ffffff' }}>{tok}</div>;
                        }
                        const [down, across] = tok === '#' ? ['', ''] : tok.split('\\');
                        return (
                            <div key={`${r}-${c}`} style={{ ...box, background: '#fca311', border: '1px solid #14213d', color: '#14213d', fontSize: 26, fontWeight: 700 }}>
                                {tok !== '#' && (
                                    <svg width={CELL} height={CELL} viewBox={`0 0 ${CELL} ${CELL}`} style={{ position: 'absolute', left: 0, top: 0 }}>
                                        <path d={`M0 0L${CELL} ${CELL}`} stroke="#14213d" strokeWidth="2" />
                                    </svg>
                                )}
                                {across && <div style={{ position: 'absolute', right: 10, top: 8, display: 'flex' }}>{across}</div>}
                                {down && <div style={{ position: 'absolute', left: 10, bottom: 8, display: 'flex' }}>{down}</div>}
                            </div>
                        );
                    }))}
                </div>
            </div>
        ),
        size,
    );
}
