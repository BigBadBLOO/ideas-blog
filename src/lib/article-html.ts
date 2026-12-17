// Оформление статьи при сборке (вариант «игровой», research/design/variant-a.png):
// - «### 7. Название» → шаг с номером в кружке и пунктирным маршрутом между шагами;
// - цитата внутри шага → «записка» на бумаге (в квестах — с линией отреза);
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
        const [whole, level, attributes, inner] = match;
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
        cursor = match.index + whole.length;
    }

    let tail = decorateSegment(html.slice(cursor), isInStep, options);

    if (isChecklistNext) {
        tail = tail.replace(/^(\s*)<(ol|ul)>/, '$1<$2 class="checklist">');
    }

    return output + tail;
}

// «Новогодний квест…: 12 загадок и письмо…» → выделяем «12 загадок» маркером
export function splitTitleHighlight(title: string): [string, string, string] {
    const match = title.match(/:\s*(\d+\s+[а-яё]+)/i) ?? title.match(/^(\d+\s+[а-яё]+)/i);

    if (!match || match.index === undefined) {
        return [title, '', ''];
    }

    const start = title.indexOf(match[1], match.index);

    return [title.slice(0, start), match[1], title.slice(start + match[1].length)];
}
