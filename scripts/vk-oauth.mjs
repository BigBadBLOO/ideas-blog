// Usage:
//   node --use-system-ca --env-file=.env scripts/vk-oauth.mjs              ссылка для входа + приём кода на localhost
//   node --use-system-ca --env-file=.env scripts/vk-oauth.mjs exchange <адрес страницы после входа>
// Разовая авторизация через VK ID (OAuth 2.1 + PKCE) для личного токена администратора группы: статистика
// и просмотры постов (scripts/vk.mjs stats). Access-токен VK ID живёт час, поэтому сохраняем refresh-токен
// и device_id в .vk-oauth.json; дальше scripts/lib/vk-auth.mjs сам обновляет токены.
// Env: VK_APP_ID (ID приложения VK ID), VK_REDIRECT_URI (по умолчанию http://localhost:8086/ — должен быть
//      в «Доверенных Redirect URL» приложения)

import { createHash, randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { OAUTH_FILE, VK_ID_API } from './lib/vk-auth.mjs';

const PENDING_FILE = '.vk-oauth-pending.json';
const SCOPES = ['stats', 'wall', 'groups'];
const { VK_APP_ID, VK_REDIRECT_URI = 'http://localhost:8086/' } = process.env;

if (!VK_APP_ID) {
    console.error('Set VK_APP_ID in .env (ID приложения в кабинете VK ID)');
    process.exit(1);
}

const base64url = (buffer) => buffer.toString('base64url');

async function exchange(redirectedUrl) {
    const params = new URL(redirectedUrl).searchParams;
    const pending = JSON.parse(await readFile(PENDING_FILE, 'utf8'));

    if (params.get('state') !== pending.state) {
        throw new Error('state не совпадает — запустите скрипт заново и войдите по новой ссылке');
    }

    const response = await fetch(VK_ID_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            grant_type: 'authorization_code',
            code: params.get('code'),
            code_verifier: pending.verifier,
            device_id: params.get('device_id'),
            redirect_uri: VK_REDIRECT_URI,
            client_id: VK_APP_ID,
            state: pending.state,
        }),
    });
    const token = await response.json();

    if (!token.refresh_token) {
        throw new Error(`обмен кода: ${JSON.stringify(token)}`);
    }

    await writeFile(
        OAUTH_FILE,
        `${JSON.stringify({ refresh_token: token.refresh_token, device_id: params.get('device_id'), user_id: token.user_id }, null, 2)}\n`,
    );
    await writeFile(PENDING_FILE, '{}\n');
    console.log(`✓ VK ID: вход выполнен, права: ${token.scope}. Refresh-токен → ${OAUTH_FILE}`);
}

const [command, arg] = process.argv.slice(2);

if (command === 'exchange') {
    await exchange(arg);
} else {
    const verifier = base64url(randomBytes(48));
    const state = base64url(randomBytes(24));
    await writeFile(PENDING_FILE, `${JSON.stringify({ verifier, state })}\n`);

    const url = new URL('https://id.vk.com/authorize');
    url.search = new URLSearchParams({
        response_type: 'code',
        client_id: VK_APP_ID,
        redirect_uri: VK_REDIRECT_URI,
        scope: SCOPES.join(' '),
        state,
        code_challenge: base64url(createHash('sha256').update(verifier).digest()),
        code_challenge_method: 'S256',
    }).toString();
    console.log(`Откройте и войдите:\n${url}\n`);

    const redirect = new URL(VK_REDIRECT_URI);

    if (redirect.hostname === 'localhost') {
        console.log(`Жду возврата на ${VK_REDIRECT_URI} (10 минут)…`);
        const server = createServer(async (request, response) => {
            try {
                await exchange(new URL(request.url, VK_REDIRECT_URI).href);
                response.end('Готово, вкладку можно закрыть.');
                server.close();
            } catch (error) {
                response.end(`Ошибка: ${error.message}`);
                console.error(`✗ ${error.message}`);
            }
        }).listen(Number(redirect.port || 80));
        setTimeout(() => {
            console.error('✗ Время вышло');
            process.exit(1);
        }, 600_000).unref();
    } else {
        console.log('После входа скопируйте адрес страницы и выполните: scripts/vk-oauth.mjs exchange "<адрес>"');
    }
}
