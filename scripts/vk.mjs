// Usage:
//   node --use-system-ca --env-file=.env scripts/vk.mjs check               проверить ключ, группу и число подписчиков
//   node --use-system-ca --env-file=.env scripts/vk.mjs preview <id>        показать, как пост из очереди будет выглядеть в ВК
//   node --use-system-ca --env-file=.env scripts/vk.mjs publish [N]         повторить в ВК до N постов, уже вышедших в Telegram
//   node --use-system-ca --env-file=.env scripts/vk.mjs stats [days=7]        охват, посетители и просмотры постов (нужен вход VK ID)
// Env: VK_GROUP_TOKEN (ключ сообщества с правом «стена»), VK_GROUP_ID (число), VK_APP_ID + .vk-oauth.json (личный вход VK ID, только для stats)
// Очередь общая с Telegram: content-src/telegram/posts.json. В ВК уходят посты без файла и опроса, вышедшие в Telegram
// не раньше VK_SINCE; после публикации у поста появляется vkPostId.
// Ключ сообщества не умеет загружать фото на стену, поэтому картинка поста — превью ссылки на статью (og:image).

import { readFile, writeFile } from 'node:fs/promises';
import { getUserToken } from './lib/vk-auth.mjs';

const QUEUE_PATH = 'content-src/telegram/posts.json';
const VK_SINCE = '2026-11-11T16:00';
const API_VERSION = '5.199';
const { VK_GROUP_TOKEN, VK_GROUP_ID } = process.env;

if (!VK_GROUP_TOKEN || !VK_GROUP_ID) {
    console.error('Set VK_GROUP_TOKEN and VK_GROUP_ID in .env');
    process.exit(1);
}

async function callApi(method, params, token = VK_GROUP_TOKEN) {
    const response = await fetch(`https://api.vk.com/method/${method}`, {
        method: 'POST',
        body: new URLSearchParams({ ...params, access_token: token, v: API_VERSION }),
        signal: AbortSignal.timeout(20_000),
    });
    const data = await response.json();

    if (data.error) {
        throw new Error(`${method}: ${data.error.error_code} ${data.error.error_msg}`);
    }

    return data.response;
}

const decodeEntities = (text) =>
    text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

// В ссылки на сайт добавляем utm_source=vk, чтобы переходы из ВК были видны в Метрике отдельно
const withUtm = (url) => {
    if (!url.includes('kvestovichok.ru')) {
        return url;
    }

    const parsed = new URL(url);
    parsed.searchParams.set('utm_source', 'vk');
    parsed.searchParams.set('utm_medium', 'post');

    return parsed.href;
};

// Telegram-HTML → простой текст ВК: ссылки раскрываем, спойлеры-ответы переносим в конец поста
export function toVkText(html) {
    const answers = [];
    let text = html
        .replace(/<tg-spoiler>([\s\S]*?)<\/tg-spoiler>/g, (_, answer) => {
            answers.push(answer);
            return 'в конце поста';
        })
        .replace(/<a href="([^"]+)">([\s\S]*?)<\/a>/g, (_, url, label) => `${label} — ${url}`)
        .replace(/<[^>]+>/g, '');

    if (answers.length) {
        text += `\n\n.\n.\n.\nОтвет: ${answers.join('; ')}`;
    }

    return decodeEntities(text).replace(/https:\/\/kvestovichok\.ru[^\s)»]*/g, withUtm);
}

const firstSiteLink = (text) => text.match(/https:\/\/kvestovichok\.ru[^\s)»]*/)?.[0];

function buildPost(post) {
    const message = toVkText(post.text);
    const link = firstSiteLink(message);

    return { message, ...(link ? { attachments: link } : {}) };
}

async function check() {
    const [group] = (await callApi('groups.getById', { group_id: VK_GROUP_ID, fields: 'members_count' })).groups;
    const { permissions } = await callApi('groups.getTokenPermissions', {});
    const names = permissions.map((permission) => permission.name);
    console.log(`Группа «${group.name}» (vk.com/${group.screen_name}), подписчиков: ${group.members_count ?? '?'}, права ключа: ${names.join(', ')}`);

    if (!names.includes('wall')) {
        throw new Error('У ключа нет права «стена» — пересоздайте ключ в «Управление → Работа с API»');
    }
}

async function preview(id) {
    const queue = JSON.parse(await readFile(QUEUE_PATH, 'utf8'));
    const post = queue.find((item) => item.id === id);

    if (!post) {
        throw new Error(`Пост ${id} не найден в очереди`);
    }

    const { message, attachments } = buildPost(post);
    console.log(`${message}\n\n[превью ссылки: ${attachments ?? 'нет'}]`);
}

async function publish(limit) {
    const queue = JSON.parse(await readFile(QUEUE_PATH, 'utf8'));
    const due = queue
        .filter((post) => post.status === 'published' && !post.file && !post.poll && !post.vkPostId && post.scheduledFor >= VK_SINCE)
        .slice(0, limit);

    for (const post of due) {
        try {
            const params = { owner_id: `-${VK_GROUP_ID}`, from_group: 1, ...buildPost(post) };
            // ВК отклоняет превью ссылки, если картинка страницы мельче его минимума (link_photo_sizing_rule) — тогда без превью
            const { post_id: postId } = await callApi('wall.post', params).catch((error) => {
                if (!params.attachments || !error.message.includes('link_photo')) {
                    throw error;
                }

                delete params.attachments;

                return callApi('wall.post', params);
            });
            Object.assign(post, { vkPostId: postId, vkPublishedAt: new Date().toISOString() });
            delete post.vkLastError;
            console.log(`✓ ${post.id} → vk.com/wall-${VK_GROUP_ID}_${postId}`);
        } catch (error) {
            post.vkLastError = error.message;
            console.error(`✗ ${post.id}: ${error.message}`);
        }
    }

    await writeFile(QUEUE_PATH, `${JSON.stringify(queue, null, 2)}\n`);
    console.log(`В ВК опубликовано ${due.filter((post) => post.vkPostId).length} из ${due.length}`);
}

// Статистика группы и просмотры постов: ключ сообщества их не видит, нужен личный токен администратора
// группы: VK ID (scripts/vk-oauth.mjs → .vk-oauth.json), запасной вариант — VK_USER_TOKEN.
async function stats(days) {
    const VK_USER_TOKEN = await getUserToken();

    if (!VK_USER_TOKEN) {
        throw new Error('Нет личного токена ВК — войдите через VK ID: node --use-system-ca --env-file=.env scripts/vk-oauth.mjs');
    }
    const now = Math.floor(Date.now() / 1000);
    // stats.get для маленьких групп отвечает «Internal server error» — тогда показываем только посты
    try {
        const periods = await callApi(
            'stats.get',
            { group_id: VK_GROUP_ID, timestamp_from: now - days * 86400, timestamp_to: now, interval: 'all', extended: 1 },
            VK_USER_TOKEN,
        );
        const { reach = {}, visitors = {}, activity = {} } = periods[0] ?? {};
        console.log(`ВК за ${days} дн.: охват ${reach.reach ?? 0} (подписчики ${reach.reach_subscribers ?? 0}), ` +
            `посетители ${visitors.visitors ?? 0}, просмотры ${visitors.views ?? 0}, ` +
            `подписались ${activity.subscribed ?? 0}, отписались ${activity.unsubscribed ?? 0}`);
    } catch (error) {
        console.log(`Статистика группы недоступна (${error.message}) — только посты`);
    }

    const { items } = await callApi('wall.get', { owner_id: `-${VK_GROUP_ID}`, count: 50 }, VK_USER_TOKEN);
    const recent = items.filter((item) => item.date >= now - days * 86400);
    const sum = (field) => recent.reduce((total, item) => total + (item[field]?.count ?? 0), 0);
    console.log(`Постов за ${days} дн.: ${recent.length}, просмотры ${sum('views')} ` +
        `(в среднем ${recent.length ? Math.round(sum('views') / recent.length) : 0}), лайки ${sum('likes')}, репосты ${sum('reposts')}`);
    console.table(
        recent.map((item) => ({
            дата: new Date(item.date * 1000).toISOString().slice(5, 10),
            пост: item.text.split('\n')[0].slice(0, 45),
            просмотры: item.views?.count ?? 0,
            лайки: item.likes?.count ?? 0,
            репосты: item.reposts?.count ?? 0,
        })),
    );
}

const [command, arg] = process.argv.slice(2);

try {
    if (command === 'check') {
        await check();
    } else if (command === 'preview') {
        await preview(arg);
    } else if (command === 'publish') {
        await publish(Number(arg ?? 1));
    } else if (command === 'stats') {
        await stats(Number(arg ?? 7));
    } else {
        console.error('Команда: check | preview <id> | publish [N] | stats [дней]');
        process.exit(1);
    }
} catch (error) {
    console.error(`✗ ${error.message}`);
    process.exit(1);
}
