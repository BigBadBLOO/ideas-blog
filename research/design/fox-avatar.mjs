// Аватар бота/канала и иконки с Лисом: node research/design/fox-avatar.mjs
// → research/design/fox-avatar.png (640×640, для @BotFather и канала)
import { execFile } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { FOX_VIEWBOX, foxSvgInner } from '../../src/lib/fox-svg.ts';

const run = promisify(execFile);
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const html = `<!doctype html><style>html,body{margin:0;width:640px;height:640px;overflow:hidden}
.c{width:640px;height:640px;background:radial-gradient(circle at 38% 30%,#fffaf3,#ffe2c8);display:flex;align-items:center;justify-content:center}
svg{width:640px;height:640px}</style>
<div class="c"><svg viewBox="32 12 136 136">${foxSvgInner("a", false)}</svg></div>`;
const htmlPath = resolve('research/design/fox-avatar.html');
await writeFile(htmlPath, html);
await run(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=640,640', `--screenshot=${resolve('research/design/fox-avatar.png')}`, `file://${htmlPath}`]);
console.log('✓ research/design/fox-avatar.png');
