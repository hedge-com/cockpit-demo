// Значки меню и мини-графики.
import { sparkline } from './spark.js';
const с = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const ИК = {
    обзор: с('<path d="M4 11l8-7 8 7v9H4z"/>'), цены: с('<path d="M4 8h13l-3-3M20 16H7l3 3"/>'),
    скринер: с('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>'), боты: с('<path d="M5 9h14v10H5zM12 9V5M9 13v2M15 13v2"/>'),
    сделки: с('<path d="M6 4h12v16H6zM9 9h6M9 13h6"/>'), тесты: с('<path d="M9 4h6M10 4v6l-5 9h14l-5-9V4"/>'),
    система: с('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
    ещё: с('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>'), обновить: с('<path d="M19 12a7 7 0 1 1-2-5l2 2M19 4v5h-5"/>'),
    вниз: с('<path d="M7 10l5 5 5-5"/>'), луна: с('<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>'),
    солнце: с('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>'),
    глаз: с('<path d="M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.500"/>'),
    глазНет: с('<path d="M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6zM4 20L20 4"/>'),
};

// Мини-график: ряд чисел → маленькая линия.
export const искра = (v, color) => { if (v.length < 2) return ''; const ш = Math.max(1, Math.floor(v.length / 60)); return sparkline(v.filter((_, i) => i % ш === 0 || i === v.length - 1), { color }); };
