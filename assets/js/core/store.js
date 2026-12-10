const {
    useState,
    useEffect,
    useRef
} = React;

const html = htm.bind(React.createElement);

/* =========================================================
Persistence: window.storage (Claude) -> localStorage -> memory
========================================================= */
const memStore = {};

const store = {
    async get(k) {
        try {
            if (window.storage) {
                const r = await window.storage.get(k);
                return r ? JSON.parse(r.value) : null;
            }
        } catch (e) {}
        try {
            const v = localStorage.getItem(k);
            if (v !== null) return JSON.parse(v);
        } catch (e) {}
        
        return memStore[k] ?? null;
    },
    async set(k, v) {
        let ok = false;
        try {
            if (window.storage) {
                await window.storage.set(k, JSON.stringify(v));
                ok = true;
            }
        } catch (e) {}
        try {
            localStorage.setItem(k, JSON.stringify(v));
            ok = true;
        } catch (e) {}
        
        if (!ok) memStore[k] = v;
    }
};

// Small synchronous localStorage helpers for UI preferences (tab, view
// settings…) where the async store above would be overkill.
const prefs = {
    get(k, fallback) {
        try {
            const v = localStorage.getItem(k);
            if (v === null) return fallback;
            try {
                return JSON.parse(v);
            } catch (e) {
                return v; // legacy raw-string value (e.g. older `selah-tab`)
            }
        } catch (e) {
            return fallback;
        }
    },
    set(k, v) {
        try {
            localStorage.setItem(k, JSON.stringify(v));
        } catch (e) {}
    }
};

const uid = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const langLabel = l => l === 'zh' ? 'Chinese' : l === 'bilingual' ? 'Bilingual' : 'English';

// Two songs are "the same song" if title + author match (case/space-insensitive).
const songKey = s => ((s.title || '') + '|' + (s.author || '')).trim().toLowerCase().replace(/\s+/g, ' ');
const sameSong = (a, b) => songKey(a) === songKey(b);

const TABS = ['search', 'library', 'setlist', 'key'];
const TAB_LABELS = { search: 'Search', library: 'Library', setlist: 'Setlist', key: 'Key' };
