// Usage:
//   node --use-system-ca --env-file=.env scripts/pinterest.mjs boards        создать недостающие доски → pins/boards.json
//   node --use-system-ca --env-file=.env scripts/pinterest.mjs publish [N]   опубликовать до N пинов, чьё время наступило (по умолчанию 1)
//   PINTEREST_ENV=sandbox node … scripts/pinterest.mjs demo                   песочница: доска + один пин из очереди (очередь не меняется)
//   node … scripts/pinterest.mjs list                                          доски и пины аккаунта (в песочнице — тоже)
//   PINTEREST_ENV=sandbox node … scripts/pinterest.mjs cleanup                 удалить тестовые доски «API test …» из песочницы
// Env: PINTEREST_APP_ID + PINTEREST_APP_SECRET + refresh-токен (PINTEREST_REFRESH_TOKEN или .pinterest-oauth.json,
//      см. scripts/pinterest-oauth.mjs) — основной способ; иначе PINTEREST_TOKEN (готовый access token);
//      PINTEREST_SANDBOX_TOKEN — токен песочницы

import { readFile, writeFile } from 'node:fs/promises';

const IS_SANDBOX = process.env.PINTEREST_ENV === 'sandbox';
const API = IS_SANDBOX ? 'https://api-sandbox.pinterest.com/v5' : 'https://api.pinterest.com/v5';
const QUEUE_PATH = 'pins/queue.json';
const BOARDS_PATH = IS_SANDBOX ? 'pins/boards.sandbox.json' : 'pins/boards.json';

const BOARD_DESCRIPTIONS = {
    'Квесты для детей дома': 'Готовые квесты для детей дома: поиск подарка, загадки, шифры и задания по возрастам. Сценарии для печати.',
    'Конкурсы и игры на день рождения': 'Конкурсы и игры на детский день рождения дома: подвижные, за столом, для малышей и школьников.',
    'Детский праздник дома: сценарии': 'Сценарии детского праздника дома, программа дня рождения по минутам, идеи и чек-листы подготовки.',
    'Новый год с детьми: игры и идеи': 'Новогодний квест, адвент-календарь с заданиями, конкурсы на Новый год для детей и семьи.',
};

async function getRefreshToken() {
    if (process.env.PINTEREST_REFRESH_TOKEN) {
        return process.env.PINTEREST_REFRESH_TOKEN;
    }

    try {
        return JSON.parse(await readFile('.pinterest-oauth.json', 'utf8')).refreshToken;
    } catch {
        return null;
    }
}

async function refreshAccessToken(refreshToken) {
    const { PINTEREST_APP_ID, PINTEREST_APP_SECRET } = process.env;
    const response = await fetch('https://api.pinterest.com/v5/oauth/token', {
        method: 'POST',
        headers: {
            Authorization: `Basic ${Buffer.from(`${PINTEREST_APP_ID}:${PINTEREST_APP_SECRET}`).toString('base64')}`,
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken }),
    });
    const data = await response.json();

    if (!response.ok) {
        throw new Error(`oauth/token ${response.status}: ${JSON.stringify(data)}`);
    }

    return data.access_token;
}

async function resolveToken() {
    if (IS_SANDBOX) {
        return process.env.PINTEREST_SANDBOX_TOKEN ?? process.env.PINTEREST_TOKEN;
    }

    const refreshToken = await getRefreshToken();

    if (refreshToken && process.env.PINTEREST_APP_ID && process.env.PINTEREST_APP_SECRET) {
        return refreshAccessToken(refreshToken);
    }

    return process.env.PINTEREST_TOKEN;
}

const PINTEREST_TOKEN = await resolveToken();

if (!PINTEREST_TOKEN) {
    console.error('Нет токена: выполните scripts/pinterest-oauth.mjs или задайте PINTEREST_TOKEN');
    process.exit(1);
}

async function callApi(path, { method = 'GET', body } = {}) {
    const response = await fetch(`${API}${path}`, {
        method,
        headers: { Authorization: `Bearer ${PINTEREST_TOKEN}`, 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
        throw new Error(`${method} ${path} ${response.status}: ${await response.text()}`);
    }

    return response.json();
}

const readJson = async (path, fallback) => {
    try {
        return JSON.parse(await readFile(path, 'utf8'));
    } catch {
        return fallback;
    }
};

const writeJson = (path, value) => writeFile(path, `${JSON.stringify(value, null, 2)}\n`);

async function syncBoards() {
    const queue = await readJson(QUEUE_PATH, []);
    const names = new Set([...Object.keys(BOARD_DESCRIPTIONS), ...queue.map((pin) => pin.board)]);
    const { items = [] } = await callApi('/boards?page_size=100');
    const boards = Object.fromEntries(items.map((board) => [board.name, board.id]));

    for (const name of names) {
        if (boards[name]) {
            continue;
        }

        const board = await callApi('/boards', {
            method: 'POST',
            body: { name, description: BOARD_DESCRIPTIONS[name] ?? '', privacy: 'PUBLIC' },
        });
        boards[name] = board.id;
        console.log(`+ доска «${name}»`);
    }

    await writeJson(BOARDS_PATH, boards);
    console.log(`Доски: ${Object.keys(boards).length} → ${BOARDS_PATH}`);
}

async function publishDue(limit) {
    const queue = await readJson(QUEUE_PATH, []);
    const boards = await readJson(BOARDS_PATH, {});
    const now = Date.now();
    const due = queue.filter((pin) => pin.status === 'pending' && pin.scheduledFor && Date.parse(pin.scheduledFor) <= now).slice(0, limit);

    for (const pin of due) {
        const boardId = boards[pin.board];

        if (!boardId) {
            console.error(`✗ ${pin.id}: нет доски «${pin.board}» — запустите команду boards`);
            continue;
        }

        try {
            const created = await callApi('/pins', {
                method: 'POST',
                body: {
                    board_id: boardId,
                    title: pin.title,
                    description: pin.description,
                    link: pin.link,
                    alt_text: pin.altText,
                    media_source: { source_type: 'image_url', url: pin.imageUrl },
                },
            });
            Object.assign(pin, { status: 'published', pinId: created.id, publishedAt: new Date().toISOString() });
            console.log(`✓ ${pin.id} → ${created.id}`);
        } catch (error) {
            Object.assign(pin, { lastError: error.message });
            console.error(`✗ ${pin.id}: ${error.message}`);
        }
    }

    await writeJson(QUEUE_PATH, queue);
    console.log(`Опубликовано: ${due.filter((pin) => pin.status === 'published').length} из ${due.length} готовых`);
}

async function demo() {
    const queue = await readJson(QUEUE_PATH, []);
    const pin = queue.find((item) => item.status === 'pending');
    const me = await callApi('/user_account');
    console.log(`Аккаунт: ${me.username} (${API})`);
    const board = await callApi('/boards', {
        method: 'POST',
        body: { name: `API test ${new Date().toISOString().slice(0, 16)}`, description: 'Sandbox demo board', privacy: 'PUBLIC' },
    });
    console.log(`✓ Доска создана: ${board.id} «${board.name}»`);
    const created = await callApi('/pins', {
        method: 'POST',
        body: {
            board_id: board.id,
            title: pin.title,
            description: pin.description,
            link: pin.link,
            alt_text: pin.altText,
            media_source: { source_type: 'image_url', url: pin.imageUrl },
        },
    });
    console.log(`✓ Пин создан: ${created.id} «${created.title}»`);
    const fetched = await callApi(`/pins/${created.id}`);
    console.log(`Проверка GET /pins/${created.id}: ${fetched.title} | ${fetched.link}`);
}

async function list() {
    const { items: boards = [] } = await callApi('/boards?page_size=100');
    console.log(`${IS_SANDBOX ? 'Песочница' : 'Аккаунт'}: ${boards.length} досок`);

    for (const board of boards) {
        const { items: pins = [] } = await callApi(`/boards/${board.id}/pins?page_size=100`);
        console.log(`\n«${board.name}» — ${pins.length} пин.`);
        pins.forEach((pin) => console.log(`  • ${pin.title} → ${(pin.link ?? '').split('?')[0]}`));
    }
}

async function cleanup() {
    if (!IS_SANDBOX) {
        throw new Error('cleanup работает только в песочнице (PINTEREST_ENV=sandbox)');
    }

    const { items: boards = [] } = await callApi('/boards?page_size=100');

    for (const board of boards.filter((item) => item.name.startsWith('API test'))) {
        await fetch(`${API}/boards/${board.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${PINTEREST_TOKEN}` } });
        console.log(`- «${board.name}»`);
    }
}

// Аналитика аккаунта за N дней: показы, сохранения, клики по пину и переходы на сайт + топ пинов по переходам.
// Pinterest отдаёт данные с задержкой ~2 дня, поэтому период заканчивается позавчера.
async function stats(days) {
    const day = (offset) => new Date(Date.now() - offset * 864e5).toISOString().slice(0, 10);
    const [start, end] = [day(days + 1), day(2)];
    const metrics = 'IMPRESSION,SAVE,PIN_CLICK,OUTBOUND_CLICK';
    const { all } = await callApi(`/user_account/analytics?start_date=${start}&end_date=${end}&metric_types=${metrics}`);
    const total = all.summary_metrics;
    const pct = (part, whole) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : '—');
    console.log(`Pinterest ${start} — ${end}:`);
    console.log(`  показы ${total.IMPRESSION}, сохранения ${total.SAVE} (${pct(total.SAVE, total.IMPRESSION)}), ` +
        `клики по пину ${total.PIN_CLICK}, переходы на сайт ${total.OUTBOUND_CLICK} (${pct(total.OUTBOUND_CLICK, total.IMPRESSION)} показов)`);

    const queue = await readJson(QUEUE_PATH, []);
    const byPinId = new Map(queue.filter((pin) => pin.pinId).map((pin) => [pin.pinId, pin]));
    const { pins = [] } = await callApi(
        `/user_account/analytics/top_pins?start_date=${start}&end_date=${end}&sort_by=OUTBOUND_CLICK&metric_types=${metrics}&num_of_pins=15`,
    );
    console.table(
        pins.map(({ pin_id: id, metrics: m }) => ({
            пин: byPinId.get(id)?.title ?? id,
            статья: byPinId.get(id)?.article ?? '',
            показы: m.IMPRESSION,
            сохр: m.SAVE,
            переходы: m.OUTBOUND_CLICK,
        })),
    );
}

const [command, arg] = process.argv.slice(2);

if (command === 'boards') {
    await syncBoards();
} else if (command === 'list') {
    await list();
} else if (command === 'cleanup') {
    await cleanup();
} else if (command === 'demo') {
    await demo();
} else if (command === 'publish') {
    await publishDue(Number(arg ?? 1));
} else if (command === 'stats') {
    await stats(Number(arg ?? 7));
} else {
    console.error('Команда: boards | publish [N] | stats [дней] | demo | list | cleanup');
    process.exit(1);
}
