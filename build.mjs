// Собирает папку site: её можно открыть двойным щелчком по index.html или положить на любой хостинг.
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const ЗДЕСЬ = import.meta.dirname, WEB = path.join(ЗДЕСЬ, 'web'), SITE = path.resolve(ЗДЕСЬ, process.argv[2] || 'site');
if (SITE === ЗДЕСЬ || WEB.startsWith(SITE)) throw new Error('Для сборки нужна отдельная папка');
fs.rmSync(SITE, { recursive: true, force: true });
fs.mkdirSync(SITE, { recursive: true });
await build({ entryPoints: [path.join(WEB, 'js/app.js')], outfile: path.join(SITE, 'app.js'), bundle: true, format: 'iife', charset: 'utf8', target: 'es2022', logLevel: 'warning' });
for (const f of ['css', 'fonts', 'icon.svg']) fs.cpSync(path.join(WEB, f), path.join(SITE, f), { recursive: true });
fs.copyFileSync(path.join(WEB, 'js/chart.js'), path.join(SITE, 'chart.js'));
fs.copyFileSync(path.join(WEB, 'js/vendor/lightweight-charts.js'), path.join(SITE, 'lightweight-charts.js'));
fs.copyFileSync(path.join(WEB, 'js/vendor/LICENSE-lightweight-charts.txt'), path.join(SITE, 'LICENSE-lightweight-charts.txt'));
const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8')
    .replace('<script src="./js/vendor/lightweight-charts.js">', '<script defer src="./lightweight-charts.js">')
    .replace('<script src="./js/chart.js">', '<script defer src="./chart.js">')
    .replace('<script type="module" src="./js/app.js">', '<script defer src="./app.js">');
if (html.includes('./js/')) throw new Error('index.html ссылается на файл, которого нет в сборке');
fs.writeFileSync(path.join(SITE, 'index.html'), html);
console.log('Готово:', SITE);
