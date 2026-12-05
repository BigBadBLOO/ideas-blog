// Личный access-токен ВК для статистики: из VK ID по refresh-токену (.vk-oauth.json, создаёт scripts/vk-oauth.mjs).
// VK ID выдаёт новый refresh-токен при каждом обновлении — сохраняем его, иначе следующий запуск не войдёт.

import { readFile, writeFile } from 'node:fs/promises';

export const OAUTH_FILE = '.vk-oauth.json';
export const VK_ID_API = 'https://id.vk.com/oauth2/auth';

export async function getUserToken() {
    let saved;

    try {
        saved = JSON.parse(await readFile(OAUTH_FILE, 'utf8'));
    } catch {
        return process.env.VK_USER_TOKEN ?? null;
    }

    const response = await fetch(VK_ID_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            grant_type: 'refresh_token',
            refresh_token: saved.refresh_token,
            device_id: saved.device_id,
            client_id: process.env.VK_APP_ID,
            state: crypto.randomUUID(),
        }),
    });
    const token = await response.json();

    if (!token.access_token) {
        throw new Error(`VK ID не обновил токен (${JSON.stringify(token)}) — войдите заново: scripts/vk-oauth.mjs`);
    }

    await writeFile(OAUTH_FILE, `${JSON.stringify({ ...saved, refresh_token: token.refresh_token ?? saved.refresh_token }, null, 2)}\n`);

    return token.access_token;
}
