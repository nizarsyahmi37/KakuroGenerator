import { css, ensure, mix, type RGB } from './palette';
import { getTheme, type Mode, type Theme } from './themes';
import type { BoardKind } from './pdf/board';
import type { Board, Kakuro } from './kakuro';
import { downloadBlob, pdfBlob } from './download';

export type ExportFormat = 'pdf' | 'png' | 'jpg';
export type ExportKind = BoardKind;

export interface ExportInput {
    kakuro: Kakuro;
    solution: Board;
    level: number;
    levelName: string;
}

export interface ExportStyle {
    theme: string;
    mode: Mode;
    /** Pure black on white, for printing on a home printer. */
    plain: boolean;
}

const PLAIN: Theme = {
    ...getTheme('classic', 'light'),
    page: [255, 255, 255], card: [255, 255, 255], ink: [0, 0, 0], muted: [70, 70, 70], primary: [0, 0, 0], accent: [0, 0, 0], filled: [0, 0, 0], given: [0, 0, 0],
};

export const styleTheme = (s: ExportStyle): Theme => (s.plain ? PLAIN : getTheme(s.theme, s.mode));

const PAGE = 1200;
const MARGIN = 100;
const BLOCK_H = 1480;

let fontsReady: Promise<void> | null = null;
/** Loads the same Inter and Source Serif files the PDFs embed, so images and PDFs look alike. */
function loadFonts(): Promise<void> {
    fontsReady ??= (async () => {
        const defs: Array<[string, string, FontFaceDescriptors]> = [
            ['ExportSans', 'inter-latin-400-normal.woff', { weight: '400' }],
            ['ExportSans', 'inter-latin-700-normal.woff', { weight: '700' }],
            ['ExportSerif', 'source-serif-4-latin-700-normal.woff', { weight: '700' }],
            ['ExportSerif', 'source-serif-4-latin-400-italic.woff', { weight: '400', style: 'italic' }],
        ];
        await Promise.all(defs.map(async ([family, file, d]) => {
            const face = new FontFace(family, `url(/fonts/${file})`, d);
            await face.load();
            document.fonts.add(face);
        }));
    })().catch(() => { fontsReady = null; });
    return fontsReady;
}

function drawBlock(ctx: CanvasRenderingContext2D, t: Theme, input: ExportInput, solved: boolean, top: number) {
    const spot: RGB = t.motif === 'classic' ? t.accent : t.primary;
    const thin = ensure(mix(t.page, t.ink, 0.38), t.page, 3.1);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = css(spot);
    ctx.font = '700 26px ExportSans, Helvetica, Arial, sans-serif';
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '5px';
    ctx.fillText('KAKURO', MARGIN, top + 120);
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';
    ctx.fillStyle = css(t.ink);
    ctx.font = '700 96px ExportSerif, Georgia, serif';
    ctx.fillText(`Level ${input.level}`, MARGIN, top + 215);
    ctx.fillStyle = css(t.muted);
    ctx.font = 'italic 400 40px ExportSerif, Georgia, serif';
    ctx.fillText(`${input.levelName}${solved ? '  ·  Solution' : ''}`, MARGIN, top + 275);

    const size = PAGE - 2 * MARGIN, { w, h } = input.kakuro;
    const cell = size / Math.max(w, h), gw = cell * w, gh = cell * h;
    const x0 = MARGIN + (size - gw) / 2, y0 = top + 330 + (size - gh) / 2;
    const k = input.kakuro;
    // Blocks: solid ink, with a diagonal in paper colour where they carry clues.
    for (let i = 0; i < w * h; i++) {
        if (k.white[i]) continue;
        const cx = x0 + (i % w) * cell, cy = y0 + Math.floor(i / w) * cell;
        ctx.fillStyle = css(t.ink);
        ctx.fillRect(cx, cy, cell, cell);
        if (k.across[i] || k.down[i]) {
            ctx.strokeStyle = css(t.page);
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + cell, cy + cell); ctx.stroke();
        }
    }
    ctx.strokeStyle = css(thin);
    ctx.lineWidth = 2;
    for (let i = 1; i < w; i++) { ctx.beginPath(); ctx.moveTo(x0 + i * cell, y0); ctx.lineTo(x0 + i * cell, y0 + gh); ctx.stroke(); }
    for (let i = 1; i < h; i++) { ctx.beginPath(); ctx.moveTo(x0, y0 + i * cell); ctx.lineTo(x0 + gw, y0 + i * cell); ctx.stroke(); }
    ctx.strokeStyle = css(t.ink);
    ctx.lineWidth = 10;
    ctx.strokeRect(x0, y0, gw, gh);
    ctx.textBaseline = 'middle';
    for (let i = 0; i < w * h; i++) {
        const cx = x0 + (i % w) * cell, cy = y0 + Math.floor(i / w) * cell;
        if (!k.white[i]) {
            ctx.fillStyle = css(t.page);
            ctx.font = `700 ${Math.round(cell * 0.3)}px ExportSans, Helvetica, Arial, sans-serif`;
            if (k.across[i]) { ctx.textAlign = 'right'; ctx.fillText(String(k.across[i]), cx + cell * 0.9, cy + cell * 0.3); }
            if (k.down[i]) { ctx.textAlign = 'left'; ctx.fillText(String(k.down[i]), cx + cell * 0.1, cy + cell * 0.72); }
        } else if (solved && input.solution[i]) {
            ctx.fillStyle = css(spot);
            ctx.textAlign = 'center';
            ctx.font = `400 ${Math.round(cell * 0.6)}px ExportSans, Helvetica, Arial, sans-serif`;
            ctx.fillText(String(input.solution[i]), cx + cell / 2, cy + cell / 2 + 3);
        }
    }
}

async function renderCanvas(input: ExportInput, kinds: Array<'blank' | 'solved'>, t: Theme): Promise<HTMLCanvasElement> {
    await loadFonts();
    const canvas = document.createElement('canvas');
    canvas.width = PAGE;
    canvas.height = BLOCK_H * kinds.length;
    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
    ctx.fillStyle = css(t.page); // JPG has no transparency, so the paper colour is painted in
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    kinds.forEach((k, n) => drawBlock(ctx, t, input, k === 'solved', n * BLOCK_H));
    return canvas;
}

const toBlob = (canvas: HTMLCanvasElement, type: string) => new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode image'))), type, 0.95));

export async function exportBoard(input: ExportInput, kind: ExportKind, format: ExportFormat, style: ExportStyle) {
    const t = styleTheme(style);
    const name = `kakuro-level-${input.level}-${kind}${style.plain ? '-plain' : ''}`;
    if (format === 'pdf') {
        const [{ buildBoardPdf }, { fetchFonts }] = await Promise.all([import('./pdf/board'), import('./pdf/kit')]);
        const bytes = await buildBoardPdf(input, kind, t, await fetchFonts());
        downloadBlob(pdfBlob(bytes), `${name}.pdf`);
        return;
    }
    const kinds: Array<'blank' | 'solved'> = kind === 'both' ? ['blank', 'solved'] : [kind];
    const canvas = await renderCanvas(input, kinds, t);
    const mime = format === 'png' ? 'image/png' : 'image/jpeg';
    downloadBlob(await toBlob(canvas, mime), `${name}.${format}`);
}
