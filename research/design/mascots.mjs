// Эскизы талисмана «Квестовичок»: 3 своих персонажа (не лицензионные) — крупно и аватаром.
// Usage: node research/design/mascots.mjs → research/design/mascots.png
import { execFile } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const INK = '#2b2118';
const ORANGE = '#ff6b2c';
const ORANGE_DARK = '#d9531a';
const CREAM = '#fff8ee';

// 1. Лис-сыщик: хитрый прищур, приподнятая бровь, лупа, шарф
const fox = `
<g id="fox">
  <!-- хвост -->
  <path d="M128 200 C 175 205, 196 160, 178 118 C 172 140, 160 160, 132 170 Z" fill="${ORANGE}"/>
  <path d="M178 118 C 186 132, 186 146, 180 156 C 170 150, 168 134, 178 118 Z" fill="#fff"/>
  <!-- тело -->
  <ellipse cx="100" cy="178" rx="36" ry="42" fill="${ORANGE}"/>
  <ellipse cx="100" cy="188" rx="21" ry="28" fill="#fff"/>
  <ellipse cx="84" cy="219" rx="13" ry="8" fill="${INK}"/>
  <ellipse cx="116" cy="219" rx="13" ry="8" fill="${INK}"/>
  <!-- шарф -->
  <path d="M68 138 Q100 152 132 138 L134 150 Q100 166 66 150 Z" fill="#1f6f8b"/>
  <path d="M116 150 L132 186 L118 188 L106 156 Z" fill="#1f6f8b"/>
  <path d="M120 170 L128 186" stroke="#fff" stroke-width="2" opacity=".5"/>
  <!-- рука с лупой -->
  <path d="M70 165 Q52 160 48 140" stroke="${ORANGE}" stroke-width="13" stroke-linecap="round" fill="none"/>
  <line x1="46" y1="132" x2="40" y2="150" stroke="#6b4a2b" stroke-width="7" stroke-linecap="round"/>
  <circle cx="50" cy="114" r="19" fill="#d8f0ff" stroke="${INK}" stroke-width="5"/>
  <path d="M41 106 Q46 100 54 101" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>
  <!-- уши -->
  <path d="M58 72 L66 24 L94 60 Z" fill="${ORANGE}"/>
  <path d="M142 72 L134 24 L106 60 Z" fill="${ORANGE}"/>
  <path d="M66 64 L69 36 L86 58 Z" fill="${INK}"/>
  <path d="M134 64 L131 36 L114 58 Z" fill="${INK}"/>
  <!-- голова -->
  <path d="M100 52 C 140 52, 158 80, 156 100 C 154 116, 132 132, 100 138 C 68 132, 46 116, 44 100 C 42 80, 60 52, 100 52 Z" fill="${ORANGE}"/>
  <path d="M46 102 C 60 104, 80 112, 100 138 C 120 112, 140 104, 154 102 C 150 118, 128 134, 100 140 C 72 134, 50 118, 46 102 Z" fill="#fff"/>
  <!-- глаза: прищур -->
  <ellipse cx="80" cy="92" rx="11" ry="10" fill="#fff"/>
  <ellipse cx="120" cy="92" rx="11" ry="10" fill="#fff"/>
  <circle cx="83" cy="94" r="5.5" fill="${INK}"/>
  <circle cx="123" cy="94" r="5.5" fill="${INK}"/>
  <circle cx="85" cy="92" r="1.8" fill="#fff"/>
  <circle cx="125" cy="92" r="1.8" fill="#fff"/>
  <path d="M68 90 Q80 80 92 88 L92 84 Q80 76 68 86 Z" fill="${ORANGE_DARK}"/>
  <path d="M108 88 Q120 84 132 90 L132 86 Q120 80 108 84 Z" fill="${ORANGE_DARK}"/>
  <path d="M69 89 Q80 83 92 88" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <path d="M108 89 Q120 85 132 90" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <!-- бровь приподнята -->
  <path d="M110 72 Q121 64 133 70" stroke="${INK}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
  <path d="M68 77 Q79 74 90 77" stroke="${INK}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
  <!-- нос и ухмылка -->
  <ellipse cx="100" cy="114" rx="7" ry="5" fill="${INK}"/>
  <path d="M92 124 Q102 129 112 120" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
</g>`;

// 2. Енот-шифровальщик: природная «маска агента», конверт с печатью, полосатый хвост
const raccoon = `
<g id="raccoon">
  <!-- хвост с полосами -->
  <path d="M128 196 C 176 200, 194 156, 172 120 C 168 146, 152 164, 130 168 Z" fill="#8d929c"/>
  <path d="M150 182 L162 170" stroke="${INK}" stroke-width="7"/>
  <path d="M164 160 L176 150" stroke="${INK}" stroke-width="7"/>
  <path d="M170 136 L180 132" stroke="${INK}" stroke-width="6"/>
  <!-- тело -->
  <ellipse cx="100" cy="178" rx="36" ry="42" fill="#8d929c"/>
  <ellipse cx="100" cy="188" rx="21" ry="28" fill="#d9dce2"/>
  <ellipse cx="84" cy="219" rx="13" ry="8" fill="${INK}"/>
  <ellipse cx="116" cy="219" rx="13" ry="8" fill="${INK}"/>
  <!-- шарф фирменного цвета -->
  <path d="M68 138 Q100 152 132 138 L134 150 Q100 166 66 150 Z" fill="${ORANGE}"/>
  <path d="M80 150 L70 186 L84 188 L92 156 Z" fill="${ORANGE}"/>
  <!-- лапы держат конверт -->
  <rect x="78" y="160" width="46" height="32" rx="3" fill="#fff" stroke="${INK}" stroke-width="3" transform="rotate(-8 101 176)"/>
  <path d="M80 163 L101 180 L122 157" stroke="${INK}" stroke-width="2.5" fill="none" transform="rotate(-8 101 176)"/>
  <circle cx="102" cy="180" r="6" fill="${ORANGE}" stroke="${ORANGE_DARK}" stroke-width="2"/>
  <ellipse cx="78" cy="180" rx="8" ry="7" fill="#6e737c"/>
  <ellipse cx="125" cy="172" rx="8" ry="7" fill="#6e737c"/>
  <!-- уши -->
  <circle cx="64" cy="58" r="16" fill="#8d929c"/>
  <circle cx="136" cy="58" r="16" fill="#8d929c"/>
  <circle cx="64" cy="58" r="8" fill="${INK}"/>
  <circle cx="136" cy="58" r="8" fill="${INK}"/>
  <!-- голова -->
  <path d="M100 50 C 142 50, 158 78, 156 100 C 154 120, 130 136, 100 138 C 70 136, 46 120, 44 100 C 42 78, 58 50, 100 50 Z" fill="#8d929c"/>
  <path d="M100 98 C 120 98, 132 112, 128 124 C 120 136, 80 136, 72 124 C 68 112, 80 98, 100 98 Z" fill="#fff"/>
  <!-- белые брови над маской -->
  <path d="M62 78 Q80 66 96 76" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>
  <path d="M104 76 Q120 66 138 78" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>
  <!-- маска -->
  <path d="M48 96 C 58 78, 84 78, 98 92 L100 94 L102 92 C 116 78, 142 78, 152 96 C 140 108, 118 108, 102 100 L100 98 L98 100 C 82 108, 60 108, 48 96 Z" fill="${INK}"/>
  <!-- глаза-блики: смотрит в сторону -->
  <circle cx="82" cy="92" r="7" fill="#fff"/>
  <circle cx="118" cy="92" r="7" fill="#fff"/>
  <circle cx="85" cy="92" r="3.6" fill="${INK}"/>
  <circle cx="121" cy="92" r="3.6" fill="${INK}"/>
  <!-- нос и улыбка-хитринка -->
  <ellipse cx="100" cy="110" rx="7" ry="5" fill="${INK}"/>
  <path d="M100 115 L100 121 M100 121 Q92 127 87 121 M100 121 Q110 128 116 118" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
</g>`;

// 3. Ключик (нынешний) — с ручками, ножками, шляпой сыщика и лупой
const key = `
<g id="key">
  <!-- стержень ключа = тело -->
  <rect x="88" y="128" width="24" height="70" rx="8" fill="${ORANGE}"/>
  <rect x="112" y="166" width="20" height="10" rx="3" fill="${ORANGE}"/>
  <rect x="112" y="182" width="14" height="10" rx="3" fill="${ORANGE}"/>
  <!-- ножки в ботинках -->
  <path d="M94 196 L90 214" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
  <path d="M106 196 L110 214" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
  <ellipse cx="85" cy="217" rx="11" ry="6" fill="${INK}"/>
  <ellipse cx="115" cy="217" rx="11" ry="6" fill="${INK}"/>
  <!-- ручка с лупой -->
  <path d="M88 146 Q66 148 58 130" stroke="${INK}" stroke-width="5" stroke-linecap="round" fill="none"/>
  <line x1="56" y1="124" x2="50" y2="138" stroke="#6b4a2b" stroke-width="6" stroke-linecap="round"/>
  <circle cx="58" cy="106" r="17" fill="#d8f0ff" stroke="${INK}" stroke-width="5"/>
  <path d="M50 99 Q55 93 62 94" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>
  <!-- вторая ручка машет -->
  <path d="M112 142 Q134 136 140 116" stroke="${INK}" stroke-width="5" stroke-linecap="round" fill="none"/>
  <circle cx="141" cy="112" r="6" fill="${INK}"/>
  <!-- голова-кольцо -->
  <circle cx="100" cy="92" r="44" fill="${ORANGE}"/>
  <circle cx="100" cy="108" r="13" fill="${CREAM}"/>
  <!-- шляпа -->
  <path d="M58 62 Q100 44 142 62 L136 70 Q100 56 64 70 Z" fill="#6b4a2b"/>
  <path d="M70 62 Q72 34 100 30 Q128 34 130 62 Q100 52 70 62 Z" fill="#8a6038"/>
  <path d="M71 56 Q100 48 129 56 L129 62 Q100 54 71 62 Z" fill="${INK}"/>
  <!-- глаза с хитрецой -->
  <ellipse cx="84" cy="84" rx="9" ry="9" fill="#fff"/>
  <ellipse cx="116" cy="84" rx="9" ry="9" fill="#fff"/>
  <circle cx="87" cy="86" r="4.5" fill="${INK}"/>
  <circle cx="119" cy="86" r="4.5" fill="${INK}"/>
  <path d="M75 80 Q84 75 93 79" stroke="${ORANGE_DARK}" stroke-width="6" stroke-linecap="round" fill="none"/>
  <path d="M108 72 Q117 66 126 72" stroke="${INK}" stroke-width="3" stroke-linecap="round" fill="none"/>
  <!-- ухмылка над «дыркой» -->
  <path d="M90 128 Q101 133 112 126" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
</g>`;

const CHARACTERS = [
    {
        id: 'fox',
        name: 'Лис-сыщик',
        color: '#fff1e6',
        avatar: '42 18 116 116',
        traits: 'Хитрый прищур, приподнятая бровь, лупа и синий шарф. Всё знает, но не подсказывает — только намекает. Фирменный оранжевый цвет — это и есть цвет сайта.',
        role: 'Аватар бота, «намёк» в записках, ведёт по квесту',
    },
    {
        id: 'raccoon',
        name: 'Енот-шифровальщик',
        color: '#eef0f4',
        avatar: '42 24 116 116',
        traits: 'Маска агента от природы, полосатый хвост, конверт с печатью. Немного жулик: «одолжил» подарок и спрятал — дети его ищут.',
        role: 'Шифры, агенты, «кто спрятал подарок» — готовый сюжет',
    },
    {
        id: 'key',
        name: 'Ключик (нынешний)',
        color: '#fff8ee',
        avatar: '50 24 100 100',
        traits: 'Нынешний ключик, доведённый до персонажа: ручки, ножки, шляпа сыщика, лупа. Связан с идеей «ключ к загадке», но эмоций и узнаваемости меньше, чем у зверя.',
        role: 'Самый простой: уже стоит в шапке сайта',
    },
];

const cards = CHARACTERS.map(
    (c) => `<div class="card" style="background:${c.color}">
    <svg class="big" viewBox="0 0 200 240"><use href="#${c.id}"/></svg>
    <div class="row">
      <div class="avatar"><svg viewBox="${c.avatar}"><use href="#${c.id}"/></svg></div>
      <div class="tg"><svg viewBox="${c.avatar}"><use href="#${c.id}"/></svg><span><b>Квестовичок</b><i>бот · пришлю квест в PDF</i></span></div>
    </div>
    <h2>${c.name}</h2>
    <p>${c.traits}</p>
    <p class="role">${c.role}</p>
  </div>`,
).join('');

const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700;800&display=block">
<style>
body { margin:0; padding:36px; background:#e9e4dc; font-family:Rubik, system-ui; color:${INK}; }
h1 { margin:0 0 6px; font-size:30px; font-weight:800; }
.sub { margin:0 0 26px; color:#6b5d50; font-size:17px; }
.grid { display:grid; grid-template-columns: repeat(3, 1fr); gap:26px; }
.card { border-radius:28px; padding:22px 24px 24px; box-shadow: 0 10px 30px rgba(0,0,0,.08); }
.big { width:100%; height:330px; display:block; }
.row { display:flex; align-items:center; gap:16px; margin:6px 0 10px; }
.avatar { width:74px; height:74px; border-radius:50%; background:#fff; overflow:hidden; flex:none; box-shadow: inset 0 0 0 3px ${ORANGE}; }
.avatar svg, .tg svg { width:100%; height:100%; display:block; }
.tg { display:flex; align-items:center; gap:10px; background:#fff; border-radius:14px; padding:8px 12px 8px 8px; flex:1; }
.tg svg { width:40px; height:40px; border-radius:50%; background:${CREAM}; flex:none; }
.tg span { display:flex; flex-direction:column; font-size:14px; line-height:1.2; }
.tg i { font-style:normal; color:#7a8a99; font-size:12px; }
h2 { margin:8px 0 6px; font-size:24px; font-weight:800; }
p { margin:0 0 8px; font-size:15px; line-height:1.45; }
.role { font-weight:700; color:${ORANGE_DARK}; }
</style></head><body>
<svg width="0" height="0" style="position:absolute"><defs>${fox}${raccoon}${key}</defs></svg>
<h1>Талисман «Квестовичок»: 3 эскиза</h1>
<p class="sub">Свои персонажи с характером «как у Розовой пантеры»: узнаваемый силуэт, фирменный цвет, юмор без слов, фирменный предмет. Снизу — как выглядит аватаром и в Telegram.</p>
<div class="grid">${cards}</div>
</body></html>`;

const htmlPath = resolve('research/design/mascots.html');
await writeFile(htmlPath, html);
await run(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=2',
    '--virtual-time-budget=6000',
    '--window-size=1320,860',
    `--screenshot=${resolve('research/design/mascots.png')}`,
    `file://${htmlPath}`,
]);
console.log('✓ research/design/mascots.png');
