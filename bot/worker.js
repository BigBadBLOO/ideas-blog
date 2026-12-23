// Бот @kvestovichok_bot: выдаёт PDF-квесты подписчикам канала.
// Работает как Cloudflare Worker (вебхук Telegram), деплой — scripts/bot-deploy.mjs.
// Не в Яндекс Облаке: связь между российскими облаками и серверами Telegram заблокирована в обе стороны.
// Сайт ведёт на t.me/kvestovichok_bot?start=<slug товара>. Бот проверяет подписку на канал и копирует
// пользователю пост канала с PDF — файлы отдельно не храним.
// Env: TELEGRAM_BOT_TOKEN (секрет), TELEGRAM_CHANNEL (@kvestovichok), STATS (KV: счётчики воронки, см. scripts/bot-stats.mjs)

// slug товара на сайте → пост канала с PDF (messageId из content-src/telegram/posts.json)
const QUESTS = {
    'novogodnij-kvest-pismo-deda-moroza': { title: 'Письмо Деда Мороза', ages: '5–9 лет', messageId: 8 },
    'advent-kalendar-31-zadanie': { title: 'Адвент-календарь: 31 задание', ages: '3–10 лет', messageId: 9 },
    'mini-kvest-tajna-propavshego-podarka': { title: 'Тайна пропавшего подарка', ages: '5–10 лет', messageId: 4 },
    'piratskij-kvest-sokrovishcha-kapitana': { title: 'Сокровища капитана Бороды', ages: '5–7 лет', messageId: 6 },
    'kvest-sekretnye-agenty': { title: 'Секретные агенты', ages: '8–12 лет', messageId: 7 },
};

const SUBSCRIBED = new Set(['creator', 'administrator', 'member']);

// Секрет вебхука выводим из токена — его не нужно хранить отдельно (тот же расчёт в bot-deploy.mjs)
async function webhookSecret(token) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`webhook:${token}`));

    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

const questButtons = () =>
    Object.entries(QUESTS).map(([slug, quest]) => [{ text: `${quest.title} · ${quest.ages}`, callback_data: `get:${slug}` }]);

// «Отправить другому родителю»: Telegram откроет выбор чата с готовым текстом и ссылкой на этот же квест.
// Хвост _ref в ссылке отличает пришедших по совету от пришедших с сайта (счётчик start_ref)
const REF_SUFFIX = '_ref';

function shareButton(slug) {
    const link = `https://t.me/kvestovichok_bot?start=${slug}${REF_SUFFIX}`;
    const text = `Квест для детей «${QUESTS[slug].title}», ${QUESTS[slug].ages}. Бесплатный PDF: распечатать и играть дома.`;

    return { text: 'Отправить другому родителю', url: `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}` };
}

// Счётчики воронки по дням: «<дата>:<событие>» → число. Гонка при одновременных апдейтах возможна, для
// наших объёмов это погрешность в единицы.
async function track(stats, event) {
    if (!stats) {
        return;
    }
    const key = `${new Date().toISOString().slice(0, 10)}:${event}`;
    await stats.put(key, String(Number((await stats.get(key)) ?? 0) + 1));
}

function createBot({ TELEGRAM_BOT_TOKEN, TELEGRAM_CHANNEL, STATS }, waitUntil = () => {}) {
    const count = (event) => waitUntil(track(STATS, event).catch(() => {}));
    const channelUrl = `https://t.me/${TELEGRAM_CHANNEL.replace(/^@/, '')}`;

    async function callApi(method, body) {
        const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/${method}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        const data = await response.json();

        if (!data.ok) {
            throw new Error(`${method}: ${data.description}`);
        }

        return data.result;
    }

    async function isSubscribed(userId) {
        const member = await callApi('getChatMember', { chat_id: TELEGRAM_CHANNEL, user_id: userId });

        return SUBSCRIBED.has(member.status) || (member.status === 'restricted' && member.is_member);
    }

    function sendMenu(chatId) {
        return callApi('sendMessage', {
            chat_id: chatId,
            text: 'Привет! Это бот «Квестовичка». Какой квест для печати прислать?',
            reply_markup: { inline_keyboard: questButtons() },
        });
    }

    // Кнопки меню — get:<slug>, кнопка «Я подписался» — chk:<slug>: для неё инструкция уже на экране,
    // повторять её не нужно, хватит всплывающего предупреждения (prompt: false)
    async function deliver(chatId, userId, slug, { prompt = true } = {}) {
        const quest = QUESTS[slug];

        if (!(await isSubscribed(userId))) {
            count(prompt ? 'gate' : 'check_fail');

            if (!prompt) {
                return false;
            }

            await callApi('sendMessage', {
                chat_id: chatId,
                text:
                    `Квест «${quest.title}» — бесплатно для подписчиков канала «Квестовичок».\n\n` +
                    '1. Подпишитесь на канал — там к каждому празднику новые игры и задания.\n' +
                    '2. Вернитесь сюда и нажмите «Я подписался — получить квест».',
                reply_markup: {
                    inline_keyboard: [
                        [{ text: 'Подписаться на канал', url: channelUrl }],
                        [{ text: 'Я подписался — получить квест', callback_data: `chk:${slug}` }],
                    ],
                },
            });

            return false;
        }

        // delivered_new — выдали после «Я подписался», то есть подписка пришла через бота
        count(prompt ? 'delivered' : 'delivered_new');
        await callApi('copyMessage', { chat_id: chatId, from_chat_id: TELEGRAM_CHANNEL, message_id: quest.messageId });
        await callApi('sendMessage', {
            chat_id: chatId,
            text: 'Готово! Распечатайте и играйте.\n\nЕсли у друзей тоже есть дети, перешлите им этот квест. Другие квесты — ниже.',
            reply_markup: {
                inline_keyboard: [[shareButton(slug)], ...questButtons().filter(([button]) => button.callback_data !== `get:${slug}`)],
            },
        });

        return true;
    }

    // Комментарии из группы обсуждений канала сохраняем в KV (comment:<дата>:<id>) — Bot API не умеет читать
    // историю чата. Разбор и ответы — на еженедельном аудите: scripts/comments.mjs. Бот должен быть админом группы,
    // иначе Telegram не присылает ему обычные сообщения.
    async function saveComment(message) {
        count('group_message');

        // Копии постов канала (is_automatic_forward) — не комментарии. Сообщения владельца «от имени канала» сохраняем:
        // это наши ответы, по ним видно, на что уже ответили.
        // От имени канала/анонимного админа Telegram подставляет служебного бота в from — такие сообщения не отсеиваем
        const isRealBot = message.from?.is_bot && !message.sender_chat;

        if (!STATS || message.is_automatic_forward || isRealBot) {
            return;
        }
        const root = message.reply_to_message;
        const comment = {
            chatId: message.chat.id,
            messageId: message.message_id,
            date: new Date(message.date * 1000).toISOString(),
            author: message.sender_chat?.title ?? [message.from?.first_name, message.from?.last_name].filter(Boolean).join(' '),
            username: message.from?.username,
            text: message.text ?? message.caption ?? '[фото, стикер или файл]',
            // Пост канала, под которым комментарий; для ответа на другой комментарий — его текст
            postId: root?.is_automatic_forward ? root.forward_origin?.message_id : undefined,
            replyTo: root && !root.is_automatic_forward ? (root.text ?? root.caption ?? '').slice(0, 200) : undefined,
        };
        count('comment');
        await STATS.put(`comment:${comment.date.slice(0, 10)}:${message.message_id}`, JSON.stringify(comment));
    }

    return async function handleUpdate(update) {
        // Подписки и отписки канала (бот — админ канала, allowed_updates включает chat_member)
        if (update.chat_member) {
            const { old_chat_member: before, new_chat_member: after } = update.chat_member;
            const wasIn = SUBSCRIBED.has(before.status) || (before.status === 'restricted' && before.is_member);
            const isIn = SUBSCRIBED.has(after.status) || (after.status === 'restricted' && after.is_member);

            if (wasIn !== isIn) {
                count(isIn ? 'channel_join' : 'channel_leave');
            }

            return;
        }

        if (update.message && update.message.chat.type !== 'private') {
            return saveComment(update.message);
        }

        if (update.message?.text) {
            const { chat, from, text } = update.message;
            const rawPayload = text.startsWith('/start') ? text.split(/\s+/)[1] : undefined;
            const isReferral = Boolean(rawPayload?.endsWith(REF_SUFFIX));
            const payload = isReferral ? rawPayload.slice(0, -REF_SUFFIX.length) : rawPayload;

            if (text.startsWith('/start')) {
                count(!payload || !QUESTS[payload] ? 'start' : isReferral ? 'start_ref' : 'start_quest');
            }

            return payload && QUESTS[payload] ? deliver(chat.id, from.id, payload) : sendMenu(chat.id);
        }

        if (update.callback_query) {
            const { id, data, from, message } = update.callback_query;
            const [action, slug] = (data ?? '').split(':');

            if (!QUESTS[slug] || !message || !['get', 'chk'].includes(action)) {
                return callApi('answerCallbackQuery', { callback_query_id: id });
            }

            const delivered = await deliver(message.chat.id, from.id, slug, { prompt: action === 'get' });

            return callApi('answerCallbackQuery', {
                callback_query_id: id,
                ...(delivered || action === 'get'
                    ? {}
                    : { text: 'Подписка пока не видна — подпишитесь на канал и нажмите ещё раз', show_alert: true }),
            });
        }
    };
}

export default {
    async fetch(request, env, ctx) {
        if (request.method !== 'POST' || request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== (await webhookSecret(env.TELEGRAM_BOT_TOKEN))) {
            return new Response('forbidden', { status: 403 });
        }

        try {
            await createBot(env, (promise) => ctx.waitUntil(promise))(await request.json());
        } catch (error) {
            // Отвечаем 200, чтобы Telegram не повторял апдейт бесконечно; ошибка остаётся в логах воркера
            console.error(error.message);
        }

        return new Response('');
    },

    // Cron Cloudflare срабатывает вовремя, а cron GitHub — с опозданием до суток.
    // Поэтому по расписанию воркер сам запускает workflow публикации (workflow_dispatch).
    async scheduled(event, env, ctx) {
        const workflow = SCHEDULE[event.cron];

        if (!workflow || !env.GITHUB_DISPATCH_TOKEN) {
            return;
        }

        ctx.waitUntil(
            fetch(`https://api.github.com/repos/${GITHUB_REPO}/actions/workflows/${workflow}/dispatches`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${env.GITHUB_DISPATCH_TOKEN}`,
                    Accept: 'application/vnd.github+json',
                    'User-Agent': 'kvestovichok-bot',
                },
                body: JSON.stringify({ ref: 'main' }),
            }).then(async (response) => {
                if (!response.ok) {
                    console.error(`dispatch ${workflow}: ${response.status} ${await response.text()}`);
                }
            }),
        );
    },
};

const GITHUB_REPO = 'BigBadBLOO/ideas-blog';

// cron (UTC) → workflow; те же cron прописаны в CRONS в scripts/bot-deploy.mjs
const SCHEDULE = {
    '0 6 * * *': 'publish-telegram.yml', // 09:00 МСК — пост дня в Telegram и ВК
    '15 6,11,17 * * *': 'publish-pins.yml', // 09:15, 14:15, 20:15 МСК — пины
};
