// Иконки сайта и картинка для соцсетей из знака (src/components/Mascot.astro) и обложки.
// Usage: node scripts/icons.mjs → public/favicon.ico, favicon-32.png, apple-touch-icon.png, icon-512.png, og.png
import { realpathSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const sharp = createRequire(realpathSync('node_modules/astro/package.json'))('sharp');
const component = await readFile('src/components/Mascot.astro', 'utf8');
const shapes = component.match(/<svg[^>]*>([\s\S]*)<\/svg>/)[1];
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
console.log('✓ иконки и og.png');
