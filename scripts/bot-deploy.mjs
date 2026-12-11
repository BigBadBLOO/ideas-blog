// Usage: node --use-system-ca --env-file=.env scripts/bot-deploy.mjs [--profile]   (--profile — только имя и описание)
// Деплой бота @kvestovichok_bot (bot/worker.js) в Cloudflare Workers через REST API и подключение вебхука Telegram.
// Env: CF_ACCOUNT_ID, CF_API_TOKEN (шаблон «Edit Cloudflare Workers»), TELEGRAM_BOT_TOKEN

import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const WORKER = 'kvestovichok-bot';
const CHANNEL = '@kvestovichok';
const { CF_ACCOUNT_ID, CF_API_TOKEN, TELEGRAM_BOT_TOKEN } = process.env;

if (!CF_ACCOUNT_ID || !CF_API_TOKEN || !TELEGRAM_BOT_TOKEN) {
    console.error('Set CF_ACCOUNT_ID, CF_API_TOKEN and TELEGRAM_BOT_TOKEN in .env');
    process.exit(1);
}

const API = `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}`;

async function cloudflare(path, { method = 'GET', body, json } = {}) {
    const response = await fetch(`${API}${path}`, {
        method,
        headers: { Authorization: `Bearer ${CF_API_TOKEN}`, ...(json ? { 'Content-Type': 'application/json' } : {}) },
        body: json ? JSON.stringify(json) : body,
        signal: AbortSignal.timeout(60_000),
    });
    const data = await response.json();

    if (!data.success) {
        throw new Error(`${method} ${path}: ${data.errors?.map((error) => error.message).join('; ')}`);
    }

    return data.result;
}

// Профиль бота — всё, что человек видит до нажатия «Запустить» (страница t.me и пустой чат).
// Пока он был пуст, до старта доходила треть переходов с сайта: 55 кликов → 19 стартов (неделя до 05.12).
const PROFILE = {
    name: 'Квестовичок — квесты для печати',
    short_description: 'Бесплатные квесты для детского праздника дома: PDF для печати. Нажмите «Запустить».',
    description:
        'Пришлю готовый квест для детского праздника в PDF — бесплатно.\n\n' +
        'Нажмите «Запустить» внизу экрана, и через секунду квест будет в этом чате. ' +
        'Распечатайте, спрячьте записки по квартире — и праздник готов.',
};

async function setProfile() {
    for (const [method, field] of [
        ['setMyName', 'name'],
        ['setMyShortDescription', 'short_description'],
        ['setMyDescription', 'description'],
    ]) {
        const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/${method}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ [field]: PROFILE[field] }),
        });
        const data = await response.json();

        if (!data.ok) {
            throw new Error(`${method}: ${data.description}`);
        }
    }
    console.log('✓ Профиль бота: имя и описание');
}

if (process.argv.includes('--profile')) {
    await setProfile();
    process.exit(0);
}

// KV для счётчиков воронки бота (scripts/bot-stats.mjs); создаётся при первом деплое
async function statsNamespace() {
    const title = `${WORKER}-stats`;
    const namespaces = await cloudflare('/storage/kv/namespaces?per_page=100');
    const existing = namespaces.find((namespace) => namespace.title === title);

    return existing?.id ?? (await cloudflare('/storage/kv/namespaces', { method: 'POST', json: { title } })).id;
}

try {
    const statsId = await statsNamespace();
    const form = new FormData();
    form.append(
        'metadata',
        JSON.stringify({
            main_module: 'worker.js',
            compatibility_date: '2026-11-01',
            bindings: [
                { type: 'plain_text', name: 'TELEGRAM_CHANNEL', text: CHANNEL },
                { type: 'secret_text', name: 'TELEGRAM_BOT_TOKEN', text: TELEGRAM_BOT_TOKEN },
                { type: 'kv_namespace', name: 'STATS', namespace_id: statsId },
            ],
        }),
    );
    form.append('worker.js', new Blob([await readFile('bot/worker.js')], { type: 'application/javascript+module' }), 'worker.js');
    await cloudflare(`/workers/scripts/${WORKER}`, { method: 'PUT', body: form });
    console.log('✓ Воркер загружен');

    await cloudflare(`/workers/scripts/${WORKER}/subdomain`, { method: 'POST', json: { enabled: true } });
    const { subdomain } = await cloudflare('/workers/subdomain');
    const url = `https://${WORKER}.${subdomain}.workers.dev`;

    const secret = createHash('sha256').update(`webhook:${TELEGRAM_BOT_TOKEN}`).digest('hex').slice(0, 32);
    const webhook = await (
        await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url, secret_token: secret, allowed_updates: ['message', 'callback_query', 'chat_member'], drop_pending_updates: true }),
        })
    ).json();

    if (!webhook.ok) {
        throw new Error(`setWebhook: ${webhook.description}`);
    }

    await setProfile();
    console.log(`✓ Бот развёрнут: ${url}`);
    console.log('  Проверка: https://t.me/kvestovichok_bot?start=mini-kvest-tajna-propavshego-podarka');
} catch (error) {
    console.error(`✗ ${error.message}`);
    process.exit(1);
}
