// Usage:
//   node --use-system-ca --env-file=.env scripts/telegram.mjs check          бот, права в канале и число подписчиков
//   node --use-system-ca --env-file=.env scripts/telegram.mjs publish [N]    опубликовать до N постов, чьё время наступило
//   … telegram.mjs poll-results <id>   закрыть опрос и записать итог
//   … telegram.mjs replace-file <id>   заменить PDF в вышедшем посте;   … set-photo <png>   аватар канала
// Env: TELEGRAM_BOT_TOKEN (от @BotFather), TELEGRAM_CHANNEL (например @kvestovichok)
// Очередь: content-src/telegram/posts.json — { id, text (HTML), file?, poll?, pin?, scheduledFor, status }

import { readdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';

const QUEUE_PATH = 'content-src/telegram/posts.json';
const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHANNEL } = process.env;

if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHANNEL) {
    console.error('Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHANNEL in .env');
    process.exit(1);
}

const API = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`;

// Сетевые обрывы (ECONNRESET) в GitHub Actions бывают — повторяем запрос, а не роняем публикацию
async function fetchWithRetry(url, options, attempts = 3) {
    for (let attempt = 1; ; attempt++) {
        try {
            return await fetch(url, options);
        } catch (error) {
            if (attempt >= attempts) {
                throw error;
            }
            await new Promise((resolve) => setTimeout(resolve, 3000 * attempt));
        }
    }
}

async function callApi(method, body) {
    const isForm = body instanceof FormData;
    const response = await fetchWithRetry(`${API}/${method}`, {
        method: 'POST',
        headers: isForm ? undefined : { 'Content-Type': 'application/json' },
        body: isForm ? body : JSON.stringify(body ?? {}),
    });
    const data = await response.json();

    if (!data.ok) {
        throw new Error(`${method}: ${data.description}`);
    }

    return data.result;
}

async function check() {
    const me = await callApi('getMe');
    const chat = await callApi('getChat', { chat_id: TELEGRAM_CHANNEL });
    const member = await callApi('getChatMember', { chat_id: TELEGRAM_CHANNEL, user_id: me.id });
    const subscribers = await callApi('getChatMemberCount', { chat_id: TELEGRAM_CHANNEL });
    console.log(`Бот @${me.username}, канал «${chat.title}», статус: ${member.status}, подписчиков: ${subscribers}`);
    console.log(`Публикация: ${member.can_post_messages ? 'да' : 'нет'}, закрепление: ${member.can_pin_messages ?? member.can_edit_messages ? 'да' : 'нет'}, правка: ${member.can_edit_messages ? 'да' : 'нет'}, смена аватара: ${member.can_change_info ? 'да' : 'нет'}`);
}

// Картинка поста — пин статьи, на которую ссылается пост. Без картинки Дзен (@zen_sync_bot) переносит пост
// с пустой обложкой, и лента его почти не показывает. Свой файл — поле photo, отключить — photo: false.
async function findPhoto(post) {
    if (post.photo !== undefined) {
        return post.photo || null;
    }
    const slug = post.text.match(/kvestovichok\.ru\/[a-z-]+\/([a-z0-9-]+)\//)?.[1];
    const dir = slug && join('public/pins', slug);
    const pins = dir ? (await readdir(dir).catch(() => [])).filter((name) => name.endsWith('.png')).sort() : [];

    if (!pins.length) {
        return null;
    }
    // Разные посты об одной статье получают разные пины
    const hash = [...post.id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 0);

    return join(dir, pins[hash % pins.length]);
}

// Опрос: poll = { question, options, multiple?, correct?, explanation? }; correct — номер верного ответа с нуля (викторина).
// Текст поста идёт описанием над вариантами. Итоги: команда poll-results.
async function sendPoll({ text, poll }) {
    const isQuiz = poll.correct !== undefined;

    return callApi('sendPoll', {
        chat_id: TELEGRAM_CHANNEL,
        question: poll.question,
        options: poll.options.map((option) => ({ text: option })),
        type: isQuiz ? 'quiz' : 'regular',
        ...(text && { description: text, description_parse_mode: 'HTML' }),
        ...(poll.multiple && { allows_multiple_answers: true }),
        ...(isQuiz && { correct_option_ids: [poll.correct], explanation: poll.explanation }),
    });
}

async function sendPost(post) {
    if (post.poll) {
        return sendPoll(post);
    }

    const photo = !post.file && (await findPhoto(post));

    if (photo) {
        const form = new FormData();
        form.append('chat_id', TELEGRAM_CHANNEL);
        form.append('caption', post.text);
        form.append('parse_mode', 'HTML');
        form.append('photo', new Blob([await readFile(photo)], { type: 'image/png' }), basename(photo));

        return callApi('sendPhoto', form);
    }

    if (!post.file) {
        return callApi('sendMessage', {
            chat_id: TELEGRAM_CHANNEL,
            text: post.text,
            parse_mode: 'HTML',
            link_preview_options: { is_disabled: !post.preview },
        });
    }

    const form = new FormData();
    form.append('chat_id', TELEGRAM_CHANNEL);
    form.append('caption', post.text);
    form.append('parse_mode', 'HTML');
    form.append('document', new Blob([await readFile(post.file)], { type: 'application/pdf' }), basename(post.file));

    return callApi('sendDocument', form);
}

async function publish(limit) {
    const queue = JSON.parse(await readFile(QUEUE_PATH, 'utf8'));
    const now = Date.now();
    const due = queue.filter((post) => post.status === 'pending' && Date.parse(post.scheduledFor) <= now).slice(0, limit);

    for (const post of due) {
        try {
            const message = await sendPost(post);

            if (post.pin) {
                await callApi('pinChatMessage', { chat_id: TELEGRAM_CHANNEL, message_id: message.message_id, disable_notification: true });
            }

            Object.assign(post, { status: 'published', messageId: message.message_id, publishedAt: new Date().toISOString() });
            delete post.lastError;
            console.log(`✓ ${post.id} → сообщение ${message.message_id}`);
        } catch (error) {
            post.lastError = error.message;
            console.error(`✗ ${post.id}: ${error.message}`);
        }
    }

    await writeFile(QUEUE_PATH, `${JSON.stringify(queue, null, 2)}\n`);
    console.log(`Опубликовано ${due.filter((post) => post.status === 'published').length} из ${due.length}`);
}

// Обновить PDF в уже вышедшем посте: бот копирует людям именно этот пост, поэтому номер сообщения не меняется
async function replaceFile(id) {
    const post = JSON.parse(await readFile(QUEUE_PATH, 'utf8')).find((item) => item.id === id);

    if (!post?.file || !post.messageId) {
        throw new Error(`нет опубликованного поста с файлом: ${id}`);
    }

    const form = new FormData();
    form.append('chat_id', TELEGRAM_CHANNEL);
    form.append('message_id', String(post.messageId));
    form.append('media', JSON.stringify({ type: 'document', media: 'attach://pdf', caption: post.text, parse_mode: 'HTML' }));
    form.append('pdf', new Blob([await readFile(post.file)], { type: 'application/pdf' }), basename(post.file));
    const message = await callApi('editMessageMedia', form);
    console.log(`✓ ${id}: сообщение ${message.message_id}, ${message.document.file_name}, ${message.document.file_size} байт`);
}

// Бот видит голоса в канале, только когда закрывает опрос: команда завершает его и записывает итог в очередь
async function closePoll(id) {
    const queue = JSON.parse(await readFile(QUEUE_PATH, 'utf8'));
    const post = queue.find((item) => item.id === id);

    if (!post?.poll || !post.messageId) {
        throw new Error(`нет опубликованного опроса: ${id}`);
    }

    const result = await callApi('stopPoll', { chat_id: TELEGRAM_CHANNEL, message_id: post.messageId });
    post.poll.results = Object.fromEntries(result.options.map((option) => [option.text, option.voter_count]));
    post.poll.voters = result.total_voter_count;
    await writeFile(QUEUE_PATH, `${JSON.stringify(queue, null, 2)}\n`);
    console.log(post.poll.question, post.poll.results, `проголосовали: ${post.poll.voters}`);
}

async function setPhoto(path) {
    const form = new FormData();
    form.append('chat_id', TELEGRAM_CHANNEL);
    form.append('photo', new Blob([await readFile(path)], { type: 'image/png' }), basename(path));
    await callApi('setChatPhoto', form);
    console.log('✓ аватар канала обновлён');
}

const [command, arg] = process.argv.slice(2);

if (command === 'check') {
    await check();
} else if (command === 'publish') {
    await publish(Number(arg ?? 1));
} else if (command === 'replace-file') {
    await replaceFile(arg);
} else if (command === 'poll-results') {
    await closePoll(arg);
} else if (command === 'set-photo') {
    await setPhoto(arg);
} else {
    console.error('Команда: check | publish [N] | replace-file <id поста> | poll-results <id опроса> | set-photo <png>');
    process.exit(1);
}
