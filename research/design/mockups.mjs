// Макеты редизайна страницы статьи (2 варианта) — рендер в PNG через Chrome.
// Usage: node research/design/mockups.mjs   → research/design/variant-a.png, variant-b.png
import { execFile } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ROOT = resolve('.');
const PAGE1 = `file://${ROOT}/public/products/novogodnij-kvest-pismo-deda-moroza/page-1.png`;
const PAGE2 = `file://${ROOT}/public/products/novogodnij-kvest-pismo-deda-moroza/page-2.png`;
const FONTS =
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Rubik:wght@400;500;700;800&family=Nunito:wght@400;600;700;800;900&display=block">';

const ITEMS = [
    {
        title: 'Холодильник',
        riddle: 'На кухне стоит белый шкаф, а внутри у него круглый год зима. Откроешь дверцу — загорится свет и повеет холодом.',
        answer: 'холодильник',
        place: 'Записку №2 — магнитом на дверцу.',
    },
    {
        title: 'Мандарины',
        riddle: 'Круглый, оранжевый, в тонкой одёжке, а внутри долек — целая семья. Без него и новогодний стол не стол.',
        answer: 'мандарин',
        place: 'Записку №3 — в вазу, под мандарины.',
    },
    {
        title: 'Часы',
        riddle: 'Стрелки по кругу бегут без конца, а в новогоднюю ночь все ждут, когда обе встанут на двенадцать.',
        answer: 'часы',
        place: 'Записку №4 — под будильник.',
    },
];

const PREP = [
    'Выберите число загадок: 6–8 для 5–6 лет, все 12 — для 8–10',
    'Перепишите загадки на листочки и пронумеруйте',
    'Прячьте с конца: подарок, потом №12, №11…',
    'Пройдите маршрут сами',
];

// Талисман: ключик с глазами (вариант А)
const MASCOT = (size = 44) => `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
  <circle cx="24" cy="24" r="18" fill="#ff6b2c"/><circle cx="24" cy="24" r="7" fill="#fff8ee"/>
  <circle cx="17" cy="19" r="2.6" fill="#2b2118"/><circle cx="31" cy="19" r="2.6" fill="#2b2118"/>
  <path d="M18 30 q6 5 12 0" stroke="#2b2118" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <rect x="37" y="36" width="9" height="24" rx="3" transform="rotate(-45 41 48)" fill="#ff6b2c"/>
  <rect x="46" y="50" width="8" height="5" rx="1.5" transform="rotate(-45 50 52)" fill="#ff6b2c"/>
  <rect x="52" y="44" width="8" height="5" rx="1.5" transform="rotate(-45 56 46)" fill="#ff6b2c"/>
</svg>`;

const STAR = (color, size = 22) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.6 6.4L21 9l-5 4.4L17.5 21 12 17.3 6.5 21 8 13.4 3 9l6.4-.6z" fill="${color}"/></svg>`;

// ---------- Вариант А: игровой ----------
function variantA() {
    const css = `
    body { margin:0; background:#efe6d8; font-family: Rubik, system-ui, sans-serif; }
    .page { background:#fff8ee; background-image: radial-gradient(#f1e2cc 1px, transparent 1px); background-size: 18px 18px; color:#2b2118; font-size:16px; line-height:1.55; }
    header { display:flex; align-items:center; gap:10px; padding:12px 18px; background:#fff; border-bottom:2px dashed #f3c9a8; }
    header b { font-family: Rubik; font-weight:800; font-size:21px; color:#ff6b2c; letter-spacing:-.3px; }
    header .menu { margin-left:auto; font-size:13px; font-weight:500; background:#fff1e6; color:#c2410c; padding:6px 12px; border-radius:999px; }
    .wrap { padding: 16px 18px 40px; }
    .crumbs { font-size:12px; color:#9a8572; }
    h1 { font-family: Rubik; font-weight:800; font-size:28px; line-height:1.12; margin:8px 0 12px; letter-spacing:-.4px; }
    h1 mark { background: linear-gradient(transparent 55%, #ffd3b5 55%); color:inherit; }
    .chips { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px; }
    .chip { font-size:13px; font-weight:500; padding:5px 11px; border-radius:999px; background:#fff; border:1.5px solid #f3c9a8; }
    .lead { margin:0 0 18px; }
    .quest { position:relative; display:flex; gap:12px; align-items:center; background:#2b2118; color:#fff; border-radius:18px; padding:14px 16px; margin:0 0 22px; }
    .quest small { display:block; color:#ffb48a; font-weight:500; font-size:12px; }
    .quest strong { font-size:15px; }
    .quest .go { margin-left:auto; background:#ff6b2c; border-radius:999px; padding:8px 12px; font-weight:700; font-size:13px; white-space:nowrap; }
    h2 { font-family: Rubik; font-weight:800; font-size:22px; line-height:1.2; margin:26px 0 12px; display:flex; gap:8px; align-items:center; }
    .checklist { list-style:none; padding:0; margin:0; display:flex; flex-direction:column; gap:8px; }
    .checklist li { display:flex; gap:10px; align-items:flex-start; background:#fff; border-radius:12px; padding:10px 12px; border:1.5px solid #f0e3d3; font-size:15px; }
    .box { flex:none; width:20px; height:20px; border-radius:6px; border:2px solid #ff6b2c; margin-top:2px; }
    .box.on { background:#ff6b2c url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M5 10l3 3 7-7' stroke='white' stroke-width='2.5' fill='none'/%3E%3C/svg%3E") center/16px no-repeat; }
    .checklist li.done { color:#9a8572; text-decoration: line-through; }
    .route { height:34px; margin: 6px 0 0 14px; border-left:3px dashed #ff6b2c; }
    .item { position:relative; margin: 0 0 6px; }
    .item h3 { display:flex; align-items:center; gap:10px; font-family: Rubik; font-weight:700; font-size:18px; margin:0 0 10px; }
    .num { flex:none; width:34px; height:34px; border-radius:50%; background:#ff6b2c; color:#fff; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:16px; box-shadow: 0 3px 0 #d9531a; }
    .note { position:relative; background:#fff; padding:20px 18px 16px; border-radius:4px; transform: rotate(-1.2deg); box-shadow: 0 8px 18px rgba(90,60,20,.13); font-family: Caveat, cursive; font-size:24px; line-height:1.18; color:#1f3a8a; background-image: repeating-linear-gradient(transparent 0 27px, #dbe7ff 27px 28px); }
    .note.r { transform: rotate(1deg); }
    .note::before { content:''; position:absolute; top:-10px; left:50%; width:84px; height:22px; margin-left:-42px; background:rgba(255,200,120,.55); transform: rotate(-3deg); }
    .note .no { position:absolute; top:6px; right:10px; font-family:Rubik; font-size:11px; font-weight:700; color:#c2410c; }
    .cut { margin: 10px 0 0; font-size:12px; color:#9a8572; display:flex; align-items:center; gap:6px; }
    .cut::after { content:''; flex:1; border-top:1.5px dashed #d8c3ad; }
    .answer { margin:8px 0 0; font-size:15px; }
    .answer b { background:#e8f6e9; color:#1b5e20; padding:2px 8px; border-radius:6px; }
    .cta { position:relative; margin: 26px 0 10px; background:#e3f4fd; border:2px solid #9fd8f5; border-radius:22px; padding:18px 16px 18px; overflow:hidden; }
    .cta h4 { margin:0 0 6px; font-family:Rubik; font-weight:800; font-size:20px; line-height:1.15; }
    .cta p { margin:0 0 14px; font-size:14.5px; }
    .cta .row { display:flex; gap:14px; align-items:flex-end; }
    .phone { flex:none; width:128px; height:220px; border-radius:22px; background:#1c1c1e; padding:7px; box-shadow:0 10px 24px rgba(0,0,0,.25); }
    .screen { height:100%; border-radius:16px; background:#cfe3ef; overflow:hidden; display:flex; flex-direction:column; gap:6px; padding:8px 7px; }
    .bub { background:#fff; border-radius:10px; padding:5px 6px; font-size:8.5px; line-height:1.25; }
    .bub img { width:100%; border-radius:6px; display:block; }
    .file { display:flex; gap:5px; align-items:center; background:#fff; border-radius:10px; padding:5px; font-size:8px; font-weight:600; }
    .file i { width:18px; height:22px; border-radius:3px; background:#e53935; display:block; }
    .btn { display:inline-block; background:#229ed9; color:#fff; font-weight:700; border-radius:999px; padding:12px 18px; font-size:15px; box-shadow: 0 4px 0 #1a7fae; }
    .hint { font-size:12px; color:#5b7a8c; margin-top:10px; }
    .mascot-cta { position:absolute; right:12px; top:-4px; transform: rotate(12deg); }
    .cta h4 { padding-right:44px; }
    `;
    const items = (from) =>
        ITEMS.map(
            (item, i) => `${i ? '<div class="route"></div>' : ''}<div class="item">
      <h3><span class="num">${i + from}</span>${item.title}</h3>
      <div class="note ${i % 2 ? 'r' : ''}"><span class="no">ЗАПИСКА №${i + from}</span>${item.riddle}</div>
      <div class="cut">✂ вырезать по линии</div>
      <p class="answer"><b>Ответ: ${item.answer}</b> ${item.place}</p></div>`,
        ).join('');

    const article = `<div class="page">
    <header>${MASCOT(34)}<b>Квестовичок</b><span class="menu">☰ Разделы</span></header>
    <div class="wrap">
      <div class="crumbs">Главная › Квесты</div>
      <h1>Новогодний квест для детей дома: <mark>12 загадок</mark> и письмо Деда Мороза</h1>
      <div class="chips"><span class="chip">🎄 5–10 лет</span><span class="chip">⏱ 40 минут</span><span class="chip">🖨 можно распечатать</span></div>
      <p class="lead">Ребёнок получает письмо от Деда Мороза, разгадывает зимние загадки, бегает по квартире от записки к записке — и находит подарок под ёлкой.</p>
      <div class="quest">${MASCOT(40)}<div><small>Готовый PDF</small><strong>Все записки уже свёрстаны</strong></div><span class="go">Забрать →</span></div>
      <h2>${STAR('#ffb020')} Подготовка за 40 минут</h2>
      <ul class="checklist">${PREP.map((p, i) => `<li class="${i < 1 ? 'done' : ''}"><span class="box ${i < 1 ? 'on' : ''}"></span>${p}</li>`).join('')}</ul>
      <h2>${STAR('#ff6b2c')} 12 новогодних загадок</h2>
      ${items(1)}
      <div class="cta"><span class="mascot-cta">${MASCOT(46)}</span>
        <h4>Не хотите переписывать<br>12 записок от руки?</h4>
        <p>Красивые записки, письмо Деда Мороза и ответы — в одном PDF. Пришлём в Telegram бесплатно.</p>
        <div class="row">
          <div><span class="btn">Забрать PDF в Telegram</span><div class="hint">Откроется бот — нажмите «Запустить»</div></div>
          <div class="phone"><div class="screen">
            <div class="bub">Привет! Вот ваш квест 🎄</div>
            <div class="bub"><img src="${PAGE1}"></div>
            <div class="file"><i></i>Новогодний-квест.pdf</div>
          </div></div>
        </div>
      </div>
    </div></div>`;
    return { css, article };
}

// ---------- Вариант Б: чистый яркий ----------
function variantB() {
    const css = `
    body { margin:0; background:#e9edf3; font-family: Nunito, system-ui, sans-serif; }
    .page { background:#fff; color:#1d2433; font-size:16px; line-height:1.55; }
    header { display:flex; align-items:center; gap:10px; padding:14px 18px; }
    .logo { width:30px; height:30px; border-radius:9px; background:#c0392b; color:#fff; display:flex; align-items:center; justify-content:center; font-weight:900; font-size:17px; }
    header b { font-weight:900; font-size:20px; letter-spacing:-.3px; }
    header .menu { margin-left:auto; width:36px; height:36px; border-radius:10px; background:#f2f4f8; display:flex; align-items:center; justify-content:center; font-size:18px; }
    .hero { background:#fdecea; padding: 18px 18px 22px; border-radius: 0 0 28px 28px; }
    .tag { display:inline-block; font-size:12px; font-weight:800; letter-spacing:.06em; text-transform:uppercase; color:#c0392b; background:#fff; padding:5px 10px; border-radius:8px; }
    h1 { font-weight:900; font-size:29px; line-height:1.1; margin:12px 0 12px; letter-spacing:-.6px; }
    .stats { display:grid; grid-template-columns: repeat(3,1fr); gap:8px; }
    .stat { background:#fff; border-radius:14px; padding:10px 8px; text-align:center; }
    .stat b { display:block; font-size:20px; font-weight:900; color:#c0392b; line-height:1.1; }
    .stat span { font-size:11.5px; color:#5c6577; font-weight:700; }
    .wrap { padding: 18px 18px 40px; }
    .lead { margin:0 0 18px; color:#3a4357; }
    h2 { font-weight:900; font-size:22px; line-height:1.2; margin:26px 0 12px; letter-spacing:-.3px; }
    .steps { counter-reset:s; list-style:none; padding:0; margin:0; display:flex; flex-direction:column; gap:0; border-left:3px solid #fdecea; margin-left:12px; }
    .steps li { position:relative; padding: 0 0 14px 22px; font-size:15px; font-weight:600; }
    .steps li::before { counter-increment:s; content:counter(s); position:absolute; left:-14px; top:0; width:25px; height:25px; border-radius:50%; background:#c0392b; color:#fff; font-size:13px; font-weight:900; display:flex; align-items:center; justify-content:center; }
    .item { background:#f6f7fb; border-radius:20px; padding:16px; margin: 0 0 12px; }
    .item h3 { display:flex; align-items:center; gap:12px; font-weight:900; font-size:19px; margin:0 0 12px; }
    .num { flex:none; width:40px; height:40px; border-radius:50%; background:#c0392b; color:#fff; display:flex; align-items:center; justify-content:center; font-weight:900; font-size:18px; }
    .riddle { background:#fff; border-radius:14px; padding:14px 14px; font-size:16.5px; font-weight:700; line-height:1.4; position:relative; }
    .riddle::before { content:'“'; position:absolute; top:-14px; left:10px; font-size:48px; color:#c0392b; font-weight:900; }
    .ans { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-top:10px; font-size:14.5px; color:#3a4357; }
    .ans b { background:#1d2433; color:#fff; padding:4px 10px; border-radius:999px; font-size:13.5px; }
    .cta { margin: 22px 0 10px; background:#229ed9; color:#fff; border-radius:24px; padding:20px 18px 0; overflow:hidden; }
    .cta h4 { margin:0 0 6px; font-weight:900; font-size:22px; line-height:1.15; letter-spacing:-.3px; }
    .cta p { margin:0 0 14px; font-size:15px; color:#e2f4fd; }
    .btn { display:block; text-align:center; background:#fff; color:#0f6fa0; font-weight:900; border-radius:14px; padding:14px; font-size:16px; }
    .hint { font-size:12.5px; color:#cdeefc; margin:8px 0 14px; text-align:center; }
    .fan { position:relative; height:150px; }
    .fan img { position:absolute; width:120px; border-radius:8px; box-shadow:0 8px 20px rgba(0,0,0,.3); background:#fff; }
    .fan img:nth-child(1) { left:50%; margin-left:-130px; top:24px; transform: rotate(-9deg); }
    .fan img:nth-child(2) { left:50%; margin-left:10px; top:24px; transform: rotate(8deg); }
    .fan .pdf { position:absolute; left:50%; top:6px; margin-left:-60px; width:120px; height:160px; border-radius:8px; background:#fff; box-shadow:0 8px 20px rgba(0,0,0,.3); display:flex; flex-direction:column; align-items:center; justify-content:center; color:#c0392b; font-weight:900; font-size:15px; gap:6px; }
    .fan .pdf i { font-style:normal; background:#c0392b; color:#fff; border-radius:6px; padding:3px 8px; font-size:12px; }
    `;
    const items = ITEMS.map(
        (item, i) => `<div class="item"><h3><span class="num">${i + 1}</span>${item.title}</h3>
      <div class="riddle">${item.riddle}</div>
      <div class="ans"><b>Ответ: ${item.answer}</b>${item.place}</div></div>`,
    ).join('');

    const article = `<div class="page">
    <header><span class="logo">К</span><b>Квестовичок</b><span class="menu">☰</span></header>
    <div class="hero">
      <span class="tag">Квест · Новый год</span>
      <h1>Новогодний квест для детей дома: 12 загадок и письмо Деда Мороза</h1>
      <div class="stats"><div class="stat"><b>12</b><span>загадок</span></div><div class="stat"><b>40 мин</b><span>подготовка</span></div><div class="stat"><b>5–10</b><span>лет</span></div></div>
    </div>
    <div class="wrap">
      <p class="lead">Ребёнок получает письмо от Деда Мороза, разгадывает зимние загадки, бегает по квартире от записки к записке — и находит подарок под ёлкой.</p>
      <h2>Подготовка за 40 минут</h2>
      <ol class="steps">${PREP.map((p) => `<li>${p}</li>`).join('')}</ol>
      <h2>12 новогодних загадок</h2>
      ${items}
      <div class="cta">
        <h4>Все 12 записок уже готовы к печати</h4>
        <p>Письмо Деда Мороза, записки и ответы — одним PDF. Бесплатно в Telegram.</p>
        <span class="btn">Забрать PDF в Telegram</span>
        <div class="hint">Откроется бот — нажмите «Запустить»</div>
        <div class="fan"><img src="${PAGE1}"><img src="${PAGE2}"><span class="pdf">PDF<i>12 записок</i></span></div>
      </div>
    </div></div>`;
    return { css, article };
}

// Три экрана телефона рядом: начало, записки, призыв
function canvas({ css, article }, offsets, label) {
    const phones = offsets
        .map(
            (offset, i) => `<figure><div class="device"><div class="vp"><div style="transform:translateY(-${offset}px)">${article}</div></div></div>
        <figcaption>${['Первый экран', 'Записки с загадками', 'Призыв забрать PDF'][i]}</figcaption></figure>`,
        )
        .join('');

    return `<!doctype html><html lang="ru"><head><meta charset="utf-8">${FONTS}<style>${css}
    .canvas { display:flex; gap:36px; padding:36px 36px 20px; background:#e9e4dc; align-items:flex-start; }
    .canvas > h6 { display:none; }
    figure { margin:0; }
    .device { width:390px; height:780px; border-radius:44px; background:#111; padding:12px; box-shadow: 0 20px 50px rgba(0,0,0,.25); }
    .vp { width:390px; height:780px; margin-left:0; overflow:hidden; border-radius:34px; width:366px; height:756px; }
    .vp > div { width:366px; }
    figcaption { text-align:center; font: 700 18px/1.3 system-ui; color:#4a4038; margin-top:14px; }
    .title { font: 800 24px/1.2 system-ui; color:#2b2118; padding: 24px 36px 0; background:#e9e4dc; }
    </style></head><body><div class="title">${label}</div><div class="canvas">${phones}</div></body></html>`;
}

async function render(html, name, width, height) {
    const htmlPath = resolve(`research/design/${name}.html`);
    await writeFile(htmlPath, html);
    await run(CHROME, [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--force-device-scale-factor=2',
        '--virtual-time-budget=8000',
        `--window-size=${width},${height}`,
        `--screenshot=${resolve(`research/design/${name}.png`)}`,
        `file://${htmlPath}`,
    ]);
    console.log(`✓ research/design/${name}.png`);
}

const [offsetsA, offsetsB] = [process.env.OFF_A, process.env.OFF_B].map((v, i) => (v ? v.split(',').map(Number) : i ? [0, 820, 1420] : [0, 880, 1560]));
await render(canvas(variantA(), offsetsA, 'Вариант А — «игровой»: записки, талисман, рисованные детали'), 'variant-a', 1420, 940);
await render(canvas(variantB(), offsetsB, 'Вариант Б — «чистый яркий»: цветные карточки как на пинах'), 'variant-b', 1420, 940);
