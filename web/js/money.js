// Деньги на экране: копейки мельче, кнопка-глаз прячет суммы.
const КЛЮЧ = 'dc-hide-sums', корень = document.documentElement;
export const суммыСкрыты = () => { try { return localStorage.getItem(КЛЮЧ) === '1'; } catch { return false; } };
const Ц = '\\d[\\d\\s\\u00a0\\u202f]*', СУММА = new RegExp(`([+−-]?\\$)(${Ц})([.,]\\d+)?|([+−-]?)(${Ц})([.,]\\d+)?(?=[\\s\\u00a0\\u202f]*\\$)`, 'g');
const кусок = (класс, текст) => { const у = document.createElement('span'); у.className = класс; у.textContent = текст; return у; };
function пройти(где) {
    const нет = суммыСкрыты(), узлы = [], х = document.createTreeWalker(где, NodeFilter.SHOW_TEXT);
    while (х.nextNode()) { const у = х.currentNode; if (/\$/.test(у.data) && !у.parentElement.closest('[data-money],textarea,option,script,style,svg')) узлы.push(у); }
    for (const у of узлы) {
        const к = document.createDocumentFragment(); let был = 0, нашли = false;
        for (const м of у.data.matchAll(СУММА)) {
            const знак = м[1] ?? м[4], всё = м[2] ?? м[5], копейки = м[3] ?? м[6], хвост = всё.match(/[\s\u00a0\u202f]*$/)[0];
            к.append(у.data.slice(был, м.index)); был = м.index + м[0].length; нашли = true;
            const б = document.createElement('span'); б.dataset.money = '';
            if (знак) б.append(кусок('dc-unit', знак));
            б.append(нет ? '000 000' : всё.slice(0, всё.length - хвост.length));
            if (копейки && !нет) б.append(кусок('dc-dec', копейки));
            к.append(б, хвост);
        }
        if (нашли) { к.append(у.data.slice(был)); у.replaceWith(к); }
    }
}
export function деньгиТише(места) {
    for (const м of места) { const н = new MutationObserver(() => { пройти(м); н.takeRecords(); }); н.observe(м, { childList: true, subtree: true, characterData: true }); пройти(м); }
}
export function суммы(перерисовать) {
    корень.classList.toggle('hide-sums', суммыСкрыты());
    const жать = () => { try { localStorage.setItem(КЛЮЧ, суммыСкрыты() ? '0' : '1'); } catch {  } корень.classList.toggle('hide-sums', суммыСкрыты()); перерисовать?.(); };
    document.addEventListener('click', (e) => { if (e.target.closest('[data-суммы]')) жать(); });
    document.addEventListener('keydown', (e) => { if (e.shiftKey && e.code === 'KeyH' && !/input|textarea/i.test(e.target.tagName)) жать(); });
}
