// Варианты знака-лиса: node research/design/foxes.mjs → research/design/foxes.png (крупно и в размере аватара)
import { rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { screenshot } from '../../scripts/lib/chrome.mjs';

const O = '#e4622a', D = '#1e2227', W = '#fff4e6', DO = '#c04a18';
// голова в поле 200×200: круглые щёки, белая маска, уши
const head = (eyes) => `
<path d="M42 92C34 60 36 34 46 22C62 28 78 42 86 58ZM158 92C166 60 164 34 154 22C138 28 122 42 114 58Z" fill="${O}"/>
<path d="M51 70C47 54 48 44 52 37C61 42 69 50 74 59ZM149 70C153 54 152 44 148 37C139 42 131 50 126 59Z" fill="${D}"/>
<path d="M100 48C140 48 164 74 170 108C160 136 128 168 100 172C72 168 40 136 30 108C36 74 60 48 100 48Z" fill="${O}"/>
<path d="M30 108C52 100 78 106 90 130C94 138 97 146 100 146C103 146 106 138 110 130C122 106 148 100 170 108C160 136 128 168 100 172C72 168 40 136 30 108Z" fill="${W}"/>
<ellipse cx="100" cy="147" rx="11" ry="8.5" fill="${D}"/>${eyes}`;
const open = `<ellipse cx="73" cy="101" rx="7" ry="9" fill="${D}"/><ellipse cx="127" cy="101" rx="7" ry="9" fill="${D}"/><circle cx="75.500" cy="97.500" r="2.500" fill="#fff"/><circle cx="129.500" cy="97.500" r="2.500" fill="#fff"/>`;
const wink = `<ellipse cx="73" cy="101" rx="7" ry="9" fill="${D}"/><circle cx="75.500" cy="97.500" r="2.500" fill="#fff"/><path d="M117 103Q127 93 137 103" fill="none" stroke="${D}" stroke-width="5" stroke-linecap="round"/>`;

const FOXES = {
    'А. Подмигивает': ['#dfe9e4', head(wink)],
    'Б. С запиской': ['#f2d9a8', `<g transform="translate(0 -14)">${head(open)}</g>
        <g transform="translate(0 8) rotate(-3 100 160)"><rect x="26" y="128" width="148" height="130" rx="4" fill="#fffdf7"/><path d="M26 128h148" stroke="#e5dcc6" stroke-width="3"/>
        <path d="M84 152Q84 139 100 139Q116 139 116 152Q116 161 100 166V172" fill="none" stroke="${O}" stroke-width="8" stroke-linecap="round"/><circle cx="100" cy="186" r="5" fill="${O}"/></g>
        <ellipse cx="46" cy="138" rx="14" ry="10" fill="${D}"/><ellipse cx="154" cy="134" rx="14" ry="10" fill="${D}"/>`],
    'В. С лупой': ['#cfe0ea', `${head(`<ellipse cx="73" cy="101" rx="7" ry="9" fill="${D}"/><circle cx="75.500" cy="97.500" r="2.500" fill="#fff"/>`)}
        <path d="M150 128L176 160" stroke="${D}" stroke-width="13" stroke-linecap="round"/><circle cx="129" cy="102" r="31" fill="#fff" stroke="${D}" stroke-width="8"/>
        <ellipse cx="128" cy="103" rx="13" ry="16" fill="${D}"/><circle cx="133" cy="96" r="4.500" fill="#fff"/>`],
    'Г. Хвост-вопрос': ['#fff', `<path d="M112 176C164 172 184 134 160 108C144 92 146 76 158 66C172 54 168 32 146 30C128 28 116 38 116 52" fill="none" stroke="${O}" stroke-width="25" stroke-linecap="round"/>
        <path d="M117 44C120 34 131 28 146 30" fill="none" stroke="${W}" stroke-width="25" stroke-linecap="round"/><path d="M116 53V52" stroke="${W}" stroke-width="25" stroke-linecap="round"/>
        <path d="M44 186C40 150 50 122 74 118C104 122 124 150 122 186Z" fill="${O}"/><path d="M60 186C56 158 64 136 76 134C90 138 96 160 94 186Z" fill="${W}"/>
        <g transform="translate(4 32) scale(.7)">${head(open)}</g>`],
};
const svg = (body, size) => `<svg width="${size}" height="${size}" viewBox="0 0 200 200">${body}</svg>`;
const cells = Object.entries(FOXES).map(([name, [bg, body]]) => `<div><h2>${name}</h2><p class="big" style="background:${bg}">${svg(body, 330)}</p>
<p class="row"><i style="background:${bg};width:96px;height:96px">${svg(body, 76)}</i><i style="background:${bg};width:44px;height:44px">${svg(body, 35)}</i><b>${svg(body, 36)} Квестовичок</b></p></div>`).join('');
const path = resolve('research/design/foxes.html');
await writeFile(path, `<!doctype html><meta charset="utf-8"><style>*{margin:0;box-sizing:border-box}body{background:#fff;display:flex;gap:30px;padding:30px;font-family:Georgia}.big{width:400px;height:400px;border-radius:50%;display:grid;place-items:center;border:1px solid #ddd;overflow:hidden}h2{margin-bottom:16px}.row{display:flex;align-items:center;gap:18px;margin-top:24px}i{border-radius:50%;display:grid;place-items:center;border:1px solid #ddd;overflow:hidden}b{display:flex;align-items:center;gap:8px;font-size:24px}</style>${cells}`);
await screenshot(path, resolve('research/design/foxes.png'), 1750, 620);
await rm(path);
