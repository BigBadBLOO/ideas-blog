// Скриншоты собранного сайта (dist/) в телефонной ширине — для проверки дизайна.
// Usage: node research/design/shot.mjs <path> <name> [width] [height] [scrollY...]
// Каждый scrollY — отдельный «экран» телефона, склеенные рядом в research/design/<name>.png
import { execFile } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const [path = '/', name = 'shot', width = '390', height = '780', ...scrolls] = process.argv.slice(2);
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff' };

const server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost');
    let file = join(resolve('dist'), decodeURIComponent(url.pathname));

    if (file.endsWith('/')) {
        file += 'index.html';
    }

    if (url.pathname === '/__frame') {
        // страница-склейка: несколько iframe одной страницы с разной прокруткой
        const frames = (scrolls.length ? scrolls : ['0'])
            .map(
                (y) =>
                    `<div class="d"><iframe src="${path}" onload="this.contentWindow.scrollTo(0, ${y})" width="${width}" height="${height}"></iframe></div>`,
            )
            .join('');
        response.writeHead(200, { 'Content-Type': TYPES['.html'] });
        response.end(
            `<!doctype html><style>body{margin:0;background:#e9e4dc;display:flex;gap:28px;padding:28px}.d{background:#111;padding:10px;border-radius:36px}iframe{border:0;border-radius:28px;display:block;background:#fff}</style>${frames}`,
        );
        return;
    }

    try {
        const body = await readFile(file);
        response.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
        response.end(body);
    } catch {
        response.writeHead(404);
        response.end('not found');
    }
});

await new Promise((done) => server.listen(0, done));
const { port } = server.address();
const count = Math.max(scrolls.length, 1);
const out = resolve(`research/design/${name}.png`);

await run(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=2',
    '--virtual-time-budget=6000',
    `--window-size=${count * (Number(width) + 48) + 28},${Number(height) + 76}`,
    `--screenshot=${out}`,
    `http://localhost:${port}/__frame`,
]);
server.close();
await writeFile('/dev/null', '');
console.log(`✓ ${out}`);
