const CACHE_NAME = 'shalom-cache-v5';
const ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './assets/css/app.css',
    './assets/js/tailwind.config.js',
    './assets/js/lib/htm.js',
    './assets/js/core/store.js',
    './assets/js/core/ui.js',
    './assets/js/core/icons.js',
    './assets/js/core/pitch.js',
    './assets/js/core/pinyin.js',
    './assets/js/core/share.js',
    './assets/js/core/json_extract.js',
    './assets/js/core/ai_search.js',
    './assets/js/core/swipe_row.js',
    './assets/js/panels/search_panel.js',
    './assets/js/panels/library_panel.js',
    './assets/js/panels/setlist_panel.js',
    './assets/js/panels/key_panel.js',
    './assets/js/sheets/song_sheet.js',
    './assets/js/sheets/edit_sheet.js',
    './assets/js/sheets/settings_sheet.js',
    './assets/js/sheets/pickpl_sheet.js',
    './assets/js/sheets/newpl_sheet.js',
    './assets/js/app.js',
    './assets/icons/icon-192.png',
    './assets/icons/icon-512.png',
    './assets/icons/icon-512-maskable.png'
];

// These rarely change once shipped, so they're safe to serve cache-first.
const CACHE_FIRST = ['/assets/icons/icon-192.png', '/assets/icons/icon-512.png', '/assets/icons/icon-512-maskable.png'];

// Install event - cache static assets
self.addEventListener('install', e => {
    e.waitUntil(
        caches.open(CACHE_NAME).then(cache =>
            Promise.all(
                ASSETS.map(asset =>
                    cache.add(asset).catch(err => {
                        console.warn('[SW] Failed to cache asset:', asset, err);
                    })
                )
            )
        )
    );
    self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', e => {
    e.waitUntil(
        caches.keys().then(keys => Promise.all(
            keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
        ))
    );
    self.clients.claim();
});

// Third-party libraries are loaded from version-pinned CDN URLs, so a cached
// copy never goes stale — serve them cache-first (fast + offline-safe).
const CDN_CACHE_FIRST_HOSTS = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'fonts.gstatic.com'];

// Opaque responses (cross-origin, no CORS) hide their status, so a failed
// fetch looks the same as a good one. Cache-first entries never self-heal,
// so they must be a verified 200; network-first entries get replaced on the
// next online load, so opaque is acceptable there. (The pinned CDN scripts
// are loaded with crossorigin="anonymous", so they are not opaque.)
function putInCache(req, res, allowOpaque) {
    if (!res || !(res.ok || (allowOpaque && res.type === 'opaque'))) return;
    const copy = res.clone();
    caches.open(CACHE_NAME).then(cache => cache.put(req, copy)).catch(() => {});
}

// Fetch event
self.addEventListener('fetch', e => {
    // Only GETs are cacheable (cache.put rejects anything else).
    if (e.request.method !== 'GET') return;

    const url = new URL(e.request.url);

    // Never intercept or cache AI API calls — let them go straight to the network.
    if (url.hostname === 'generativelanguage.googleapis.com' || url.hostname === 'api.anthropic.com') {
        return;
    }

    // Icons and pinned CDN libraries: cache-first.
    if (CACHE_FIRST.some(p => url.pathname.endsWith(p)) || CDN_CACHE_FIRST_HOSTS.includes(url.hostname)) {
        e.respondWith(
            caches.match(e.request).then(cached => cached || fetch(e.request).then(res => {
                putInCache(e.request, res, false);
                return res;
            }).catch(() => Response.error()))
        );
        return;
    }

    // App shell (HTML/CSS/JS/manifest) and page navigations: network-first,
    // so a new deploy shows up the next time you open the app with a
    // connection, with no manual cache-busting needed. Falls back to the
    // cached copy when offline.
    e.respondWith(
        fetch(e.request).then(res => {
            putInCache(e.request, res, true);
            return res;
        }).catch(() =>
            caches.match(e.request).then(cached => {
                if (cached) return cached;
                if (e.request.mode === 'navigate') return caches.match('./index.html');
                return Response.error();
            })
        )
    );
});
