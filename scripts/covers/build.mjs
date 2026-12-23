// Рендер обложек из covers.mjs → public/covers/<id>-480.webp и -1120.webp. Около минуты на кадр (Apple M1).
// Usage: node scripts/covers/build.mjs [id ...]          без id — только те, которых ещё нет
//        node scripts/covers/build.mjs --draft [id ...]  быстрый черновик в $TMPDIR/kvestovichok-covers/<id>.jpg
//        node scripts/covers/build.mjs --cards [id ...]  только листы, без рендера (проверить тексты)
// Нужны Blender (/opt/homebrew/bin/blender или BLENDER_PATH), Chrome и swiftc (macOS).
import { execFile, spawn } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { access, mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { screenshot } from '../lib/chrome.mjs';
import { COVERS } from './covers.mjs';

const run = promisify(execFile);
// sharp приходит вместе с astro
const sharp = createRequire(realpathSync('node_modules/astro/package.json'))('sharp');
const BLENDER = process.env.BLENDER_PATH ?? '/opt/homebrew/bin/blender';
const OUT = resolve('public/covers');
const WIDTHS = [480, 1120];
const TMP = join(tmpdir(), 'kvestovichok-covers');
const args = process.argv.slice(2);
const isCardsOnly = args.includes('--cards');
// черновик: мелко и быстро, только во временную папку
const isDraft = args.includes('--draft');
const exists = (path) =>
    access(path).then(
        () => true,
        () => false,
    );
const ids = args.filter((arg) => !arg.startsWith('--'));

if (!ids.length) {
    for (const id of Object.keys(COVERS)) {
        if (!(await exists(join(OUT, `${id}-480.webp`)))) {
            ids.push(id);
        }
    }
}

const unknown = ids.filter((id) => !COVERS[id]);

if (unknown.length) {
    console.error(`Нет в covers.mjs: ${unknown.join(', ')}`);
    process.exit(1);
}

await mkdir(TMP, { recursive: true });
await mkdir(OUT, { recursive: true });

// размеры листа в сантиметрах
const KINDS = {
    slip: { w: 16, h: 11, css: 'justify-content:center;padding:60px 80px' },
    strip: { w: 19, h: 6.4, css: 'justify-content:center;padding:30px 70px;font-size:74px' },
    letter: { w: 15, h: 19.5, css: "font:700 96px/1.16 Caveat;color:#1f3a8a;padding:90px 90px;background:#fdf8ec" },
};
const caveat = (subset) => resolve(`node_modules/@fontsource/caveat/files/caveat-${subset}-700-normal.woff2`);

async function drawCard(card, path) {
    const kind = KINDS[card.kind];
    const width = 1200;
    const height = Math.round((width * kind.h) / kind.w);
    const html = `<!doctype html><meta charset="utf-8"><style>
        @font-face{font-family:Caveat;font-weight:700;src:url('file://${caveat('cyrillic')}');unicode-range:U+0400-04FF}
        @font-face{font-family:Caveat;font-weight:700;src:url('file://${caveat('latin')}');unicode-range:U+0000-00FF,U+2000-206F}
        *{box-sizing:border-box;margin:0}
        body{width:${width}px;height:${height}px;overflow:hidden;display:flex;flex-direction:column;gap:34px;background:#fff;color:#20242b;font:88px/1.22 Georgia;${kind.css}}
        header{font:700 48px/1 Georgia;color:#c8401b;display:flex;align-items:center;gap:22px}
        header b{display:grid;place-items:center;width:92px;height:92px;border:5px solid;border-radius:50%;font-size:50px;font-variant-numeric:lining-nums}
        .code{font:700 104px/1.25 'PT Mono',Menlo;white-space:nowrap} .big{font:700 130px/1.1 Georgia}
        .small{font-size:52px;color:#5c626c} .hand{font:700 150px/1 Caveat;color:#1f3a8a}
        </style><body>${card.html}</body>`;
    const htmlPath = path.replace(/png$/, 'html');
    await writeFile(htmlPath, html);
    await screenshot(htmlPath, path, width, height);

    return { w: kind.w, h: kind.h };
}

const pdfTool = join(TMP, 'pdf2png');

async function pdfPages(slug) {
    if (!(await exists(pdfTool))) {
        await run('swiftc', ['-O', resolve('scripts/covers/pdf2png.swift'), '-o', pdfTool]);
    }

    await run(pdfTool, [resolve(`products-pdf/${slug}.pdf`), join(TMP, slug)]);
}

// части листа A4 в миллиметрах: x, y, ширина, высота
const CROPS = {
    top: [8, 8, 194, 138.5],
    bottom: [8, 150.5, 194, 138.5],
    letter: [8, 62, 194, 176],
    day1: [11, 11, 93, 136],
    day2: [106, 11, 93, 136],
};

async function cropPage(spec, path) {
    const [slug, page, part] = spec.split(':');
    const mm = 1240 / 210;
    const [x, y, w, h] = CROPS[part] ?? [0, 0, 210, 296];
    await sharp(join(TMP, `${slug}-${page}.png`))
        .extract({ left: Math.round(x * mm), top: Math.round(y * mm), width: Math.round(w * mm), height: Math.round(h * mm) })
        .png()
        .toFile(path);

    return { w: w / 10, h: h / 10 };
}

// Раскладки: место каждого листа на столе (см, градусы), последний — сверху
const LAYOUTS = {
    fan: [
        { x: 10, y: 4.8, r: -12 },
        { x: -11, y: 3.6, r: 10 },
        { x: 0, y: -4.6, r: -3 },
    ],
    letter: [
        { x: 13, y: 7, r: -10 },
        { x: 10, y: -3, r: 7 },
        { x: -9, y: -0.5, r: 5 },
    ],
    strips: [
        { x: 5, y: 9.5, r: 7 },
        { x: -7, y: 4, r: -8 },
        { x: 3, y: -1.5, r: 4 },
        { x: -4, y: -8, r: -4 },
    ],
};

const cardSpecs = ids.flatMap((id) => COVERS[id].cards.map((card, i) => ({ id, card, i })));

for (const slug of new Set(cardSpecs.filter(({ card }) => card.page).map(({ card }) => card.page.split(':')[0]))) {
    await pdfPages(slug);
}

const sizes = {};
const queue = [...cardSpecs];

await Promise.all(
    Array.from({ length: 4 }, async () => {
        for (let task = queue.shift(); task; task = queue.shift()) {
            const path = join(TMP, `card-${task.id}-${task.i}.png`);
            sizes[path] = task.card.page ? await cropPage(task.card.page, path) : await drawCard(task.card, path);
        }
    }),
);

console.log(`Листы: ${TMP}/card-*.png`);

if (isCardsOnly) {
    process.exit(0);
}

const jobs = ids.map((id) => {
    const { cards, layout, ...scene } = COVERS[id];
    const places = layout ? LAYOUTS[layout].slice(-cards.length) : [];

    return {
        dist: 52,
        samples: 64,
        ...scene,
        ...(isDraft && { samples: 24, width: 640, height: 400 }),
        id,
        out: join(TMP, `${id}.jpg`),
        cards: cards.map((_, i) => {
            const img = join(TMP, `card-${id}-${i}.png`);

            return { img, ...sizes[img], ...places[i] };
        }),
    };
});
const jobsPath = join(TMP, 'jobs.json');
await writeFile(jobsPath, JSON.stringify(jobs));

async function save(id) {
    if (isDraft) {
        return;
    }

    await Promise.all(
        WIDTHS.map((width) =>
            sharp(join(TMP, `${id}.jpg`))
                .resize(width)
                .webp({ quality: 76 })
                .toFile(join(OUT, `${id}-${width}.webp`)),
        ),
    );
    console.log(`✓ ${id}`);
}

const blender = spawn(BLENDER, ['-b', '--factory-startup', '-P', resolve('scripts/covers/scene.py'), '--', jobsPath]);
const done = new Set();
const saved = [];
let log = '';

const onData = (chunk) => {
    log = (log + chunk).slice(-4000);

    for (const [, id] of String(chunk).matchAll(/^DONE (\S+)/gm)) {
        done.add(id);
        saved.push(save(id));
    }
};
blender.stdout.on('data', onData);
blender.stderr.on('data', onData);
await new Promise((finish) => blender.on('close', finish));
await Promise.all(saved);

const missing = ids.filter((id) => !done.has(id));

if (missing.length) {
    console.error(`✗ Не отрисованы: ${missing.join(', ')}\n${log}`);
    process.exit(1);
}
