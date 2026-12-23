// Иконки сайта и картинка для соцсетей из знака (src/lib/fox.ts) и обложки; аватар канала и бота.
// Usage: node scripts/icons.mjs → public/favicon.ico, favicon-32.png, apple-touch-icon.png, icon-512.png, og.png; research/design/avatar.png
import { realpathSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { FOX_HEAD, FOX_HEAD_VIEWBOX, FOX_NOTE } from '../src/lib/fox.ts';

const sharp = createRequire(realpathSync('node_modules/astro/package.json'))('sharp');
const shapes = `<svg width="64" height="64" viewBox="${FOX_HEAD_VIEWBOX}">${FOX_HEAD}</svg>`;
const icon = (padding, background) => {
    const size = 64 + padding * 2;

    return Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="${-padding} ${-padding} ${size} ${size}">${background ? `<rect x="${-padding}" y="${-padding}" width="${size}" height="${size}" fill="${background}"/>` : ''}${shapes}</svg>`,
    );
};
const png = (svg, size) => sharp(svg).resize(size).png().toBuffer();

await writeFile('public/favicon-32.png', await png(icon(0), 32));
await writeFile('public/icon-512.png', await png(icon(10, '#ffffff'), 512));
await writeFile('public/apple-touch-icon.png', await png(icon(10, '#ffffff'), 180));

const ico = await png(icon(0), 48);
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
header.writeUInt8(48, 6);
header.writeUInt8(48, 7);
header.writeUInt16LE(1, 10);
header.writeUInt16LE(32, 12);
header.writeUInt32LE(ico.length, 14);
header.writeUInt32LE(22, 18);
await writeFile('public/favicon.ico', Buffer.concat([header, ico]));

// og.png — фото листов и подпись снизу
const caption = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect y="500" width="1200" height="130" fill="#fff"/><svg x="48" y="529" width="72" height="72" viewBox="0 0 64 64">${shapes}</svg><text x="144" y="566" font-family="Georgia" font-weight="700" font-size="40" fill="#1e2227">Квестовичок</text><text x="144" y="604" font-family="Helvetica" font-size="25" fill="#616871">Готовые квесты и игры для детей: распечатать и играть</text></svg>`,
);
await sharp('public/covers/mini-kvest-tajna-propavshego-podarka-1120.webp')
    .resize(1200, 630, { position: 'top' })
    .composite([{ input: caption }])
    .png({ palette: true })
    .toFile('public/og.png');
// Аватар: Telegram обрезает его по кругу, поэтому уши — с запасом от края
await sharp(
    Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="-28 -20 256 256"><rect x="-28" y="-20" width="256" height="256" fill="#f2d9a8"/>${FOX_NOTE}</svg>`,
    ),
)
    .png()
    .toFile('research/design/avatar.png');
console.log('✓ иконки и og.png');
