// Графики: обёртка над Lightweight Charts. Charts.lines — линии, Charts.свечи — свечи.
var Charts = (function () {
    var LWC = window.LightweightCharts || null;

    var reg = new Map();
    var REG_MAX = 32;
    var KEEP_MS = 30000;

    function css(name, fallback) {
        try {
            var v = getComputedStyle(document.documentElement).getPropertyValue(name);
            return (v && v.trim()) || fallback;
        } catch (e) { return fallback; }
    }

    function theme() {
        return {
            text: css('--hint', '#A1A1AA'),
            line: css('--line', 'rgba(255,255,255,.08)'),
            ok: css('--ok', '#22C55E'),
            bad: css('--bad', '#F43F5E'),
            warn: css('--warn', '#FAFAFA'),
            accent: css('--accent', '#60A5FA'),
            ряд1: css('--ряд-1', '#60A5FA'),
            ряд2: css('--ряд-2', '#D4D4D8'),
            ряд3: css('--ряд-3', '#71717A'),
            ряд4: css('--ряд-7', '#FAFAFA'),
            итог: css('--series-total', '#F1D069'), бета: css('--series-beta', '#4E76C1'),
            альфа: css('--series-alpha', '#BCBEC6'), гамма: css('--series-gamma', '#52A59E'),
        };
    }

    function свободныйКрай(chart, спец) {
        if (!спец || !спец.свободно) return;
        try { chart.applyOptions({ timeScale: { fixLeftEdge: false, fixRightEdge: false, rightOffset: 6 } }); }
        catch (e) {  }
    }

    function baseOptions(t, height) {
        return {
            height: height,
            layout: { attributionLogo: false, background: { color: 'transparent' }, textColor: t.text, fontSize: 12, fontFamily: css('--font-ui', 'sans-serif') },
            grid: { vertLines: { visible: false }, horzLines: { color: t.line } },
            rightPriceScale: { borderVisible: false, borderColor: t.line, entireTextOnly: true },
            timeScale: {
                borderVisible: false, timeVisible: true, secondsVisible: false, minBarSpacing: 0.05,
                fixLeftEdge: true, fixRightEdge: true,
            },
            crosshair: { mode: 0 },
            handleScale: {
                axisPressedMouseMove: тонкийУказатель()
                    ? { time: true, price: true } : false,
                axisDoubleClickReset: { time: true, price: true },
                mouseWheel: true,
                pinch: тонкийУказатель(),
            },
            handleScroll: {
                mouseWheel: true, pressedMouseMove: true,
                horzTouchDrag: true, vertTouchDrag: тонкийУказатель(),
            },
        };
    }

    function тонкийУказатель() {
        try {
            return !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
        } catch (e) { return true; }
    }

    function touch(key) {
        var v = reg.get(key);
        if (v) v.usedAt = Date.now();
        return v;
    }

    function evict() {
        if (reg.size <= REG_MAX) return;
        var now = Date.now();
        var byAge = Array.from(reg.entries())
            .sort(function (a, b) { return (a[1].usedAt || 0) - (b[1].usedAt || 0); });
        for (var i = 0; i < byAge.length && reg.size > REG_MAX; i++) {
            var v = byAge[i][1];
            if (now - (v.usedAt || 0) < KEEP_MS) continue;
            try { if (v.chart) v.chart.remove(); } catch (e) {  }
            reg.delete(byAge[i][0]);
        }
    }

    function shell(title, hint) {
        var box = document.createElement('div');
        box.className = 'chartbox';
        var head = document.createElement('div');
        head.className = 'chartbox-head';
        var h = document.createElement('div');
        h.className = 'chartbox-title';
        h.textContent = title || '';
        head.appendChild(h);
        var full = document.createElement('button');
        full.className = 'chartbox-full';
        full.type = 'button';
        full.title = 'Развернуть';
        full.setAttribute('aria-label', 'Развернуть график');
        full.textContent = '⤢';
        head.appendChild(full);
        box.appendChild(head);

        var plot = document.createElement('div');
        plot.className = 'plot';
        box.appendChild(plot);

        var grip = document.createElement('div');
        grip.className = 'chartbox-grip';
        grip.hidden = true;
        grip.tabIndex = 0;
        grip.title = 'Потянуть — высота графика. Двойное нажатие — как было';
        grip.setAttribute('role', 'separator');
        grip.setAttribute('aria-label', 'Высота графика');
        grip.appendChild(document.createElement('span'));
        box.appendChild(grip);

        var legend = document.createElement('div');
        legend.className = 'chartbox-legend';
        box.appendChild(legend);

        var подсказка = null;
        if (hint) {
            var why = document.createElement('div');
            why.className = 'chartbox-why';
            var head2 = document.createElement('button');
            head2.type = 'button';
            head2.className = 'chartbox-why-head';
            head2.textContent = 'Что тут показано';
            var p = document.createElement('div');
            p.className = 'chartbox-hint';
            p.textContent = hint;
            p.hidden = true;
            head2.addEventListener('click', function () {
                p.hidden = !p.hidden;
                head2.classList.toggle('on', !p.hidden);
            });
            why.appendChild(head2);
            why.appendChild(p);
            box.appendChild(why);
            подсказка = p;
        }
        box._plot = plot;
        box._grip = grip;
        box._legend = legend;
        box._full = full;
        box._hint = подсказка;
        return box;
    }

    function цветПоИмени(имя) {
        var h = 0;
        for (var i = 0; i < имя.length; i++) h = (h * 31 + имя.charCodeAt(i)) % 360;
        h = h * 200 / 360;
        return hslToHex(h < 45 ? h + 20 : h + 135, 0.62, 0.58);
    }

    function hslToHex(h, s, l) {
        var c = (1 - Math.abs(2 * l - 1)) * s;
        var x = c * (1 - Math.abs(((h / 60) % 2) - 1));
        var m = l - c / 2;
        var r = 0, g = 0, b = 0;
        if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; }
        else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; }
        else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
        return '#' + [r, g, b].map(function (v) {
            var n = Math.round((v + m) * 255);
            return (n < 16 ? '0' : '') + n.toString(16);
        }).join('');
    }

    function точностьРяда(ряд) {
        var макс = 0;
        for (var i = 0; i < ряд.length; i++) {
            var v = ряд[i] && ряд[i].value;
            if (typeof v === 'number' && Math.abs(v) > макс) макс = Math.abs(v);
        }
        if (макс === 0) return 2;
        if (макс < 0.001) return 8;
        if (макс < 0.1) return 6;
        if (макс < 10) return 4;
        return 2;
    }

    function формат(точность) {
        return { type: 'price', precision: точность, minMove: Math.pow(10, -точность) };
    }

    function drawLegend(box, серии, t) {
        var host = box._legend;
        if (!host) return;
        host.textContent = '';
        серии.forEach(function (s) {
            if (!s.name) return;
            var i = document.createElement('span');
            i.className = 'legend-item';
            var sw = document.createElement('i');
            sw.className = 'legend-swatch';
            var цвет = s.color || t[s.tone] || t.accent;
            if (s.dash) {
                sw.style.background = 'transparent';
                sw.style.backgroundImage = 'repeating-linear-gradient(90deg, '
                    + цвет + ' 0 3px, transparent 3px 6px)';
            } else {
                sw.style.background = цвет;
            }
            i.appendChild(sw);
            i.appendChild(document.createTextNode(s.name));
            host.appendChild(i);
        });
    }

    var РОСТ_МИН = 140;
    var РОСТ_МАКС = 900;

    function ростКлюч(key) { return 'кокпит.рост.' + key; }

    function ростЗапомненный(key) {
        try {
            var v = parseInt(localStorage.getItem(ростКлюч(key)), 10);
            if (!isFinite(v)) return null;
            return Math.min(РОСТ_МАКС, Math.max(РОСТ_МИН, v));
        } catch (e) { return null; }
    }

    function ростЗапомнить(key, v) {
        try {
            if (v === null) localStorage.removeItem(ростКлюч(key));
            else localStorage.setItem(ростКлюч(key), String(Math.round(v)));
        } catch (e) {  }
    }

    function своиРуки(box, запись) {
        function тронул() {
            if (запись.покой && !запись.развёрнут) return;
            запись.свойМасштаб = true; ведущий(запись);
        }
        box._plot.addEventListener('wheel', тронул, { passive: true });
        box._plot.addEventListener('pointerdown', тронул);
        box._plot.addEventListener('touchstart', тронул, { passive: true, capture: true });
        box._plot.addEventListener('dblclick', function () { сброс(запись); });
    }

    var группы = new Map();

    function членыГруппы(г) {
        return Array.from(г.записи).filter(function (д) {
            return д.chart && reg.has(д.ключ) && (д.сырыеСвечи || д.сырые);
        });
    }

    function сеткаГруппы(члены) {
        var свечной = null;
        for (var i = 0; i < члены.length; i++) {
            var д = члены[i];
            if (!д.сырыеСвечи || д.сырыеСвечи.length < 2) continue;
            if (!свечной || (д.usedAt || 0) > (свечной.usedAt || 0)) свечной = д;
        }
        if (!свечной) return null;
        var база = свечной.сырыеСвечи.map(function (p) { return p.time; });
        var шаг = Infinity;
        for (var k = 1; k < база.length && k < 200; k++) шаг = Math.min(шаг, база[k] - база[k - 1]);
        if (!(шаг > 0) || !isFinite(шаг)) return null;
        var от = Infinity, до = -Infinity;
        члены.forEach(function (д) {
            if (д.сырыеСвечи) return;
            (д.сырые || []).forEach(function (ряд) {
                if (!ряд.length) return;
                от = Math.min(от, ряд[0].time);
                до = Math.max(до, ряд[ряд.length - 1].time);
            });
        });
        var ЗАПАС = 3000;
        var слева = [];
        for (var t = база[0] - шаг, n = 0; t > от - шаг && n < ЗАПАС; t -= шаг, n++) слева.push(t);
        var сетка = слева.reverse().concat(база);
        for (var т = база[база.length - 1] + шаг, m = 0; т <= до && m < ЗАПАС; т += шаг, m++) сетка.push(т);
        if (isFinite(до) && сетка[сетка.length - 1] < до) сетка.push(до);
        return сетка;
    }

    function линияВСетку(ряд, сетка) {
        var out = new Array(сетка.length);
        var j = 0;
        for (var i = 0; i < сетка.length; i++) {
            var т = сетка[i];
            while (j < ряд.length && ряд[j].time < т) j++;
            var b = ряд[j];
            var a = j > 0 ? ряд[j - 1] : null;
            if (b && b.time === т) {
                out[i] = b.value === undefined ? { time: т } : { time: т, value: b.value };
            } else if (a && b && a.value !== undefined && b.value !== undefined) {
                out[i] = { time: т, value: a.value + (b.value - a.value) * (т - a.time) / (b.time - a.time) };
            } else {
                out[i] = { time: т };
            }
        }
        return out;
    }

    function свечиВСетку(точки, сетка) {
        var out = new Array(сетка.length);
        var j = 0;
        for (var i = 0; i < сетка.length; i++) {
            var т = сетка[i];
            while (j < точки.length && точки[j].time < т) j++;
            out[i] = j < точки.length && точки[j].time === т ? точки[j] : { time: т };
        }
        return out;
    }

    function разложитьГруппу(г) {
        var члены = членыГруппы(г);
        var сетка = сеткаГруппы(члены);
        var подпись = сетка ? сетка.length + ':' + сетка[0] + ':' + сетка[сетка.length - 1] : 'своя';
        члены.forEach(function (д) {
            if (д.сеткаПодпись === подпись && !д.сырыеНовые) return;
            д.сеткаПодпись = подпись;
            д.сырыеНовые = false;
            try {
                if (д.сырыеСвечи) {
                    д.свеча.setData(сетка ? свечиВСетку(д.сырыеСвечи, сетка) : д.сырыеСвечи);
                } else {
                    д.series.forEach(function (s, i) {
                        var ряд = д.сырые[i] || [];
                        var x = сетка ? линияВСетку(ряд, сетка) : ряд;
                        s.setData(x);
                        if (i === 0) д.главная = x;
                    });
                }
                if (!д.свойМасштаб) д.chart.timeScale().fitContent();
            } catch (e) {  }
        });
        выровнятьОси(г);
    }

    function выровнятьОси(г) {
        if (г.осиЖдут || typeof requestAnimationFrame !== 'function') return;
        г.осиЖдут = true;
        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                г.осиЖдут = false;
                var члены = членыГруппы(г);
                var макс = 0;
                члены.forEach(function (д) {
                    try { макс = Math.max(макс, д.chart.priceScale('right').width() || 0); } catch (e) {  }
                });
                if (!макс) return;
                члены.forEach(function (д) {
                    if ((д.осьШирина || 0) >= макс) return;
                    д.осьШирина = макс;
                    try { д.chart.applyOptions({ rightPriceScale: { minimumWidth: макс } }); } catch (e) {  }
                });
            });
        });
    }

    function вписыватьПриСужении(запись) {
        try {
            запись.chart.timeScale().subscribeSizeChange(function () {
                if (запись.свойМасштаб) return;
                try { запись.chart.timeScale().fitContent(); } catch (e) {  }
            });
        } catch (e) {  }
    }

    function вГруппуДанные(запись) {
        var г = запись.группа && группы.get(запись.группа);
        if (!г) return false;
        запись.сырыеНовые = true;
        разложитьГруппу(г);
        return true;
    }

    function ведущий(запись) {
        var г = запись.группа && группы.get(запись.группа);
        if (г) г.ведущий = запись;
    }

    function соседи(запись) {
        var г = запись.группа && группы.get(запись.группа);
        if (!г) return [];
        return Array.from(г.записи).filter(function (д) {
            return д !== запись && д.chart && д.el && д.el.isConnected;
        });
    }

    function вГруппу(запись, имя) {
        if (!имя || !запись.chart) return;
        запись.группа = имя;
        var г = группы.get(имя);
        if (!г) { г = { записи: new Set(), ведущий: null }; группы.set(имя, г); }
        г.записи.forEach(function (д) { if (!д.chart || !reg.has(д.ключ)) г.записи.delete(д); });
        г.записи.add(запись);
        запись.сырыеНовые = true;
        разложитьГруппу(г);

        запись.chart.timeScale().subscribeVisibleTimeRangeChange(function (отрезок) {
            выровнятьОси(г);
            if (!отрезок || г.ведущий !== запись) return;
            соседи(запись).forEach(function (д) {
                д.свойМасштаб = true;
                try { д.chart.timeScale().setVisibleRange(отрезок); } catch (e) {  }
            });
        });
        запись.chart.subscribeCrosshairMove(function (п) {
            if (!п || !п.sourceEvent) return;
            соседи(запись).forEach(function (д) { курсорНа(д, п.time); });
        });
    }

    function курсорНа(д, время) {
        try {
            var ряд = д.главная || [];
            if (время === undefined || !ряд.length || !д.series[0]) { д.chart.clearCrosshairPosition(); return; }
            var lo = 0, hi = ряд.length - 1, нашли = -1;
            while (lo <= hi) {
                var mid = (lo + hi) >> 1;
                if (ряд[mid].time <= время) { нашли = mid; lo = mid + 1; } else hi = mid - 1;
            }
            while (нашли >= 0 && ряд[нашли].value === undefined) нашли--;
            if (нашли < 0) { д.chart.clearCrosshairPosition(); return; }
            д.chart.setCrosshairPosition(ряд[нашли].value, ряд[нашли].time, д.series[0]);
        } catch (e) {  }
    }

    function сброс(запись) {
        [запись].concat(соседи(запись)).forEach(function (д) {
            д.свойМасштаб = false;
            try {
                д.chart.priceScale('right').applyOptions({ autoScale: true });
                д.chart.timeScale().fitContent();
            } catch (e) {  }
        });
        var г = запись.группа && группы.get(запись.группа);
        if (г) г.ведущий = null;
    }

    function режимРазворота(запись, открыт) {
        if (тонкийУказатель() || !запись.chart) return;
        запись.развёрнут = !!открыт;
        try {
            запись.chart.applyOptions({
                handleScroll: { vertTouchDrag: !!открыт },
                handleScale: { axisPressedMouseMove: открыт ? { time: true, price: true } : false },
            });
        } catch (e) {  }
        if (запись.покой) {
            покой(запись, !открыт);
            if (!открыт) сброс(запись);
        }
    }

    function покой(запись, включить) {
        try {
            запись.chart.applyOptions({
                handleScroll: { horzTouchDrag: !включить },
                crosshair: {
                    vertLine: { visible: !включить, labelVisible: !включить },
                    horzLine: { visible: !включить, labelVisible: !включить },
                },
            });
            if (включить) запись.chart.clearCrosshairPosition();
        } catch (e) {  }
    }

    var щиплем = null;
    var ДВОЙНОЙ_ТАП_МС = 300;

    function расстояние(a, b) {
        return Math.max(20, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
    }

    function жестыПальцем(box, запись) {
        var plot = box._plot;
        var тап = null;
        var прошлыйТап = 0;

        plot.addEventListener('touchstart', function (e) {
            if (!запись.chart || (запись.покой && !запись.развёрнут)) return;
            if (e.touches.length === 1) {
                тап = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
                return;
            }
            тап = null;
            if (e.touches.length !== 2) return;
            var ts = запись.chart.timeScale();
            var отрезок = ts.getVisibleLogicalRange();
            if (!отрезок) return;
            var r = plot.getBoundingClientRect();
            var a = e.touches[0], b = e.touches[1];
            var якорь = ts.coordinateToLogical((a.clientX + b.clientX) / 2 - r.left);
            if (якорь === null) return;
            щиплем = { запись: запись, d0: расстояние(a, b), от: отрезок.from, до: отрезок.to, якорь: якорь };
            запись.свойМасштаб = true;
            ведущий(запись);
        }, { passive: true, capture: true });

        plot.addEventListener('touchmove', function (e) {
            if (!тап || e.touches.length !== 1) return;
            var т = e.touches[0];
            if (Math.abs(т.clientX - тап.x) + Math.abs(т.clientY - тап.y) > 10) тап = null;
        }, { passive: true, capture: true });

        plot.addEventListener('touchend', function (e) {
            if (!тап || e.touches.length !== 0) return;
            var сейчас = Date.now();
            if (сейчас - тап.t > 250) { тап = null; return; }
            if (сейчас - прошлыйТап < ДВОЙНОЙ_ТАП_МС) {
                прошлыйТап = 0;
                сброс(запись);
            } else {
                прошлыйТап = сейчас;
            }
            тап = null;
        }, { passive: true, capture: true });
    }

    if (typeof window !== 'undefined' && window.addEventListener) {
        window.addEventListener('touchmove', function (e) {
            if (!щиплем || e.touches.length < 2) return;
            if (e.cancelable) e.preventDefault();
            e.stopPropagation();
            var к = щиплем.d0 / расстояние(e.touches[0], e.touches[1]);
            к = Math.min(20, Math.max(0.05, к));
            var я = щиплем.якорь;
            var от = я - (я - щиплем.от) * к;
            var до = я + (щиплем.до - я) * к;
            if (до - от < 5) return;
            try { щиплем.запись.chart.timeScale().setVisibleLogicalRange({ from: от, to: до }); }
            catch (err) { щиплем = null; }
        }, { passive: false, capture: true });
        var конецЩипка = function (e) { if (щиплем && e.touches.length < 2) щиплем = null; };
        window.addEventListener('touchend', конецЩипка, true);
        window.addEventListener('touchcancel', конецЩипка, true);
        if (typeof document !== 'undefined') {
            document.addEventListener('gesturestart', function (e) {
                if (e.target && e.target.closest && e.target.closest('.plot')) e.preventDefault();
            });
        }
    }

    function ростПоставить(box, v) {
        box._рост = v;
        box._plot.style.height = v + 'px';
        box._plot.style.minHeight = v + 'px';
    }

    function makeResizer(box, key, базовая) {
        var grip = box._grip;
        var тянем = null;

        grip.addEventListener('pointerdown', function (e) {
            if (e.button !== undefined && e.button !== 0) return;
            тянем = { y: e.clientY, рост: box._plot.clientHeight || базовая };
            grip.classList.add('тянут');
            try { grip.setPointerCapture(e.pointerId); } catch (err) {  }
            e.preventDefault();
        });

        grip.addEventListener('pointermove', function (e) {
            if (!тянем) return;
            var v = Math.min(РОСТ_МАКС, Math.max(РОСТ_МИН,
                тянем.рост + (e.clientY - тянем.y)));
            ростПоставить(box, v);
        });

        function конец() {
            if (!тянем) return;
            тянем = null;
            grip.classList.remove('тянут');
            ростЗапомнить(key, box._рост || null);
        }
        grip.addEventListener('pointerup', конец);
        grip.addEventListener('pointercancel', конец);

        grip.addEventListener('dblclick', function (e) {
            e.preventDefault();
            ростПоставить(box, базовая);
            ростЗапомнить(key, null);
        });

        grip.addEventListener('keydown', function (e) {
            var шаг = e.key === 'ArrowUp' ? -24 : (e.key === 'ArrowDown' ? 24 : 0);
            if (!шаг) return;
            e.preventDefault();
            ростПоставить(box, Math.min(РОСТ_МАКС, Math.max(РОСТ_МИН,
                (box._plot.clientHeight || базовая) + шаг)));
            ростЗапомнить(key, box._рост);
        });
    }

    function makeFullscreen(box, запись) {
        var открыт = false;
        var back = null;

        function размер() {
            try {
                запись.chart.applyOptions({
                    width: box._plot.clientWidth || 320,
                    height: box._plot.clientHeight || 160,
                });
                if (!запись.свойМасштаб) запись.chart.timeScale().fitContent();
            } catch (e) {  }
        }

        function закрыть() {
            if (!открыт) return;
            открыт = false;
            document.body.classList.remove('has-fullchart');
            box.classList.remove('chartbox-expanded');
            box._plot.style.height = box._рост ? box._рост + 'px' : '';
            if (back && back.isConnected) {
                back.parentNode.insertBefore(box, back);
                back.parentNode.removeChild(back);
            } else {
                var слоты = запись.ключ
                    ? document.querySelectorAll('[data-график="' + String(запись.ключ).replace(/"/g, '\\"') + '"]')
                    : [];
                if (слоты.length) слоты[слоты.length - 1].appendChild(box);
                else if (box.parentNode) box.parentNode.removeChild(box);
            }
            back = null;
            box._full.textContent = '⤢';
            box._full.title = 'Развернуть';
            режимРазворота(запись, false);
            размер();
            setTimeout(размер, 60);
        }

        function открыть() {
            if (открыт) return;
            открыт = true;
            back = document.createElement('div');
            back.className = 'chartbox-slot';
            box.parentNode.insertBefore(back, box);
            document.body.appendChild(box);
            document.body.classList.add('has-fullchart');
            box.classList.add('chartbox-expanded');
            box._full.textContent = '✕';
            box._full.title = 'Свернуть';
            режимРазворота(запись, true);
            размер();
            setTimeout(размер, 60);
        }

        box._full.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            if (открыт) закрыть(); else открыть();
        });
        box._closeFull = закрыть;
        box._resizeFull = размер;
    }

    function note(box, text) {
        box._plot.textContent = '';
        var n = document.createElement('div');
        n.className = 'plot-note';
        n.textContent = text;
        box._plot.appendChild(n);
    }

    function sec(ms) {
        var сдвиг = -new Date(Number(ms)).getTimezoneOffset() * 60;
        return Math.floor(Number(ms) / 1000) + сдвиг;
    }

    function toSeries(points, pick, stepMs) {
        var out = [];
        var prevT = null;
        var prevSec = null;
        for (var i = 0; i < points.length; i++) {
            var p = points[i];
            var v = pick(p);
            var t = sec(p.t);
            if (prevSec !== null && t <= prevSec) continue;
            if (prevT !== null && stepMs && (p.t - prevT) > stepMs * 2.5) {
                out.push({ time: Math.floor((prevSec + t) / 2) });
            }
            if (v === null || v === undefined || !isFinite(v)) {
                out.push({ time: t });
            } else {
                out.push({ time: t, value: v });
            }
            prevT = p.t;
            prevSec = t;
        }
        return out;
    }

    function sig(seriesData) {
        var s = '';
        for (var i = 0; i < seriesData.length; i++) {
            var d = seriesData[i];
            s += d.length + ':' + (d.length ? d[0].time + ',' + d[d.length - 1].time
                + ',' + (d[d.length - 1].value === undefined ? 'x' : d[d.length - 1].value) : '') + ';';
        }
        return s;
    }

    function lines(key, spec) {
        var have = touch(key);
        var t = theme();
        var данные = (spec.series || []).map(function (s) {
            return toSeries(spec.points || [], s.pick, spec.stepMs);
        });

        if (have) {
            var новый = sig(данные);
            if (новый !== have.sig && have.series && have.series.length) {
                have.сырые = данные;
                if (!вГруппуДанные(have)) {
                    for (var i = 0; i < have.series.length; i++) {
                        try { have.series[i].setData(данные[i] || []); } catch (e) {  }
                    }
                    have.главная = данные[0] || [];
                }
                have.sig = новый;
                applyMarkers(have, spec, t);
            }
            if (spec.линии) линииЦены(have, spec.линии, t);
            return have.el;
        }

        var box = shell(spec.title || null, spec.hint || null);
        var базовая = spec.height || 160;
        var рост = ростЗапомненный(key);
        ростПоставить(box, рост === null ? базовая : рост);

        var запись = { el: box, chart: null, series: [], usedAt: Date.now(), sig: null, ключ: key };
        reg.set(key, запись);
        evict();

        if (!LWC) {
            note(box, 'График не загрузился.');
            return box;
        }
        if (!(spec.points || []).length) {
            note(box, 'Данных пока нет.');
            return box;
        }

        var chart = LWC.createChart(box._plot,
            Object.assign({ width: box._plot.clientWidth || 320 },
                baseOptions(t, box._рост || базовая)));
        запись.chart = chart;
        if (spec.поля) chart.applyOptions({ rightPriceScale: { scaleMargins: spec.поля } });
        свободныйКрай(chart, spec);

        (spec.series || []).forEach(function (s, i) {
            var точность = точностьРяда(данные[i] || []);
            var color = s.color || t[s.tone] || t.accent;
            var series = (spec.series.length === 1 && spec.area !== false)
                ? chart.addAreaSeries({
                    lineColor: color, topColor: color + '55', bottomColor: color + '05',
                    lineWidth: 2, priceLineVisible: false, lastValueVisible: true,
                    priceFormat: формат(точность),
                })
                : chart.addLineSeries({
                    priceFormat: формат(точность),
                    color: color, lineWidth: 2, priceLineVisible: false,
                    lastValueVisible: true,
                    lineStyle: s.dash ? 2 : 0,
                });
            try { series.setData(данные[i] || []); } catch (e) {  }
            запись.series.push(series);
        });
        запись.sig = sig(данные);
        запись.главная = данные[0] || [];
        запись.сырые = данные;
        applyMarkers(запись, spec, t);
        if (spec.полоса) полосаВремени(chart, данные[0] || [], spec.полоса, t);
        if (spec.линии) линииЦены(запись, spec.линии, t);
        drawLegend(box, spec.series || [], t);
        makeFullscreen(box, запись);
        box._grip.hidden = false;
        makeResizer(box, key, базовая);
        своиРуки(box, запись);
        жестыПальцем(box, запись);
        вписыватьПриСужении(запись);
        вГруппу(запись, spec.группа);

        try { chart.timeScale().fitContent(); } catch (e) {  }

        if (window.ResizeObserver) {
            try {
                запись.ro = new ResizeObserver(function () {
                    try {
                        chart.applyOptions({
                            width: box._plot.clientWidth || 320,
                            height: box._plot.clientHeight || box._рост || базовая,
                        });
                        if (!запись.свойМасштаб) chart.timeScale().fitContent();
                    } catch (e) {  }
                });
                запись.ro.observe(box._plot);
            } catch (e) {  }
        }
        return box;
    }

    function applyMarkers(запись, spec, t) {
        if (!запись.series || !запись.series.length) return;
        var поЛиниям = запись.series.map(function () { return []; });
        (spec.markers || []).forEach(function (x) {
            var i = x.ряд >= 0 && x.ряд < поЛиниям.length ? x.ряд : 0;
            поЛиниям[i].push({
                time: sec(x.t),
                position: x.position || 'aboveBar',
                color: t[x.tone] || t.warn,
                shape: x.shape || 'circle',
                text: x.text || '',
            });
        });
        поЛиниям.forEach(function (m) { m.sort(function (a, b) { return a.time - b.time; }); });
        var новый = JSON.stringify(поЛиниям);
        if (новый === запись.markersSig) return;
        try {
            поЛиниям.forEach(function (m, i) { if (i === 0 || m.length || запись.markersSig) запись.series[i].setMarkers(m); });
            запись.markersSig = новый;
        } catch (e) {  }
    }

    function полосаВремени(chart, ряд, полоса, t) {
        var от = sec(полоса.от), до = sec(полоса.до);
        var точки = ряд.filter(function (d) { return d.time >= от && d.time <= до; })
            .map(function (d) { return { time: d.time, value: 1 }; });
        if (!точки.length) return;
        try {
            var h = chart.addHistogramSeries({ priceScaleId: 'полоса', color: (t[полоса.tone] || t.accent) + '30',
                priceLineVisible: false, lastValueVisible: false, base: 0 });
            chart.priceScale('полоса').applyOptions({ scaleMargins: { top: 0, bottom: 0 }, visible: false });
            h.setData(точки);
        } catch (e) {  }
    }

    function точкиСвечей(ряды, спец, t) {
        return ряды.map(function (k) {
            var точка = { time: sec(k.t), open: k.o, high: k.h, low: k.l, close: k.c };
            return точка;
        });
    }

    function меткиСвои(спец, t) {
        return (спец.метки || []).map(function (м) {
            return {
                time: sec(м.t),
                position: м.низ ? 'belowBar' : 'aboveBar',
                shape: м.низ ? 'arrowUp' : 'arrowDown',
                color: t[м.тон] || t.accent,
                text: м.текст || '',
            };
        });
    }

    function меткиДля(ряды, спец, t) {
        if (спец.метки && спец.метки.length) return меткиСвои(спец, t);
        return [];
    }

    function поставитьМетки(запись, метки) {
        if (!запись.свеча) return;
        var новый = JSON.stringify(метки || []);
        if (новый === запись.markersSig) return;
        запись.markersSig = новый;
        try { запись.свеча.setMarkers(метки || []); } catch (e) {  }
    }

    function подписьСвечей(ряды, спец) {
        if (!ряды || !ряды.length) return 'нет';
        return ряды.length + '|' + ряды[0].t + '|' + ряды[ряды.length - 1].t
            + '|' + ряды[ряды.length - 1].c;
    }

    function свечи(ключ, спец) {
        var t = theme();
        var ряды = (спец.свечи || []).filter(function (k) {
            return k && isFinite(k.o) && isFinite(k.h) && isFinite(k.l) && isFinite(k.c);
        });
        var have = touch(ключ);

        if (have) {
            var подпись = подписьСвечей(ряды, спец);
            if (have.свеча && ряды.length && подпись !== have.sig) {
                have.сырыеСвечи = точкиСвечей(ряды, спец, t);
                if (!вГруппуДанные(have)) {
                    try { have.свеча.setData(have.сырыеСвечи); } catch (e) {  }
                }
                have.главная = главнаяСвечей(ряды);
                have.sig = подпись;
                have.ряды = ряды;
                поставитьМетки(have, меткиДля(ряды, спец, t));
            }
            if (!have.свеча && ряды.length) {
                try { if (have.chart) have.chart.remove(); } catch (e) {  }
                if (have.ro) { try { have.ro.disconnect(); } catch (e) {  } }
                reg.delete(ключ);
            } else {
                have.вписать = ценыВписать(спец);
                if (спец.линии) линииЦены(have, спец.линии, t);
                if (спец.наложения) наложенияДанные(have, спец.наложения, t);
                if (have.ohlc) строкаСвечи(have, null);
                return have.el;
            }
        }

        var box = shell(спец.заголовок || null, спец.подпись || null);
        var базовая = спец.высота || 200;
        var рост = ростЗапомненный(ключ);
        ростПоставить(box, рост === null ? базовая : рост);

        var запись = {
            el: box, chart: null, series: [], свеча: null, ряды: ряды,
            usedAt: Date.now(), sig: null, линииСпис: [], ключ: ключ,
            покой: !!спец.покой && !тонкийУказатель(),
        };
        reg.set(ключ, запись);
        evict();

        if (!LWC) { note(box, 'График не загрузился.'); return box; }
        if (!ряды.length) {
            note(box, спец.почему || 'Свечей за это окно нет.');
            return box;
        }

        var chart = LWC.createChart(box._plot,
            Object.assign({ width: box._plot.clientWidth || 320 },
                baseOptions(t, box._рост || базовая)));
        запись.chart = chart;
        свободныйКрай(chart, спец);

        var свеча = chart.addCandlestickSeries({
            upColor: t.ok, downColor: t.bad,
            wickUpColor: t.ok, wickDownColor: t.bad,
            borderVisible: false,
            priceFormat: формат(typeof спец.точность === 'number' ? спец.точность : точностьЦены(ряды)),
            autoscaleInfoProvider: function (base) {
                var р = base();
                var л = запись.вписать;
                if (!р || !р.priceRange || !л || !л.length) return р;
                р.priceRange.minValue = Math.min(р.priceRange.minValue, Math.min.apply(null, л));
                р.priceRange.maxValue = Math.max(р.priceRange.maxValue, Math.max.apply(null, л));
                return р;
            },
        });
        запись.вписать = ценыВписать(спец);
        запись.сырыеСвечи = точкиСвечей(ряды, спец, t);
        try { свеча.setData(запись.сырыеСвечи); } catch (e) {  }
        запись.свеча = свеча;
        запись.series = [свеча];
        запись.sig = подписьСвечей(ряды, спец);
        запись.главная = главнаяСвечей(ряды);
        поставитьМетки(запись, меткиДля(ряды, спец, t));
        if (спец.линии) линииЦены(запись, спец.линии, t);
        if (спец.наложения) наложенияДанные(запись, спец.наложения, t);
        if (спец.строкаСвечи) строкаСвечиЗавести(box, запись, спец);
        if (запись.покой) покой(запись, true);

        makeFullscreen(box, запись);
        box._grip.hidden = false;
        makeResizer(box, ключ, базовая);
        своиРуки(box, запись);
        жестыПальцем(box, запись);
        вписыватьПриСужении(запись);
        вГруппу(запись, спец.группа);
        try { chart.timeScale().fitContent(); } catch (e) {  }

        if (window.ResizeObserver) {
            try {
                запись.ro = new ResizeObserver(function () {
                    try {
                        chart.applyOptions({
                            width: box._plot.clientWidth || 320,
                            height: box._plot.clientHeight || box._рост || базовая,
                        });
                        if (!запись.свойМасштаб) chart.timeScale().fitContent();
                    } catch (e) {  }
                });
                запись.ro.observe(box._plot);
            } catch (e) {  }
        }
        return box;
    }

    function ценыВписать(спец) {
        if (!спец.вписатьЛинии || !спец.линии) return null;
        return спец.линии.filter(function (л) { return л && л.вписать !== false; })
            .map(function (л) { return л.цена; }).filter(function (ц) { return isFinite(ц); });
    }

    function наложенияДанные(запись, наложения, t) {
        if (!запись.chart) return;
        запись.наложения = запись.наложения || [];
        var слева = false;
        наложения.forEach(function (н, i) {
            if (!н) return;
            if (н.шкала === 'left') слева = true;
            var с = запись.наложения[i];
            if (!с) {
                try {
                    с = запись.наложения[i] = {
                        серия: запись.chart.addLineSeries({
                            color: н.цвет || t[н.тон] || t.accent, lineWidth: н.ширина || 1,
                            priceScaleId: н.шкала === 'left' ? 'left' : 'right',
                            priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false,
                            priceFormat: формат(typeof н.точность === 'number' ? н.точность : 2),
                        }),
                        sig: null,
                    };
                } catch (e) { return; }
            }
            var точки = (н.точки || []).filter(function (p) { return p && isFinite(p.v); });
            var подпись = точки.length + '|' + (точки.length ? точки[0].t + '|' + точки[точки.length - 1].t + '|' + точки[точки.length - 1].v : '');
            if (подпись === с.sig) return;
            с.sig = подпись;
            var данные = [], прошлое = null;
            точки.forEach(function (p) {
                var x = sec(p.t);
                if (прошлое !== null && x <= прошлое) return;
                данные.push({ time: x, value: p.v });
                прошлое = x;
            });
            try { с.серия.setData(данные); } catch (e) {  }
        });
        if (слева && !запись.леваяШкала) {
            запись.леваяШкала = true;
            try { запись.chart.applyOptions({ leftPriceScale: { visible: true, borderVisible: false, entireTextOnly: true } }); } catch (e) {  }
        }
        if (запись.el) drawLegend(запись.el, наложения.map(function (н) { return { name: н && н.имя, color: н && (н.цвет || t[н.тон]) }; }), t);
    }

    function строкаСвечиЗавести(box, запись, спец) {
        var el = document.createElement('div');
        el.className = 'chartbox-ohlc';
        box.insertBefore(el, box._plot);
        запись.ohlc = { el: el, имя: спец.строкаСвечи, точность: typeof спец.точность === 'number' ? спец.точность : 2, суффикс: спец.суффиксСвечи || '' };
        try {
            запись.chart.subscribeCrosshairMove(function (п) {
                var д = п && п.seriesData && запись.свеча ? п.seriesData.get(запись.свеча) : null;
                строкаСвечи(запись, д && isFinite(д.open) ? д : null);
            });
        } catch (e) {  }
        строкаСвечи(запись, null);
    }

    function строкаСвечи(запись, д) {
        var о = запись.ohlc;
        if (!о) return;
        if (!д) {
            var р = запись.ряды && запись.ряды[запись.ряды.length - 1];
            д = р ? { open: р.o, high: р.h, low: р.l, close: р.c } : null;
        }
        о.el.textContent = '';
        var имя = document.createElement('b');
        имя.textContent = о.имя + ' ';
        о.el.appendChild(имя);
        if (!д) return;
        var тон = д.close >= д.open ? 'pos' : 'neg';
        [['O', д.open], ['H', д.high], ['L', д.low], ['C', д.close]].forEach(function (п) {
            var s = document.createElement('span');
            s.className = тон;
            s.textContent = п[0] + ' ' + Number(п[1]).toFixed(о.точность) + о.суффикс + '  ';
            о.el.appendChild(s);
        });
    }

    function главнаяСвечей(ряды) {
        return ряды.map(function (k) { return { time: sec(k.t), value: k.c }; });
    }

    function точностьЦены(ряды) {
        var м = 0;
        for (var i = 0; i < ряды.length; i++) if (ряды[i].c > м) м = ряды[i].c;
        if (!(м > 0)) return 2;
        if (м >= 100) return 2;
        if (м >= 1) return 4;
        if (м >= 0.01) return 5;
        return 8;
    }

    function линииЦены(запись, линии, t) {
        var ряд = запись.свеча || (запись.series && запись.series[0]);
        if (!ряд) return;
        var новый = JSON.stringify(линии || []);
        if (запись.линииSig === новый) return;
        запись.линииSig = новый;

        (запись.линииСпис || []).forEach(function (ln) {
            try { ряд.removePriceLine(ln); } catch (e) {  }
        });
        запись.линииСпис = [];
        (линии || []).forEach(function (о) {
            if (!о || !isFinite(о.цена)) return;
            try {
                запись.линииСпис.push(ряд.createPriceLine({
                    price: Number(о.цена),
                    color: о.цвет || t[о.тон] || t.accent,
                    lineWidth: о.ширина || 1,
                    lineStyle: о.пунктир ? 2 : 0,
                    axisLabelVisible: true,
                    title: о.имя || '',
                }));
            } catch (e) {  }
        });
    }

    function forget(prefix) {
        Array.from(reg.keys()).forEach(function (k) {
            if (k.indexOf(prefix) !== 0) return;
            var v = reg.get(k);
            try { if (v.ro) v.ro.disconnect(); } catch (e) {  }
            try { if (v.chart) v.chart.remove(); } catch (e) {  }
            reg.delete(k);
        });
    }

    function available() { return !!LWC; }
    function size() { return reg.size; }

    return {
        lines: lines,
        свечи: свечи,
        forget: forget,
        available: available,
        size: size,
        цветПоИмени: цветПоИмени,
        _toSeries: toSeries,
        _сеткаГруппы: сеткаГруппы,
        _линияВСетку: линияВСетку,
        _свечиВСетку: свечиВСетку,
        _запись: function (ключ) { return reg.get(ключ) || null; },
        _sig: sig,
        _baseOptions: baseOptions,
        _вписыватьПриСужении: вписыватьПриСужении,
    };
}());

window.Charts = Charts;
