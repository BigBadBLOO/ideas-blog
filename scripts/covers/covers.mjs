// Обложки: у статьи — своя сцена (set, scripts/covers/sets.py), у PDF-квеста — его листы на столе (scene.py).
// Лист: { page: 'slug:номер[:часть]' } — страница нашего PDF целиком или одна карточка (части — CROPS в build.mjs)
//       { html, kind } — записка с текстом ИЗ СТАТЬИ; kind: slip (карточка), strip (полоска), letter (письмо от руки)
// Текст на обложке должен быть в статье: читатель ищет то, что увидел.

import { resolve } from 'node:path';

const code = (text) => `<p class="code">${text}</p>`;
const num = (n, title) => `<header><b>${n}</b>${title}</header>`;
const fir = { type: 'twig', x: -25, y: 12, r: -12 };
const firHigh = { ...fir, x: -24, y: 16.5, r: -8 };
const mandarins = [
    { type: 'mandarin', x: 16.5, y: -8.5, r: 130 },
    { type: 'mandarin', x: 21, y: -3.5, r: 20, leaf: false, s: 0.9 },
];
const pages = (slug, ...parts) => parts.map((part) => ({ page: `${slug}:${part}` }));
const slip = (html) => ({ kind: 'slip', html });
const strip = (html) => ({ kind: 'strip', html: `<p>${html}</p>` });
const letter = (...paragraphs) => ({ kind: 'letter', html: paragraphs.map((text) => `<p>${text}</p>`).join('') });
// карточка-картинка из статьи (scripts/article-cards.mjs)
const picture = (n) => slip(`<img src="file://${resolve(`public/cards/kvest-dlya-detej-4-6-let/${n}.svg`)}" style="width:1190px;margin:0 -75px">`);
const SYMBOLS =
    '<svg viewBox="0 0 300 120" width="100%"><g fill="none" stroke="#1f3a8a" stroke-width="5" stroke-linejoin="round"><circle cx="35" cy="60" r="21"/><path d="M95 38l24 43H71z"/><path d="M137 40h40v40h-40z"/><path d="M214 36l7 16 17 2-13 12 4 17-15-9-15 9 4-17-13-12 17-2z"/><path d="M270 82c-34-22-20-46 0-28 20-18 34 6 0 28z"/></g></svg>';

export const COVERS = {
    // Квесты
    'novogodnij-kvest-pismo-deda-moroza': {
        surface: 'oak',
        layout: 'fan',
        cards: pages('novogodnij-kvest-pismo-deda-moroza', '5:bottom', '7:top', '5:top'),
        props: [fir, ...mandarins],
    },
    'kvest-sekretnye-agenty': {
        surface: 'walnut',
        layout: 'fan',
        cards: pages('kvest-sekretnye-agenty', '7:bottom', '6:top', '5:top'),
        props: [{ type: 'magnifier', x: 11.5, y: -6.5, r: -28 }, { type: 'pencil', x: -21, y: -9, r: 18, color: '#23262d' }],
    },
    'mini-kvest-tajna-propavshego-podarka': {
        surface: 'white',
        layout: 'fan',
        cards: pages('mini-kvest-tajna-propavshego-podarka', '6:bottom', '5:bottom', '5:top'),
        props: [
            { type: 'gift', x: 17.5, y: -9, r: 24, color: '#5f86b3', ribbon: '#f2ead8' },
            { type: 'pencil', x: -20, y: -9.5, r: 14, color: '#2f6fd0' },
        ],
    },
    'piratskij-kvest-sokrovishcha-kapitana': {
        surface: 'walnut',
        layout: 'letter',
        dist: 60,
        cards: pages('piratskij-kvest-sokrovishcha-kapitana', '6:bottom', '5:top', '4:letter'),
        props: [{ type: 'envelope', x: 19, y: -10, r: 14 }],
    },
    'advent-kalendar-31-zadanie': {
        surface: 'white',
        layout: 'fan',
        cards: pages('advent-kalendar-31-zadanie', '5:day2', '4:day2', '4:day1'),
        props: [fir, { type: 'mandarin', x: 17, y: -9, r: 150 }, { type: 'pencil', x: -21, y: -7, r: 30, color: '#2e7d32' }],
    },

    // Статьи
    'novogodnij-kvest-dlya-detej': { set: 'underTree', cards: [letter('Здравствуй!', 'Пишет тебе Дед Мороз. Твой подарок я уже привёз, но вот беда: следом за мной летела Вьюга-проказница, а она очень любит уносить чужие подарки.', 'Поэтому я спрятал его у тебя дома, а дорогу к нему зашифровал в двенадцати загадках.')] },
    'novogodnie-fanty': { set: 'bowl', cards: [strip('Снеговик стоял, стоял,<br>А потом на солнце таял.'), strip('Спой про ёлочку куплет —<br>Лучше песни в мире нет!')] },
    'novogodnie-zagadki-dlya-detej': { set: 'garland', cards: [slip('<p>На двух длинных полозьях с горки лечу, а в гору меня ребята за верёвочку тащат.</p>'), slip('<p>Слепили его во дворе из снега, вместо носа — морковка, на голове — ведро.</p>'), slip('<p>Внучка Деда Мороза, в голубой шубке, с длинной косой, помогает дедушке раздавать подарки.</p>')] },
    'konkursy-na-novyj-god-dlya-detej': { set: 'bowling', cards: [] },
    'pismo-dedu-morozu-shablon': {
        surface: 'oak',
        layout: 'letter',
        cards: [
            ...pages('novogodnij-kvest-pismo-deda-moroza', '12'),
            letter('Здравствуй, Дедушка Мороз!', 'Меня зовут Миша, мне 3 года. Я умею сам одеваться и считать до пяти. Я люблю рисовать.'),
        ],
        props: [firHigh, { type: 'envelope', x: 18, y: -9, r: 10 }],
    },
    'advent-kalendar-dlya-detej-zadaniya': { set: 'envelopes', cards: [] },
    'shifry-dlya-detej': { set: 'blocks', cards: [slip(SYMBOLS)] },
    'kvest-dlya-detej-10-12-let': { set: 'cork', cards: [letter('Новобранец!', 'Штаб начинает операцию «Код именинника». Твоё первое задание — найти тайник.', 'Его адрес зашифрован: каждая буква заменена её номером в алфавите.'), slip(code('18 – 32 – 12<br>9 – 1 – 12')), slip(code('ЛЬЛ Е ЖЛЕГРЗ'))] },
    'kvest-dlya-detej-7-8-let': { set: 'stars', cards: [slip(code('26 – 12 – 1 – 22'))] },
    'kvest-dlya-detej-4-6-let': { set: 'tracks', cards: [picture(3)] },
    'konkursy-na-8-marta-dlya-detej': { set: 'tulips', cards: [slip('<p class="code" style="font-size:210px;text-align:center">ОЛАКРЕЗ</p>')] },
    'konkursy-na-23-fevralya-dlya-detej': { set: 'runway', cards: [slip(code('19–21–14–12–1'))] },
    'kvest-dlya-detej-na-den-rozhdeniya-doma': { set: 'door', cards: [slip('<p>Кто приходит, кто уходит — все её за ручку водят.</p>')] },
    'zadaniya-dlya-kvesta': { set: 'fridge', cards: [slip(code('ПОД 100ЛОМ')), slip('<p>Не лает, не кусает, а в дом не пускает.</p>'), slip(code('5–3–6–18–30'))] },
    'konkursy-na-den-rozhdeniya-10-let': { set: 'bridge', cards: [] },
    'konkursy-na-den-rozhdeniya-dlya-detej': { set: 'cups', cards: [] },
    'igry-na-den-rozhdeniya-dlya-detej': { set: 'lava', cards: [] },
    'scenarij-dnya-rozhdeniya-rebenka-doma': { set: 'cake', cards: [slip('<p class="hand">Капитан Ураган</p>')] },
};
