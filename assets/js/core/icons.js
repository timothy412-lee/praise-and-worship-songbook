/* =========================================================
Icons (inline SVG, stroke = currentColor)
========================================================= */
const ICON_BASE = 'stroke-current fill-none stroke-[1.8] [stroke-linecap:round] [stroke-linejoin:round] shrink-0';
const NAV_ICON_CLASS = cx('w-[21px] h-[21px]', ICON_BASE);

// Small inline icon for buttons; `size` is a Tailwind w/h pair.
const svg = (children, size = 'w-[18px] h-[18px]') =>
    html`<svg viewBox="0 0 24 24" className=${cx(size, ICON_BASE)} aria-hidden="true">${children}</svg>`;

const ICONS = {
    search: html`<svg viewBox="0 0 24 24" className=${NAV_ICON_CLASS} aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>`,
    library: html`<svg viewBox="0 0 24 24" className=${NAV_ICON_CLASS} aria-hidden="true"><path d="M4 4h6v16H4zM10 4h6v16h-6zM16 5l4-1v16l-4 1z"/></svg>`,
    setlist: html`<svg viewBox="0 0 24 24" className=${NAV_ICON_CLASS} aria-hidden="true"><line x1="4" y1="6" x2="14" y2="6"/><line x1="4" y1="12" x2="14" y2="12"/><line x1="4" y1="18" x2="10" y2="18"/><path d="M18 6v8.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>`,
    key: html`<svg viewBox="0 0 24 24" className=${NAV_ICON_CLASS} aria-hidden="true"><path d="M12 3v10.5"/><circle cx="9.5" cy="15.5" r="3.5"/><path d="M12 3l5 2v3l-5-2"/></svg>`,
};

const ICON_SETTINGS = svg(html`<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>`, 'w-[21px] h-[21px]');
const ICON_TRASH = svg(html`<path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>`);
const ICON_CLOSE = svg(html`<path d="M6 6l12 12M18 6L6 18"/>`, 'w-5 h-5');
const ICON_SHARE = svg(html`<path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>`, 'w-4 h-4');
