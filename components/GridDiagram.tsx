import { parseToken, type Diagram } from '../lib/guide';

const CELL = 40;

/** Splits a cell's text into short lines so up to four candidates stay readable inside a cell. */
function lines(text: string): string[] {
    const tokens = text.includes(' ') ? text.split(' ') : text.length > 1 && /^\d+$/.test(text) ? text.split('') : [text];
    if (tokens.length <= 2) return [tokens.join(' ')];
    const half = Math.ceil(tokens.length / 2);
    return [tokens.slice(0, half).join(' '), tokens.slice(half).join(' ')];
}

/**
 * A piece of a kakuro that highlights one pattern. It is a picture of an idea, not a full puzzle. The `alt` text describes
 * it in words for screen readers, so nothing is conveyed by colour alone: every highlighted cell also carries text or a mark.
 */
export default function GridDiagram({ diagram }: { diagram: Diagram }) {
    const { rows, cells, alt } = diagram;
    const h = rows.length, w = Math.max(...rows.map((r) => r.length));
    const roleAt = new Map(cells.map((c) => [`${c.r},${c.c}`, c]));
    return (
        <svg className="diagram" viewBox={`0 0 ${w * CELL} ${h * CELL}`} role="img" aria-label={alt} focusable="false" style={{ width: `min(100%, ${w * 64}px)` }}>
            {rows.map((row, r) => row.map((tok, c) => {
                const x = c * CELL, y = r * CELL;
                const clue = parseToken(tok);
                if (clue) {
                    const [down, across] = clue;
                    return (
                        <g key={`${r}-${c}`}>
                            <rect className="d-block" x={x} y={y} width={CELL} height={CELL} />
                            {(down || across) ? <line className="d-block-line" x1={x} y1={y} x2={x + CELL} y2={y + CELL} /> : null}
                            {across ? <text className="d-block-text" x={x + CELL * 0.9} y={y + CELL * 0.32} fontSize={12} textAnchor="end" dominantBaseline="central">{across}</text> : null}
                            {down ? <text className="d-block-text" x={x + CELL * 0.1} y={y + CELL * 0.72} fontSize={12} textAnchor="start" dominantBaseline="central">{down}</text> : null}
                        </g>
                    );
                }
                const mark = roleAt.get(`${r + 1},${c + 1}`);
                return <rect key={`${r}-${c}`} className={mark ? `d-${mark.role}` : 'd-cell'} x={x} y={y} width={CELL} height={CELL} />;
            }))}
            {Array.from({ length: w + 1 }, (_, i) => <line key={`v${i}`} className={i === 0 || i === w ? 'd-line-box' : 'd-line'} x1={i * CELL} y1={0} x2={i * CELL} y2={h * CELL} />)}
            {Array.from({ length: h + 1 }, (_, i) => <line key={`h${i}`} className={i === 0 || i === h ? 'd-line-box' : 'd-line'} x1={0} y1={i * CELL} x2={w * CELL} y2={i * CELL} />)}
            {cells.map((c) => {
                if (!c.text) return null;
                const ls = lines(c.text);
                const one = ls.length === 1 && c.text.length <= 1;
                const fs = one ? 22 : ls.length === 1 ? 14 : 11;
                const cx = (c.c - 0.5) * CELL, cy = (c.r - 0.5) * CELL;
                return (
                    <text key={`t${c.r}-${c.c}`} className={`d-text d-text-${c.role}`} x={cx} y={cy} fontSize={fs} textAnchor="middle" dominantBaseline="central">
                        {ls.map((l, i) => <tspan key={i} x={cx} dy={i === 0 ? (ls.length === 1 ? 0 : -fs * 0.6) : fs * 1.2}>{l}</tspan>)}
                    </text>
                );
            })}
        </svg>
    );
}
