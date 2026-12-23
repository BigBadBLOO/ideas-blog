// Usage: node --use-system-ca --env-file=.env scripts/bot-stats.mjs [days=7]
// Воронка бота @kvestovichok_bot за N полных дней до вчера (как в yandex-stats.mjs) из KV kvestovichok-bot-stats (пишет bot/worker.js).
// Env: CF_ACCOUNT_ID, CF_API_TOKEN

const { CF_ACCOUNT_ID, CF_API_TOKEN } = process.env;

if (!CF_ACCOUNT_ID || !CF_API_TOKEN) {
    console.error('Set CF_ACCOUNT_ID and CF_API_TOKEN in .env');
    process.exit(1);
}

const API = `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/storage/kv/namespaces`;
const headers = { Authorization: `Bearer ${CF_API_TOKEN}` };
const EVENTS = {
    start_quest: 'Пришли с сайта за квестом (/start <квест>)',
    start_ref: 'Пришли по ссылке от другого родителя',
    start: 'Открыли бота без квеста',
    gate: 'Попросили подписаться',
    check_fail: '«Я подписался», но подписки нет',
    delivered_new: 'Подписались и получили квест',
    delivered: 'Уже были подписаны, получили квест',
    channel_join: 'Подписались на канал (всего, любым путём)',
    channel_leave: 'Отписались от канала',
    comment: 'Комментарии под постами канала',
    group_message: 'Все сообщения в группе обсуждений (вкл. копии постов)',
};

const days = Number(process.argv[2] ?? 7);
const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
const today = new Date().toISOString().slice(0, 10);

const namespaces = (await (await fetch(`${API}?per_page=100`, { headers })).json()).result;
const namespace = namespaces.find((item) => item.title === 'kvestovichok-bot-stats');

if (!namespace) {
    console.error('KV kvestovichok-bot-stats не найден — задеплойте бота: node scripts/bot-deploy.mjs');
    process.exit(1);
}

const { result: keys } = await (await fetch(`${API}/${namespace.id}/keys?limit=1000`, { headers })).json();
const totals = Object.fromEntries(Object.keys(EVENTS).map((event) => [event, 0]));

for (const { name } of keys.filter((key) => /^\d{4}-\d{2}-\d{2}:/.test(key.name) && key.name.slice(0, 10) >= since && key.name.slice(0, 10) < today)) {
    const event = name.slice(11);
    totals[event] = (totals[event] ?? 0) + Number(await (await fetch(`${API}/${namespace.id}/values/${encodeURIComponent(name)}`, { headers })).text());
}

console.log(`Бот за ${days} дн. (с ${since}):`);
console.table(Object.entries(totals).map(([event, value]) => ({ шаг: EVENTS[event] ?? event, раз: value })));
