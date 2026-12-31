// Кирпичики разметки: деньги, числа, карточки, таблицы, места под графики.
import { СПИСОК as ПЕРИОДЫ_СПИСОК } from './periods.js';

export const СЛОТЫ = new Map();

let КАДР = null;

export function сброситьСлоты(состояние = null) {
    СЛОТЫ.clear();
    КАДР = состояние;
}

export function сноска(ключ, полный, заголовок = 'Пояснение') {
    const открыта = !!((КАДР && КАДР.сноски) || {})[ключ];
    return `<div class="сноска">
        <button class="сноска-шапка${открыта ? ' on' : ''}" data-жать="сноска"
                data-знач="${эк(ключ)}">${эк(заголовок)}</button>
        ${открыта ? `<p class="dim" style="font-size:11px;margin:2px 0 0">${полный}</p>` : ''}
    </div>`;
}

export const узкий = () => (globalThis.innerWidth || 1440) <= 860;

export const высотаГрафика = () => (узкий() ? 210 : 320);

export const поляГрафика = () => (узкий() ? { top: 0.12, bottom: 0.26 } : { top: 0.12, bottom: 0.14 });

export function слотГрафика(ключ, описание) {
    СЛОТЫ.set(ключ, описание);
    return `<div class="plot-slot-host" data-график="${эк(ключ)}"></div>`;
}

export const эк =(s) => String(s ?? '').replace(/[&<>"']/g, (с) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[с]
));

export function деньги(v, знак = false) {
    if (v === null || v === undefined || !Number.isFinite(v)) return '—';
    const s = Math.abs(v).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const пр = v < 0 ? '−' : (знак && v > 0 ? '+' : '');
    return `${пр}$${s}`;
}

export function число(v, зн = 0) {
    if (v === null || v === undefined || !Number.isFinite(v)) return '—';
    return v.toLocaleString('ru-RU', { minimumFractionDigits: зн, maximumFractionDigits: зн });
}

export function цена(v) {
    if (v === null || v === undefined || !Number.isFinite(v)) return '—';
    return v < 0.01 ? v.toFixed(6) : v < 1 ? v.toFixed(5) : v.toFixed(4);
}

export function процент(v, зн = 1) {
    if (v === null || v === undefined || !Number.isFinite(v)) return '—';
    const s = (v * 100).toFixed(зн);
    return `${s.replace(/[.,]0+$/, '')} %`;
}

export function время(мс) {
    if (!мс) return '—';
    return new Date(мс).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

export function длится(мс) {
    if (мс === null || мс === undefined || !Number.isFinite(мс)) return '—';
    const с = Math.round(мс / 1000);
    if (с < 90) return `${с} с`;
    const м = Math.round(с / 60);
    if (м < 90) return `${м} мин`;
    const ч = Math.floor(м / 60);
    if (ч < 36) return `${ч} ч ${м % 60} мин`;
    return `${Math.floor(ч / 24)} д ${ч % 24} ч`;
}

export const цв = (v) => (v > 0 ? 'pos' : v < 0 ? 'neg' : 'dim');

export function пусто(почему, нечего) {
    return почему
        ? `<p class="neg">Не смогли спросить: ${эк(почему)}</p>`
        : `<p class="dim">${эк(нечего)}</p>`;
}

export function таблица(внутри) {
    return `<div class="tbl-wrap"><table class="tbl">${внутри}</table></div>`;
}

export function скл(n, формы) {
    const a = Math.abs(n) % 100;
    const b = a % 10;
    if (a > 10 && a < 20) return формы[2];
    if (b > 1 && b < 5) return формы[1];
    if (b === 1) return формы[0];
    return формы[2];
}

export function карта(внутри, класс = '') {
    return `<div class="card ${класс}">${внутри}</div>`;
}

export function шапка(заголовок, справа = '') {
    return `<div class="card-head"><h3>${заголовок}</h3>${
        справа ? `<div class="right">${справа}</div>` : ''}</div>`;
}

export function kv(пары) {
    return пары.filter(Boolean)
        .map(([к, з]) => `<div class="kv"><span>${эк(к)}</span><b>${з}</b></div>`)
        .join('');
}

export function полосаПериода(состояние) {
    const п = состояние.период || {};
    const свой = п.свой || { с: '', по: '' };
    const кнопки = ПЕРИОДЫ_СПИСОК.map(([ключ, имя]) => `
        <button class="${п.ключ === ключ ? 'on' : ''}" data-жать="период"
                data-знач="${ключ}">${имя}</button>`).join('');

    const поля = п.ключ === 'свой' ? `
        <div class="свой-период">
            <input type="date" id="период-с" value="${эк(свой.с)}" aria-label="с какого дня">
            <span class="dim">по</span>
            <input type="date" id="период-по" value="${эк(свой.по)}" aria-label="по какой день">
            <button class="btn sm" data-жать="период-свой">Показать</button>
        </div>` : '';

    const состояниеТекст = п.идёт
        ? '<span class="dim">считаем…</span>'
        : (п.почему
            ? `<span class="neg">${эк(п.почему)}</span>`
            : (п.ответ ? `<span class="период-окно">${эк(п.ответ.подпись || '')}</span>` : ''));

    return `<div class="период">
        <div class="chips прокрутка">${кнопки}</div>
        ${состояниеТекст}
    </div>${поля}`;
}

export function датаКратко(мс) {
    if (!мс) return '—';
    const д = new Date(мс);
    return `${String(д.getDate()).padStart(2, '0')}.${String(д.getMonth() + 1).padStart(2, '0')}`;
}

export function шапкаЭкрана(назад, титул, подпись) {
    return `<div class="экран-шапка">
        <button class="назад" data-жать="назад">‹ ${эк(назад)}</button>
        <div class="титул">${эк(титул)}${подпись
        ? `<small>${подпись}</small>` : ''}</div>
    </div>`;
}

export function менюЭкрана(строки) {
    const годные = строки.filter(Boolean);
    if (!годные.length) return '';
    return `<div class="меню">${годные.map((с) => `<button data-жать="${эк(с.жать)}"
        data-знач="${эк(с.знач)}"><span>${эк(с.имя)}</span>
        <span class="right ${с.тон || ''}">${с.итог === null || с.итог === undefined
        ? '' : с.итог} ›</span></button>`).join('')}</div>`;
}

export function мини({ имя, число: ч = '', низ = '', полоса = '', тревога = '', ссылка = '', ключ = '', полное = '' }) {
    const открыта = !!(ключ && ((КАДР && КАДР.сноски) || {})[ключ]);
    const внутри = `<span class="мини-имя">${имя}<i>${ссылка ? '›' : (открыта ? '▴' : '▾')}</i></span>${ч ? `<b class="мини-число num">${ч}</b>` : ''}${
        низ ? `<span class="мини-низ num">${низ}</span>` : ''}${полоса}${тревога}`;
    return (ссылка ? `<a class="мини${тревога ? ' тревога' : ''}" href="${ссылка}">${внутри}</a>`
        : `<button class="мини${тревога ? ' тревога' : ''}${открыта ? ' on' : ''}" data-жать="сноска" data-знач="${ключ}" aria-expanded="${открыта}">${внутри}</button>`)
        + (открыта ? `<div class="мини-полное">${полное}</div>` : '');
}

export const миниСетка = (внутри) => `<div class="мини-сетка">${внутри}</div>`;

export const миниТревога = (текст, класс = 'warn-txt') => `<span class="мини-тревога ${класс}">${текст}</span>`;

export const раскладка = (лево, право) => `<div class="в-сетка"><div class="в-лево">${лево}</div><div class="в-право">${право}</div></div>`;

export const ЦВЕТОВ_МОНЕТ = 7;

export const токен = (имя) => (typeof document === 'undefined' || typeof getComputedStyle === 'undefined' ? '' : getComputedStyle(document.documentElement).getPropertyValue(имя).trim()) || `var(${имя})`;

export function цветаМонет(имена) {
    const итог = new Map(), занято = new Set();
    [...new Set(имена)].forEach((имя, i) => {
        const круг = Math.floor(i / ЦВЕТОВ_МОНЕТ);
        let м = [...String(имя)].reduce((х, б) => (х * 31 + б.charCodeAt(0)) % 9973, 7) % ЦВЕТОВ_МОНЕТ;
        while (занято.has(`${круг}:${м}`)) м = (м + 1) % ЦВЕТОВ_МОНЕТ;
        занято.add(`${круг}:${м}`);
        итог.set(имя, { color: токен(`--series-coin${м + 1}`), dash: круг > 0 });
    });
    return итог;
}

export function миниСвечи(свечи, ширина = 92, высота = 34) {
    const ряд = (свечи || []).filter((к) => к && [к.o, к.h, к.l, к.c].every(Number.isFinite)).slice(-60);
    if (ряд.length < 2) return '';
    const верх = Math.max(...ряд.map((к) => к.h));
    const низ = Math.min(...ряд.map((к) => к.l));
    const размах = верх - низ || 1;
    const y = (ц) => (2 + ((верх - ц) / размах) * (высота - 4)).toFixed(1);
    const шаг = ширина / ряд.length;
    const палки = ряд.map((к, i) => {
        const x = (i * шаг + шаг / 2).toFixed(1);
        const верхТела = Math.max(к.o, к.c);
        const низТела = Math.min(к.o, к.c);
        const цвет = к.c >= к.o ? 'var(--ok)' : 'var(--bad)';
        return `<line x1="${x}" x2="${x}" y1="${y(к.h)}" y2="${y(к.l)}" stroke="${цвет}" stroke-width="0.8"/>`
            + `<line x1="${x}" x2="${x}" y1="${y(верхТела)}" y2="${(Number(y(низТела)) + 0.6).toFixed(1)}" stroke="${цвет}" stroke-width="${Math.max(0.8, шаг * 0.6).toFixed(1)}"/>`;
    }).join('');
    return `<svg class="вып-мини-свг" viewBox="0 0 ${ширина} ${высота}" width="${ширина}" height="${высота}" aria-hidden="true">${палки}</svg>`;
}
