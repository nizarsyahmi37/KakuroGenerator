import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

const label = (left: number, top: number, fontSize: number, color: string, text: string) => (
    <div style={{ position: 'absolute', left, top, width: 40, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize, fontWeight: 700, color }}>{text}</div>
);

/** A two-by-two corner of a kakuro: one clue block and one filled cell. (The image renderer draws text only in divs.) */
export default function AppleIcon() {
    return new ImageResponse(
        (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#14213d' }}>
                <div style={{ position: 'relative', width: 140, height: 140, display: 'flex' }}>
                    <svg width="140" height="140" viewBox="0 0 140 140" style={{ position: 'absolute', left: 0, top: 0 }}>
                        <rect x="0" y="0" width="70" height="70" fill="#fca311" />
                        <path d="M0 0L70 70" stroke="#14213d" strokeWidth="4" />
                        <path d="M70 0V140M0 70H140" stroke="#fca311" strokeWidth="3" opacity="0.55" />
                        <rect x="4" y="4" width="132" height="132" fill="none" stroke="#fca311" strokeWidth="8" />
                    </svg>
                    {label(32, 12, 24, '#14213d', '17')}
                    {label(4, 40, 24, '#14213d', '9')}
                    {label(85, 80, 52, '#ffffff', '8')}
                </div>
            </div>
        ),
        size,
    );
}
