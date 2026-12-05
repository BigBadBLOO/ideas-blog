// Usage:
//   node --use-system-ca --env-file=.env scripts/comments.mjs [days=7]                комментарии под постами канала
//   node --use-system-ca --env-file=.env scripts/comments.mjs reply <messageId> "текст"  ответить от имени бота
//   node --use-system-ca --env-file=.env scripts/comments.mjs mark <messageId> ["текст"]  отметить отвеченным (ответили вручную)
// Комментарии сохраняет бот (bot/worker.js → KV kvestovichok-bot-stats, ключи comment:<дата>:<id>).
// Env: CF_ACCOUNT_ID, CF_API_TOKEN, TELEGRAM_BOT_TOKEN, TELEGRAM_CHANNEL

const { CF_ACCOUNT_ID, CF_API_TOKEN, TELEGRAM_BOT_TOKEN, TELEGRAM_CHANNEL } = process.env;

if (!CF_ACCOUNT_ID || !CF_API_TOKEN || !TELEGRAM_BOT_TOKEN || !TELEGRAM_CHANNEL) {
    console.error('Set CF_ACCOUNT_ID, CF_API_TOKEN, TELEGRAM_BOT_TOKEN and TELEGRAM_CHANNEL in .env');
    process.exit(1);
}

const KV = `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/storage/kv/namespaces`;
const headers = { Authorization: `Bearer ${CF_API_TOKEN}` };
const channel = TELEGRAM_CHANNEL.replace(/^@/, '');

const namespaces = (await (await fetch(`${KV}?per_page=100`, { headers })).json()).result;
const namespaceId = namespaces.find((item) => item.title === 'kvestovichok-bot-stats')?.id;

if (!namespaceId) {
    console.error('KV kvestovichok-bot-stats не найден — задеплойте бота: scripts/bot-deploy.mjs');
    process.exit(1);
}

const kvGet = async (key) => (await fetch(`${KV}/${namespaceId}/values/${encodeURIComponent(key)}`, { headers })).json();
async function kvPut(key, value) {
    const response = await fetch(`${KV}/${namespaceId}/values/${encodeURIComponent(key)}`, {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'text/plain' },
        body: JSON.stringify(value),
    });
    const data = await response.json();

    if (!data.success) {
        throw new Error(`KV: ${data.errors?.map((error) => error.message).join('; ')}`);
    }
}

async function loadComments(days) {
    const since = new Date(Date.now() - (days - 1) * 864e5).toISOString().slice(0, 10);
    const { result: keys } = await (await fetch(`${KV}/${namespaceId}/keys?prefix=comment:&limit=1000`, { headers })).json();
    const comments = [];

    for (const { name } of keys.filter((key) => key.name.slice(8, 18) >= since)) {
        comments.push({ key: name, ...(await kvGet(name)) });
    }

    return comments.sort((a, b) => a.date.localeCompare(b.date));
}

async function list(days) {
    const comments = await loadComments(days);
    console.log(`Комментариев за ${days} дн.: ${comments.length}, без ответа: ${comments.filter((item) => !item.answer).length}\n`);

    for (const item of comments) {
        const where = item.postId
            ? `пост https://t.me/${channel}/${item.postId}`
            : item.replyTo
              ? `ответ на «${item.replyTo}»`
              : 'сообщение в обсуждении';
        console.log(`#${item.messageId} · ${item.date.slice(0, 16).replace('T', ' ')} · ${item.author}${item.username ? ` (@${item.username})` : ''} · ${where}`);
        console.log(`  «${item.text}»`);
        console.log(item.answer ? `  ↳ ответили: «${item.answer}»\n` : '  ↳ без ответа\n');
    }
}

async function findComment(messageId) {
    const item = (await loadComments(3650)).find((comment) => String(comment.messageId) === String(messageId));

    if (!item) {
        throw new Error(`Комментарий #${messageId} не найден`);
    }

    return item;
}

async function markAnswered(item, text) {
    const { key, ...comment } = item;
    await kvPut(key, { ...comment, answer: text, answeredAt: new Date().toISOString() });
}

async function reply(messageId, text) {
    const item = await findComment(messageId);
    const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: item.chatId, text, reply_parameters: { message_id: item.messageId } }),
    });
    const data = await response.json();

    if (!data.ok) {
        throw new Error(`sendMessage: ${data.description}`);
    }
    await markAnswered(item, text);
    console.log(`✓ Ответ на #${messageId} отправлен`);
}

const [command, ...args] = process.argv.slice(2);

try {
    if (command === 'reply') {
        await reply(args[0], args.slice(1).join(' '));
    } else if (command === 'mark') {
        await markAnswered(await findComment(args[0]), args.slice(1).join(' ') || 'ответили вручную');
        console.log(`✓ #${args[0]} отмечен отвеченным`);
    } else {
        await list(Number(command ?? 7));
    }
} catch (error) {
    console.error(`✗ ${error.message}`);
    process.exit(1);
}
