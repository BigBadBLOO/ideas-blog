// Объёмные («игрушечные») версии 3 талисманов: градиенты-материалы, блики, мягкие тени.
// Usage: node research/design/mascots-3d.mjs → research/design/mascots-3d.png
import { execFile } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// Материалы: свет сверху слева, тень снизу справа
const mat = (id, light, base, dark, cx = '35%', cy = '28%') =>
    `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="80%"><stop offset="0" stop-color="${light}"/><stop offset=".55" stop-color="${base}"/><stop offset="1" stop-color="${dark}"/></radialGradient>`;

const DEFS = `
${mat('orange', '#ffb27a', '#ff7a35', '#c84a12')}
${mat('orangeDeep', '#ff9a5c', '#e8601f', '#a83a0a')}
${mat('white', '#ffffff', '#f6f1ea', '#d9cfc3')}
${mat('ink', '#6a5646', '#2e2219', '#120c08')}
${mat('grey', '#c5c9d1', '#959aa4', '#5f646e')}
${mat('greyLight', '#ffffff', '#e6e8ec', '#b9bdc6')}
${mat('teal', '#5bb3cf', '#2a86a6', '#155a72')}
${mat('brown', '#b98a5c', '#8a6038', '#583a1e')}
${mat('glass', '#ffffff', '#cdeeff', '#8cc8ea', '30%', '25%')}
${mat('paper', '#ffffff', '#fbf7f0', '#e2d8ca')}
${mat('seal', '#ff9b6b', '#e6531c', '#a8340a')}
${mat('irisAmber', '#ffd58a', '#c27a1e', '#6b3c08', '40%', '35%')}
${mat('irisBrown', '#a67b5b', '#5a3a22', '#24160b', '40%', '35%')}
<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="softer" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter>
<filter id="drop" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#3a2410" flood-opacity=".28"/></filter>
`;

// Глаз-бусина: белок, радужка, зрачок, два блика
const eye = (x, y, r, iris, lookX = 1.5, lookY = 1) => `
  <ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.08}" fill="url(#white)"/>
  <circle cx="${x + lookX}" cy="${y + lookY}" r="${r * 0.68}" fill="url(#${iris})"/>
  <circle cx="${x + lookX}" cy="${y + lookY}" r="${r * 0.36}" fill="#140d08"/>
  <ellipse cx="${x + lookX - r * 0.28}" cy="${y + lookY - r * 0.32}" rx="${r * 0.22}" ry="${r * 0.18}" fill="#fff"/>
  <circle cx="${x + lookX + r * 0.25}" cy="${y + lookY + r * 0.25}" r="${r * 0.09}" fill="#fff" opacity=".8"/>`;

// Блик на объёме
const shine = (cx, cy, rx, ry, o = 0.45) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${o}" filter="url(#soft)"/>`;
const ground = `<ellipse cx="100" cy="228" rx="54" ry="8" fill="#3a2410" opacity=".22" filter="url(#softer)"/>`;

const fox = `<g id="fox3d" filter="url(#drop)">
  ${ground}
  <path d="M126 200 C 176 206, 198 158, 178 114 C 172 138, 160 160, 130 170 Z" fill="url(#orange)"/>
  <path d="M178 114 C 188 130, 188 148, 181 158 C 169 151, 167 132, 178 114 Z" fill="url(#white)"/>
  <ellipse cx="100" cy="180" rx="37" ry="42" fill="url(#orange)"/>
  ${shine(86, 160, 12, 16, 0.35)}
  <ellipse cx="100" cy="190" rx="21" ry="27" fill="url(#white)"/>
  <ellipse cx="84" cy="219" rx="14" ry="9" fill="url(#ink)"/>
  <ellipse cx="116" cy="219" rx="14" ry="9" fill="url(#ink)"/>
  ${shine(80, 215, 5, 2.5, 0.5)}${shine(112, 215, 5, 2.5, 0.5)}
  <ellipse cx="100" cy="142" rx="34" ry="8" fill="#5a2a08" opacity=".35" filter="url(#softer)"/>
  <path d="M66 136 Q100 152 134 136 L136 151 Q100 168 64 151 Z" fill="url(#teal)"/>
  <path d="M116 150 L133 188 L118 190 L105 156 Z" fill="url(#teal)"/>
  ${shine(84, 142, 10, 3, 0.5)}
  <path d="M70 166 Q50 160 47 140" stroke="url(#orangeDeep)" stroke-width="14" stroke-linecap="round" fill="none"/>
  <line x1="46" y1="132" x2="39" y2="152" stroke="url(#brown)" stroke-width="8" stroke-linecap="round"/>
  <circle cx="50" cy="113" r="20" fill="url(#glass)" stroke="url(#ink)" stroke-width="5.5"/>
  <path d="M40 104 Q45 97 54 98" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>
  <path d="M57 74 L64 20 L96 60 Z" fill="url(#orange)"/>
  <path d="M143 74 L136 20 L104 60 Z" fill="url(#orangeDeep)"/>
  <path d="M65 64 L68 33 L87 58 Z" fill="url(#ink)"/>
  <path d="M135 64 L132 33 L113 58 Z" fill="url(#ink)"/>
  <path d="M100 50 C 142 50, 160 80, 158 100 C 156 118, 132 134, 100 140 C 68 134, 44 118, 42 100 C 40 80, 58 50, 100 50 Z" fill="url(#orange)"/>
  ${shine(74, 68, 18, 9, 0.4)}
  <path d="M44 102 C 60 104, 80 112, 100 140 C 120 112, 140 104, 156 102 C 152 120, 128 136, 100 142 C 72 136, 48 120, 44 102 Z" fill="url(#white)"/>
  ${eye(80, 92, 12, 'irisAmber', 2, 1.5)}${eye(120, 92, 12, 'irisAmber', 2, 1.5)}
  <path d="M66 90 Q80 78 94 87 L94 83 Q80 73 66 85 Z" fill="url(#orangeDeep)"/>
  <path d="M106 87 Q120 82 134 89 L134 84 Q120 78 106 83 Z" fill="url(#orangeDeep)"/>
  <path d="M110 70 Q121 62 134 68" stroke="url(#ink)" stroke-width="3.6" fill="none" stroke-linecap="round"/>
  <path d="M67 76 Q79 72 91 76" stroke="url(#ink)" stroke-width="3.6" fill="none" stroke-linecap="round"/>
  <ellipse cx="100" cy="114" rx="8" ry="6" fill="url(#ink)"/>
  <ellipse cx="97" cy="112" rx="3" ry="1.6" fill="#fff" opacity=".7"/>
  <path d="M92 124 Q102 130 112 120" stroke="#3a2418" stroke-width="2.8" fill="none" stroke-linecap="round"/>
  <ellipse cx="68" cy="112" rx="7" ry="4" fill="#ff8a8a" opacity=".35" filter="url(#softer)"/>
  <ellipse cx="132" cy="112" rx="7" ry="4" fill="#ff8a8a" opacity=".35" filter="url(#softer)"/>
</g>`;

const raccoon = `<g id="raccoon3d" filter="url(#drop)">
  ${ground}
  <path d="M126 196 C 176 202, 196 156, 172 118 C 168 146, 152 164, 128 168 Z" fill="url(#grey)"/>
  <path d="M148 184 L163 170" stroke="url(#ink)" stroke-width="8" stroke-linecap="round"/>
  <path d="M163 161 L177 150" stroke="url(#ink)" stroke-width="8" stroke-linecap="round"/>
  <path d="M170 136 L181 131" stroke="url(#ink)" stroke-width="7" stroke-linecap="round"/>
  <ellipse cx="100" cy="180" rx="37" ry="42" fill="url(#grey)"/>
  <ellipse cx="100" cy="190" rx="21" ry="27" fill="url(#greyLight)"/>
  <ellipse cx="84" cy="219" rx="14" ry="9" fill="url(#ink)"/>
  <ellipse cx="116" cy="219" rx="14" ry="9" fill="url(#ink)"/>
  <ellipse cx="100" cy="142" rx="34" ry="8" fill="#1a1a22" opacity=".35" filter="url(#softer)"/>
  <path d="M66 136 Q100 152 134 136 L136 151 Q100 168 64 151 Z" fill="url(#orange)"/>
  <path d="M80 150 L69 188 L84 190 L93 156 Z" fill="url(#orange)"/>
  ${shine(110, 142, 10, 3, 0.5)}
  <g transform="rotate(-8 101 176)" filter="url(#drop)">
    <rect x="76" y="159" width="50" height="34" rx="4" fill="url(#paper)"/>
    <path d="M78 162 L101 180 L124 160" stroke="#b9ab98" stroke-width="2.5" fill="none"/>
  </g>
  <circle cx="102" cy="180" r="7" fill="url(#seal)"/>
  <ellipse cx="100" cy="177.5" rx="2.5" ry="1.5" fill="#fff" opacity=".7"/>
  <ellipse cx="77" cy="181" rx="9" ry="8" fill="url(#grey)"/>
  <ellipse cx="126" cy="172" rx="9" ry="8" fill="url(#grey)"/>
  <circle cx="63" cy="56" r="17" fill="url(#grey)"/>
  <circle cx="137" cy="56" r="17" fill="url(#grey)"/>
  <circle cx="63" cy="57" r="9" fill="url(#ink)"/>
  <circle cx="137" cy="57" r="9" fill="url(#ink)"/>
  <path d="M100 48 C 144 48, 160 78, 158 100 C 156 122, 130 138, 100 140 C 70 138, 44 122, 42 100 C 40 78, 56 48, 100 48 Z" fill="url(#grey)"/>
  ${shine(76, 64, 18, 8, 0.45)}
  <path d="M100 98 C 121 98, 134 112, 130 125 C 121 138, 79 138, 70 125 C 66 112, 79 98, 100 98 Z" fill="url(#greyLight)"/>
  <path d="M60 78 Q80 64 97 75" stroke="url(#greyLight)" stroke-width="8" fill="none" stroke-linecap="round"/>
  <path d="M103 75 Q120 64 140 78" stroke="url(#greyLight)" stroke-width="8" fill="none" stroke-linecap="round"/>
  <path d="M46 96 C 56 77, 84 77, 98 91 L100 93 L102 91 C 116 77, 144 77, 154 96 C 142 110, 118 110, 102 101 L100 99 L98 101 C 82 110, 58 110, 46 96 Z" fill="url(#ink)"/>
  ${eye(82, 92, 9.5, 'irisBrown', 2.5, 0.5)}${eye(118, 92, 9.5, 'irisBrown', 2.5, 0.5)}
  <ellipse cx="100" cy="111" rx="8" ry="6" fill="url(#ink)"/>
  <ellipse cx="97" cy="109" rx="3" ry="1.6" fill="#fff" opacity=".7"/>
  <path d="M100 116 L100 121 M100 121 Q92 127 86 121 M100 121 Q110 128 117 118" stroke="#2a2a30" stroke-width="2.6" fill="none" stroke-linecap="round"/>
</g>`;

const key = `<g id="key3d" filter="url(#drop)">
  ${ground}
  <path d="M94 196 L90 214" stroke="url(#ink)" stroke-width="6" stroke-linecap="round"/>
  <path d="M106 196 L110 214" stroke="url(#ink)" stroke-width="6" stroke-linecap="round"/>
  <ellipse cx="85" cy="218" rx="12" ry="7" fill="url(#ink)"/>
  <ellipse cx="115" cy="218" rx="12" ry="7" fill="url(#ink)"/>
  <rect x="87" y="126" width="26" height="74" rx="9" fill="url(#orange)"/>
  ${shine(94, 160, 3, 22, 0.5)}
  <rect x="112" y="165" width="22" height="11" rx="4" fill="url(#orangeDeep)"/>
  <rect x="112" y="182" width="15" height="11" rx="4" fill="url(#orangeDeep)"/>
  <path d="M88 146 Q66 148 58 130" stroke="url(#ink)" stroke-width="6" stroke-linecap="round" fill="none"/>
  <line x1="56" y1="124" x2="49" y2="140" stroke="url(#brown)" stroke-width="7" stroke-linecap="round"/>
  <circle cx="58" cy="106" r="18" fill="url(#glass)" stroke="url(#ink)" stroke-width="5.5"/>
  <path d="M49 98 Q54 92 62 93" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>
  <path d="M112 142 Q134 136 140 116" stroke="url(#ink)" stroke-width="6" stroke-linecap="round" fill="none"/>
  <circle cx="141" cy="112" r="7" fill="url(#ink)"/>
  <circle cx="100" cy="92" r="45" fill="url(#orange)"/>
  ${shine(80, 70, 16, 10, 0.45)}
  <circle cx="100" cy="109" r="14" fill="#7a2c08" opacity=".9"/>
  <circle cx="100" cy="110" r="12" fill="#fff8ee"/>
  <path d="M58 62 Q100 43 142 62 L136 71 Q100 56 64 71 Z" fill="url(#brown)"/>
  <path d="M70 62 Q72 32 100 28 Q128 32 130 62 Q100 52 70 62 Z" fill="url(#brown)"/>
  ${shine(88, 40, 9, 5, 0.4)}
  <path d="M71 56 Q100 48 129 56 L129 62 Q100 54 71 62 Z" fill="url(#ink)"/>
  ${eye(84, 84, 10, 'irisBrown', 2, 1.5)}${eye(116, 84, 10, 'irisBrown', 2, 1.5)}
  <path d="M73 79 Q84 73 95 78" stroke="url(#orangeDeep)" stroke-width="7" stroke-linecap="round" fill="none"/>
  <path d="M107 71 Q117 64 127 70" stroke="url(#ink)" stroke-width="3.4" stroke-linecap="round" fill="none"/>
  <path d="M89 129 Q101 135 113 127" stroke="#3a2418" stroke-width="2.8" fill="none" stroke-linecap="round"/>
</g>`;

const CHARACTERS = [
    { id: 'fox3d', name: 'Лис-сыщик', bg: 'linear-gradient(160deg,#fff4ea,#ffe1cc)', avatar: '40 14 120 120' },
    { id: 'raccoon3d', name: 'Енот-шифровальщик', bg: 'linear-gradient(160deg,#f4f5f8,#dfe3ea)', avatar: '40 22 120 120' },
    { id: 'key3d', name: 'Ключик', bg: 'linear-gradient(160deg,#fffaf2,#ffe9d6)', avatar: '48 22 104 104' },
];

const cards = CHARACTERS.map(
    (c) => `<div class="card" style="background:${c.bg}">
    <svg class="big" viewBox="0 0 200 240"><use href="#${c.id}"/></svg>
    <div class="row">
      <div class="avatar"><svg viewBox="${c.avatar}"><use href="#${c.id}"/></svg></div>
      <div class="tg"><svg viewBox="${c.avatar}"><use href="#${c.id}"/></svg><span><b>Квестовичок</b><i>бот · пришлю квест в PDF</i></span></div>
    </div>
    <h2>${c.name}</h2>
  </div>`,
).join('');

const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700;800&display=block">
<style>
body { margin:0; padding:36px; background:#e9e4dc; font-family:Rubik, system-ui; color:#2b2118; }
h1 { margin:0 0 6px; font-size:30px; font-weight:800; }
.sub { margin:0 0 26px; color:#6b5d50; font-size:17px; }
.grid { display:grid; grid-template-columns: repeat(3, 1fr); gap:26px; }
.card { border-radius:28px; padding:22px 24px 20px; box-shadow: 0 10px 30px rgba(0,0,0,.08); }
.big { width:100%; height:360px; display:block; }
.row { display:flex; align-items:center; gap:16px; margin:8px 0 6px; }
.avatar { width:80px; height:80px; border-radius:50%; background:radial-gradient(circle at 35% 30%, #fff, #ffe6d3); overflow:hidden; flex:none; box-shadow: inset 0 0 0 3px #ff6b2c, 0 4px 10px rgba(0,0,0,.1); }
.avatar svg, .tg svg { width:100%; height:100%; display:block; }
.tg { display:flex; align-items:center; gap:10px; background:#fff; border-radius:14px; padding:8px 12px 8px 8px; flex:1; }
.tg svg { width:42px; height:42px; border-radius:50%; background:#fff1e6; flex:none; }
.tg span { display:flex; flex-direction:column; font-size:14px; line-height:1.2; }
.tg i { font-style:normal; color:#7a8a99; font-size:12px; }
h2 { margin:10px 0 0; font-size:24px; font-weight:800; }
</style></head><body>
<svg width="0" height="0" style="position:absolute"><defs>${DEFS}${fox}${raccoon}${key}</defs></svg>
<h1>Талисман «Квестовичок»: объёмная версия</h1>
<p class="sub">Свет сверху слева, блестящие глаза-бусины, мягкие тени и блики — как у игрушки.</p>
<div class="grid">${cards}</div>
</body></html>`;

const htmlPath = resolve('research/design/mascots-3d.html');
await writeFile(htmlPath, html);
await run(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=2',
    '--virtual-time-budget=6000',
    '--window-size=1320,700',
    `--screenshot=${resolve('research/design/mascots-3d.png')}`,
    `file://${htmlPath}`,
]);
console.log('✓ research/design/mascots-3d.png');
