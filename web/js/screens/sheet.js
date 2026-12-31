// Окно подтверждения команды и плашка «готово · отменить».
import { эк } from '../ui.js';

export function листКоманды(к) {
    if (к.вид === 'плашка') {
        const доля = Math.max(0, Math.round((к.доКогда - Date.now()) / к.окноМс * 100));
        return `<div class="плашка"><div class="знак">✓</div>
            <div class="текст"><b>${эк(к.о.что)}</b><small>демо: ничего настоящего не изменилось${к.о.было ? ` · было ${эк(к.о.было)}` : ''}</small></div>
            ${к.о.откат ? '<button class="отмена" data-жать="команда-откат">Отменить</button>' : ''}
            <button class="плашка-нет" data-жать="команда-нет" aria-label="Закрыть">×</button>
            <div class="таймер"><i style="width:${доля}%"></i></div></div>`;
    }
    const нутро = к.вид === 'ошибка'
        ? `<h3>Не получилось</h3><div class="note bad">${эк(к.почему)}</div><div class="btn-row"><button class="btn" data-жать="команда-нет">Закрыть</button></div>`
        : `<h3>${эк(к.о.что)}</h3><p>${эк(к.о.почему)}</p>
            <div class="note">Это демо: изменится только выдуманное состояние в твоём браузере.</div>
            <div class="btn-row"><button class="btn acc" data-жать="команда-да">${эк(к.о.кнопка)}</button><button class="btn ghost" data-жать="команда-нет">Отмена</button></div>`;
    return `<div class="sheet-wrap"><div class="sheet лист-команды">${нутро}</div></div>`;
}
