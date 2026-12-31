// Маленький сервер для разработки: раздаёт папку web только на этот компьютер.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const КОРЕНЬ = path.join(import.meta.dirname, 'web');
const ТИПЫ = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8' };

const сервер = http.createServer((запрос, ответ) => {
    let файл;
    try { файл = path.join(КОРЕНЬ, decodeURIComponent(запрос.url.split('?')[0])); } catch { файл = ''; }
    if (файл.endsWith(path.sep)) файл += 'index.html';
    if (!файл.startsWith(КОРЕНЬ + path.sep) || !fs.existsSync(файл) || !fs.statSync(файл).isFile()) { ответ.writeHead(404); ответ.end('Нет такого файла'); return; }
    ответ.writeHead(200, { 'content-type': ТИПЫ[path.extname(файл)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(файл).pipe(ответ);
});

let порт = Number(process.env.PORT) || 5173, попыток = 0;
сервер.on('error', (e) => {
    if (e.code === 'EADDRINUSE' && попыток++ < 20) { порт += 1; сервер.listen(порт, '127.0.0.1'); return; }
    console.error('Не запустилось:', e.message);
    process.exit(1);
});
сервер.on('listening', () => console.log(`Кокпит-демо открыт: http://localhost:${порт}\nОстановить: Ctrl+C`));
сервер.listen(порт, '127.0.0.1');
