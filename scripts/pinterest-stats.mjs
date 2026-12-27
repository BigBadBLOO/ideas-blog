// Usage: node --use-system-ca --env-file=.env scripts/pinterest-stats.mjs [days=7]
// Pinterest за N полных дней до вчера: аккаунт в целом, пины-лидеры и сравнение шаблонов картинок (поле template в pins/queue.json).
// Env: PINTEREST_APP_ID, PINTEREST_APP_SECRET, PINTEREST_REFRESH_TOKEN или .pinterest-oauth.json
import { readFile } from 'node:fs/promises';

const { PINTEREST_APP_ID, PINTEREST_APP_SECRET, PINTEREST_REFRESH_TOKEN } = process.env;
const refreshToken = PINTEREST_REFRESH_TOKEN ?? JSON.parse(await readFile('.pinterest-oauth.json', 'utf8')).refreshToken;
const API = 'https://api.pinterest.com/v5';
const auth = await (
    await fetch(`${API}/oauth/token`, {
        method: 'POST',
        headers: {
            Authorization: `Basic ${Buffer.from(`${PINTEREST_APP_ID}:${PINTEREST_APP_SECRET}`).toString('base64')}`,
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken }),
    })
).json();

// Pinterest пускает около 100 запросов аналитики в минуту: на 429 ждём и повторяем
async function get(path, attempts = 4) {
    const response = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${auth.access_token}` } });

    if (response.status === 429 && attempts > 1) {
        await new Promise((resolve) => setTimeout(resolve, 20_000));

        return get(path, attempts - 1);
    }

    if (!response.ok) {
        throw new Error(`${path.split('?')[0]} ${response.status}: ${(await response.text()).slice(0, 200)}`);
    }

    return response.json();
}

const days = Number(process.argv[2] ?? 7);
const date = (ago) => new Date(Date.now() - ago * 864e5).toISOString().slice(0, 10);
const range = `start_date=${date(days)}&end_date=${date(1)}`;
const METRICS = ['IMPRESSION', 'OUTBOUND_CLICK', 'SAVE'];
const account = await get(`/user_account/analytics?${range}&metric_types=${METRICS.join(',')}`);
console.log(`Аккаунт ${date(days)} — ${date(1)}:`, account.all.summary_metrics);
console.table(account.all.daily_metrics.map(({ date: day, metrics = {}, data_status: status }) => ({ день: day, показы: metrics.IMPRESSION, переходы: metrics.OUTBOUND_CLICK, данные: status })));

const queue = JSON.parse(await readFile('pins/queue.json', 'utf8')).filter((pin) => pin.pinId);
const rows = [];
// сначала новые: они нужны для сравнения шаблонов
const tasks = queue.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
await Promise.all(
    Array.from({ length: 5 }, async () => {
        for (let pin = tasks.shift(); pin; pin = tasks.shift()) {
            try {
                const { all } = await get(`/pins/${pin.pinId}/analytics?${range}&metric_types=${METRICS.join(',')}`);
                const { IMPRESSION: shows = 0, OUTBOUND_CLICK: clicks = 0, SAVE: saves = 0 } = all.summary_metrics ?? {};
                rows.push({ id: pin.id, template: pin.template ?? 'до 23.12', published: pin.publishedAt.slice(0, 10), shows, clicks, saves });
            } catch (error) {
                console.error(`${pin.id}: ${error.message}`);
            }
        }
    }),
);
rows.sort((a, b) => b.shows - a.shows);
console.log('\nЛидеры:');
console.table(rows.slice(0, 12));
console.log('\nНовые пины (с шаблоном):');
console.table(rows.filter((row) => row.template !== 'до 23.12'));
const byTemplate = {};

for (const { template, shows, clicks } of rows) {
    const total = (byTemplate[template] ??= { пинов: 0, показы: 0, переходы: 0 });
    total.пинов += 1;
    total.показы += shows;
    total.переходы += clicks;
}

console.log('\nПо шаблонам:');
console.table(byTemplate);
