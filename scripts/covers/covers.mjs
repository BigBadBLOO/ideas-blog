// Обложки статей и квестов: распечатанные листы на столе (рендер Blender, scripts/covers/scene.py).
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
    'novogodnij-kvest-dlya-detej': {
        surface: 'walnut',
        layout: 'letter',
        cards: [
            slip(`${num(9, 'Записка')}<p>Без рук, без ног, а рисовать умеет.</p>`),
            slip(`${num(3, 'Записка')}<p>Стрелки по кругу бегут без конца, а в новогоднюю ночь все ждут, когда обе встанут на двенадцать.</p>`),
            letter(
                'Здравствуй!',
                'Пишет тебе Дед Мороз. Твой подарок я уже привёз, но вот беда: следом за мной летела Вьюга-проказница, а она очень любит уносить чужие подарки.',
                'Поэтому я спрятал его у тебя дома, а дорогу к нему зашифровал в двенадцати загадках.',
            ),
        ],
        props: [firHigh, { type: 'envelope', x: 18, y: -10.5, r: 12 }],
    },
    'novogodnie-fanty': {
        surface: 'green',
        layout: 'strips',
        cards: [
            strip('Спой про ёлочку куплет —<br>Лучше песни в мире нет!'),
            strip('Снеговик стоял, стоял,<br>А потом на солнце таял.'),
            strip('Ты — снежинка, ты летишь,<br>Покружись — и сядь, как мышь.'),
            strip('Зайка серый, зайка белый,<br>Прыгни трижды — будь же смелый!'),
        ],
        props: mandarins,
    },
    'novogodnie-zagadki-dlya-detej': {
        surface: 'oak',
        layout: 'fan',
        cards: [
            slip('<p>Внучка Деда Мороза, в голубой шубке, с длинной косой, помогает дедушке раздавать подарки.</p>'),
            slip('<p>На двух длинных полозьях с горки лечу, а в гору меня ребята за верёвочку тащат.</p>'),
            slip('<p>Слепили его во дворе из снега, вместо носа — морковка, на голове — ведро.</p>'),
        ],
        props: [fir, { type: 'gift', x: 17.5, y: -9, r: 20, color: '#a5281f', ribbon: '#efe6d2' }],
    },
    'konkursy-na-novyj-god-dlya-detej': {
        surface: 'walnut',
        layout: 'fan',
        cards: [
            slip('<p>Белое одеяло землю одевало, солнце припекло — одеяло потекло.</p>'),
            slip('<p>Растёт она вниз головою, не летом растёт, а зимою.</p>'),
            slip('<p>Зимой и летом одним цветом.</p>'),
        ],
        props: [fir, ...mandarins],
    },
    'pismo-dedu-morozu-shablon': {
        surface: 'oak',
        layout: 'letter',
        cards: [
            ...pages('novogodnij-kvest-pismo-deda-moroza', '12'),
            letter('Здравствуй, Дедушка Мороз!', 'Меня зовут Миша, мне 3 года. Я умею сам одеваться и считать до пяти. Я люблю рисовать.'),
        ],
        props: [firHigh, { type: 'envelope', x: 18, y: -9, r: 10 }],
    },
    'advent-kalendar-dlya-detej-zadaniya': {
        surface: 'green',
        layout: 'fan',
        cards: [
            slip(`${num(24, 'декабря')}<p>Рисунки на мандаринах</p>`),
            slip(`${num(3, 'декабря')}<p>Кормушка для птиц</p>`),
            slip(`${num(1, 'декабря')}<p>Письмо Деду Морозу</p>`),
        ],
        props: [fir, ...mandarins],
    },
    'shifry-dlya-detej': {
        surface: 'white',
        layout: 'fan',
        cards: [
            slip(SYMBOLS),
            slip(`${code('МЛТЮЯ')}<p class="small">А ↔ Я, Б ↔ Ю, В ↔ Э…</p>`),
            slip(`${code('3–1–15–15–1–33')}<p class="small">А = 1, Б = 2, В = 3…</p>`),
        ],
        props: [
            { type: 'magnifier', x: 11.5, y: -6.5, r: -28 },
            { type: 'die', x: -14.5, y: -8, r: 24 },
        ],
    },
    'kvest-dlya-detej-10-12-let': {
        surface: 'walnut',
        layout: 'letter',
        cards: [
            slip(code('ЛЬЛ Е ЖЛЕГРЗ')),
            slip(code('18 – 32 – 12<br>9 – 1 – 12')),
            letter(
                'Новобранец!',
                'Штаб начинает операцию «Код именинника». Твоё первое задание — найти тайник.',
                'Его адрес зашифрован: каждая буква заменена её номером в алфавите.',
            ),
        ],
        props: [{ type: 'magnifier', x: 14, y: -10, r: -20 }],
    },
    'kvest-dlya-detej-7-8-let': {
        surface: 'blue',
        layout: 'fan',
        cards: [
            slip(code('Т_Л_В_З_Р')),
            slip(`<p class="small">Прочитай слово с конца:</p>${code('АНИЗРОК')}`),
            slip(code('26 – 12 – 1 – 22')),
        ],
        props: [
            { type: 'pencil', x: -21, y: -9, r: 18, color: '#d9a322' },
            { type: 'die', x: 17, y: -9, r: 20, n: 3 },
            { type: 'die', x: 20.5, y: -7, r: 50 },
        ],
    },
    'kvest-dlya-detej-4-6-let': {
        surface: 'green',
        layout: 'fan',
        cards: [picture(7), picture(2), picture(4)],
        props: [
            { type: 'gift', x: 17.5, y: -8.5, r: 22, color: '#d7a53c', ribbon: '#b3261e' },
            { type: 'pencil', x: -21, y: -9, r: 18, color: '#2f6fd0' },
        ],
    },
    'kvest-dlya-detej-na-den-rozhdeniya-doma': {
        surface: 'oak',
        layout: 'fan',
        cards: [
            slip('<p>Кто приходит, кто уходит — все её за ручку водят.</p>'),
            slip('<p>Не дерево, а с листочками, не рубашка, а сшита, не человек, а рассказывает.</p>'),
            slip('<p>Под крышей четыре ножки, а на крыше — суп да ложки.</p>'),
        ],
        props: [
            { type: 'gift', x: 17.5, y: -8, r: 22, color: '#d7a53c', ribbon: '#b3261e' },
            { type: 'pencil', x: -22, y: -9, r: 16, color: '#b3261e' },
        ],
    },
    'zadaniya-dlya-kvesta': {
        surface: 'blue',
        layout: 'fan',
        cards: [slip(code('ПОД 100ЛОМ')), slip(code('5 – 3 – 6 – 18 – 30')), slip('<p>Не лает, не кусает, а в дом не пускает.</p>')],
        props: [
            { type: 'magnifier', x: 11.5, y: -7, r: -26 },
            { type: 'pencil', x: -21, y: -9.5, r: 14, color: '#d9a322' },
        ],
    },
    'konkursy-na-den-rozhdeniya-10-let': {
        surface: 'walnut',
        layout: 'fan',
        cards: [
            slip(`${code('6 1 4')}<p class="small">одна цифра верна, но стоит не на своём месте</p>`),
            slip(`${code('7 3 8')}<p class="small">ни одна цифра не верна</p>`),
            slip(`${code('6 8 2')}<p class="small">одна цифра верна и стоит на своём месте</p>`),
        ],
        props: [
            { type: 'gift', x: 17.5, y: -8.5, r: 20, color: '#35605a', ribbon: '#e8c25a' },
            { type: 'pencil', x: -21, y: -9, r: 18, color: '#b3261e' },
        ],
    },
    'konkursy-na-den-rozhdeniya-dlya-detej': {
        surface: 'oak',
        layout: 'fan',
        cards: [
            slip(code('20–16–18–20')),
            slip('<p class="hand">день<br>дождь<br>орден</p>'),
            slip('<p class="small">Составить как можно больше слов из букв фразы</p><p>ДЕНЬ РОЖДЕНИЯ</p>'),
        ],
        props: [
            { type: 'gift', x: 17.5, y: -8.5, r: 24, color: '#5f86b3', ribbon: '#f2ead8' },
            { type: 'pencil', x: -21, y: -9, r: 18, color: '#d9a322' },
        ],
    },
    'igry-na-den-rozhdeniya-dlya-detej': {
        surface: 'green',
        layout: 'fan',
        cards: [slip('<p class="big">Горячо —<br>холодно</p>'), slip('<p class="big">Крокодил</p>'), slip('<p class="big">Кто я?</p>')],
        props: [
            { type: 'gift', x: 17.5, y: -8.5, r: 18, color: '#d7a53c', ribbon: '#f4eee0' },
            { type: 'die', x: -14.5, y: -8.5, r: 30 },
            { type: 'die', x: -17.5, y: -5.5, r: 65, n: 3 },
        ],
    },
    'scenarij-dnya-rozhdeniya-rebenka-doma': {
        surface: 'oak',
        layout: 'letter',
        cards: [
            slip('<p class="hand">Капитан Ураган</p>'),
            slip('<p class="hand">Агент Лис</p>'),
            letter('Сегодня утром на пороге нашего дома нашли вот это письмо.', 'Оно адресовано Мише и его команде.', 'Кажется, без вас здесь не справиться.'),
        ],
        props: [{ type: 'gift', x: 17.5, y: -9.5, r: 22, color: '#a5281f', ribbon: '#efe6d2' }],
    },
};
