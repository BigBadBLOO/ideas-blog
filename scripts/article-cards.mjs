// Карточки-картинки к статье «Квест для детей 4–6 лет»: node scripts/article-cards.mjs
// → public/cards/<slug>/<n>.svg (в тексте статьи) и list.png (все карточки на листе A4, для печати)
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { screenshot } from './lib/chrome.mjs';
import { getPlaceIcon } from './lib/icons.mjs';

const SLUG = 'kvest-dlya-detej-4-6-let';
const DIR = `public/cards/${SLUG}`;
const W = 800;
const H = 420;

const at = (x, y, w, body, viewBox = '0 0 100 100', h = w) =>
    `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${viewBox}">${body}</svg>`;
const place = (key, x, y, w) =>
    getPlaceIcon(key).replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${w * 0.7}" color="#1e2227" `);

// рисунки в поле 100×100
const bear = `<circle cx="24" cy="26" r="13"/><circle cx="76" cy="26" r="13"/><circle cx="50" cy="54" r="36" fill="#fff"/><ellipse cx="50" cy="67" rx="14" ry="11"/><path d="M45 62h10l-5 5z" fill="#1e2227"/><circle cx="37" cy="47" r="2" fill="#1e2227"/><circle cx="63" cy="47" r="2" fill="#1e2227"/>`;
const hare = `<path d="M36 40Q22 4 36 4Q48 4 46 38M64 40Q78 4 64 4Q52 4 54 38"/><circle cx="50" cy="64" r="29" fill="#fff"/><circle cx="40" cy="59" r="2" fill="#1e2227"/><circle cx="60" cy="59" r="2" fill="#1e2227"/><path d="M46 69h8l-4 4zM50 73v7"/>`;
const heron = `<path d="M34 16Q48 6 50 22Q50 38 40 46Q36 62 58 62Q78 62 88 48Q66 46 50 40"/><path d="M34 16L8 24L36 25"/><circle cx="41" cy="18" r="1.5" fill="#1e2227"/><path d="M58 62V96H48M66 61L76 74L64 78"/>`;
const apple = `<path d="M50 32Q30 18 18 38Q10 62 34 88Q44 94 50 88Q56 94 66 88Q90 62 82 38Q70 18 50 32Z"/><path d="M50 32Q50 18 58 8M58 20Q70 8 80 14Q72 26 58 20"/>`;
const banana = `<path d="M22 14Q18 70 78 84Q88 84 88 76Q44 62 34 12Z"/><path d="M22 14L22 6H32L34 12"/>`;
const carrot = `<path d="M34 34Q50 22 66 34Q66 62 50 94Q34 62 34 34Z"/><path d="M50 28V6M44 29Q32 18 34 8M56 29Q68 18 66 8M36 50H48M64 62H53"/>`;
const ball = `<circle cx="50" cy="50" r="40"/><path d="M10 50Q50 28 90 50M50 10Q28 50 50 90M50 10Q72 50 50 90"/>`;
const spoon = `<ellipse cx="50" cy="26" rx="16" ry="21"/><path d="M50 47V94"/>`;
const cube = `<path d="M14 34L50 16L86 34V74L50 92L14 74ZM14 34L50 52L86 34M50 52V92"/>`;
const sock = `<path d="M36 8H66V50Q68 62 82 68Q94 76 86 88Q80 94 66 90L42 78Q34 72 36 58ZM36 22H66"/>`;
const paw = `<ellipse cx="50" cy="66" rx="24" ry="19" fill="#1e2227"/><circle cx="20" cy="42" r="9" fill="#1e2227"/><circle cx="40" cy="26" r="9" fill="#1e2227"/><circle cx="62" cy="26" r="9" fill="#1e2227"/><circle cx="81" cy="42" r="9" fill="#1e2227"/>`;
const slippers = `<path d="M12 60Q8 14 28 14Q48 14 44 60Q42 92 28 92Q14 92 12 60ZM56 60Q52 14 72 14Q92 14 88 60Q86 92 72 92Q58 92 56 60ZM10 50Q28 40 46 50M54 50Q72 40 90 50"/>`;
const note = `<path d="M34 78V20L78 10V68M34 34L78 24"/><ellipse cx="24" cy="80" rx="11" ry="8" fill="#1e2227"/><ellipse cx="68" cy="70" rx="11" ry="8" fill="#1e2227"/>`;

const dots = (count, y) => Array.from({ length: count }, (_, i) => `<circle cx="${330 + i * 62}" cy="${y}" r="17" fill="#c8401b" stroke="none"/>`).join('');
const track = [[60, 290, 60], [170, 210, 75], [280, 265, 80], [385, 175, 85]]
    .map(([x, y, angle]) => `<g transform="rotate(${angle} ${x + 35} ${y + 35})">${at(x, y, 70, paw)}</g>`)
    .join('');

const CARDS = [
    place('подушк', 180, 56, 440),
    `${track}${at(540, 90, 200, slippers)}`,
    `${place('диван', 20, 120, 240)}${place('холодильник', 280, 120, 240)}${place('шкаф', 540, 120, 240)}`,
    `${place('диван', 160, 42, 480)}<path d="M400 20V400M120 210H680" stroke="#c8401b" stroke-width="4" stroke-dasharray="14 12"/>`,
    `${at(110, 22, 110, hare)}${dots(3, 80)}${at(110, 150, 110, bear)}${dots(4, 210)}${at(110, 284, 110, heron)}${dots(5, 340)}`,
    [apple, banana, ball, carrot].map((item, i) => at(40 + i * 190, 130, 150, item)).join(''),
    `<g stroke="#c8401b" stroke-width="6"><path d="M150 75C330 75 270 345 440 345S520 345 610 345"/><path d="M150 210C260 210 250 330 350 250S430 75 610 75"/><path d="M150 345C240 345 260 100 380 130S480 210 610 210"/></g>
     ${at(40, 25, 100, hare)}${at(40, 160, 100, bear)}${at(40, 295, 100, heron)}${place('стол', 630, 22, 150)}${place('окн', 630, 157, 150)}${place('холодильник', 630, 292, 150)}`,
    `${[[40, 280], [160, 210], [290, 280], [410, 200]].map(([x, y]) => `<ellipse cx="${x + 50}" cy="${y + 40}" rx="52" ry="30"/>`).join('')}${place('ванн', 510, 80, 270)}`,
    `${at(40, 135, 150, spoon)}${at(230, 135, 150, cube)}${at(420, 135, 150, sock)}${place('книг', 580, 140, 200)}`,
    `${at(130, 90, 240, bear)}${at(430, 60, 130, note)}${at(570, 150, 100, note)}`,
];

const svg = (body, extra = '') =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" ${extra}fill="none" stroke="#1e2227" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

await mkdir(DIR, { recursive: true });

for (const [i, body] of CARDS.entries()) {
    const frame = `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="14" fill="#fff" stroke="#b9bdb9" stroke-width="3"/>`;
    await writeFile(`${DIR}/${i + 1}.svg`, svg(frame + body, `width="${W}" height="${H}" `));
}

const sheet = `<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box;margin:0}body{width:1240px;height:1754px;padding:50px;background:#fff;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(5,1fr)}
div{border:2px dashed #9a9f9a;margin:-1px;padding:14px;position:relative;display:grid;place-items:center}b{position:absolute;left:14px;top:10px;font:700 26px Georgia;color:#c8401b}svg:not(svg svg){width:100%}</style>
${CARDS.map((body, i) => `<div><b>${i + 1}</b>${svg(body)}</div>`).join('')}`;
const htmlPath = resolve(`${DIR}/sheet.html`);
await writeFile(htmlPath, sheet);
await screenshot(htmlPath, resolve(`${DIR}/list.png`), 1240, 1754);
await rm(htmlPath);
console.log(`✓ ${DIR}`);
