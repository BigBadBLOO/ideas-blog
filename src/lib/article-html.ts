// Оформление статьи при сборке (вариант «игровой», research/design/variant-a.png):
// - «### 7. Название» → шаг с номером в кружке и пунктирным маршрутом между шагами;
// - цитата внутри шага → «записка» на бумаге (в квестах — с линией отреза);
// - цитата из трёх и более абзацев → письмо от руки;
// - «**Ответ:**» → зелёная плашка;
// - список сразу после «## Подготовка…» / «## Что подготовить…» → чек-лист с галочками.
// Работает со строкой HTML из article.rendered.html — Markdown-плагины в Astro 7 (satteri) не подключаются.

const HEADING = /<h([23])([^>]*)>([\s\S]*?)<\/h\1>/g;
const CHECKLIST_HEADING = /^(подготовка|что подготовить|что понадобится|реквизит)/i;

interface Options {
    // линия «вырезать по линии» под записками — только там, где записки печатают и прячут
    isCutLine: boolean;
}

const stripTags = (html: string) => html.replace(/<[^>]+>/g, '').trim();

function decorateSegment(segment: string, isInStep: boolean, { isCutLine }: Options) {
    let result = segment.replace(/<p><strong>Ответ:<\/strong>/g, '<p class="answer"><strong>Ответ:</strong>');

    // Длинная цитата — это письмо: Деду Морозу, от штаба агентов
    result = result.replace(/<blockquote>((?:(?!<\/blockquote>)[\s\S])*)<\/blockquote>/g, (quote, inner: string) =>
        (inner.match(/<p>/g) ?? []).length >= 3 ? `<blockquote class="letter">${inner}</blockquote>` : quote,
    );

    if (isInStep) {
        result = result.replace(/<blockquote>/g, '<blockquote class="note">');
        // Шифры и коды (только заглавные, цифры, знаки) — чётким шрифтом: в рукописном Ь и Ъ, Ш и Щ путаются
        result = result.replace(/<p>([^<]*)<\/p>/g, (paragraph, text: string) =>
            /[А-ЯЁA-Z0-9]/.test(text) && !/[а-яёa-z]/.test(text) ? `<p class="note-code">${text}</p>` : paragraph,
        );

        if (isCutLine) {
            result = result.replace(/<\/blockquote>/g, '</blockquote><p class="note-cut" aria-hidden="true">вырезать по линии</p>');
        }
    }

    return result;
}

export function decorateArticleHtml(html: string, options: Options) {
    let output = '';
    let cursor = 0;
    let isInStep = false;
    let isChecklistNext = false;

    for (const match of html.matchAll(HEADING)) {
        const [, level, attributes, rawInner] = match;
        // «7–9 лет» не разрывать на переносе
        const inner = rawInner.replace(/(\d)–(\d)/g, '$1\u2060–\u2060$2');
        const whole = `<h${level}${attributes}>${inner}</h${level}>`;
        let segment = decorateSegment(html.slice(cursor, match.index), isInStep, options);

        if (isChecklistNext) {
            segment = segment.replace(/^(\s*)<(ol|ul)>/, '$1<$2 class="checklist">');
        }

        output += segment;

        const step = level === '3' ? inner.match(/^(\d+)\.\s*([\s\S]*)$/) : null;

        if (step) {
            output += `<h${level}${attributes} class="step"><span class="step__num">${step[1]}</span><span>${step[2]}</span></h${level}>`;
            isInStep = true;
        } else {
            output += whole;
            // шаг заканчивается на любом следующем заголовке без номера
            isInStep = false;
        }

        isChecklistNext = level === '2' && CHECKLIST_HEADING.test(stripTags(inner));
        cursor = match.index + match[0].length;
    }

    let tail = decorateSegment(html.slice(cursor), isInStep, options);

    if (isChecklistNext) {
        tail = tail.replace(/^(\s*)<(ol|ul)>/, '$1<$2 class="checklist">');
    }

    return output + tail;
}
