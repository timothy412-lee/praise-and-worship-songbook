/* =========================================================
Sharing, clipboard, and backup (export / import) helpers
========================================================= */

// Copies text to the clipboard, falling back to the legacy execCommand path
// for browsers / contexts (http, older iOS) without the async Clipboard API.
async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    if (!ok) throw new Error('copy failed');
}

// Uses the native share sheet when available, otherwise copies to clipboard.
async function shareText(title, text, showToast) {
    if (navigator.share) {
        try {
            await navigator.share({ title, text });
        } catch (e) {
            // user cancelled the share sheet — nothing to report
        }
        return;
    }
    try {
        await copyText(text);
        showToast && showToast('Copied to clipboard');
    } catch (e) {
        showToast && showToast('Could not share');
    }
}

const songShareText = song =>
    `${song.title}${song.key ? ' (Key ' + song.key + ')' : ''}\n${song.author || ''}\n\n${lyricsWithPinyinText(song.lyrics || '')}`;

const setlistShareText = pl =>
    pl.name + '\n\n' + pl.songs.map((s, i) =>
        `${i + 1}. ${s.title}${s.author ? ' — ' + s.author : ''}${s.key ? ' (Key ' + s.key + ')' : ''}`
    ).join('\n');

/* ---------- backup ---------- */
const BACKUP_FORMAT = 'shalom-backup';

// Resolves to a short status message for the toast. Prefers the native share
// sheet with a file (reliable in iOS home-screen PWAs, where <a download> of a
// blob often silently does nothing), falling back to a regular download.
async function exportBackup(library, playlists) {
    const data = { format: BACKUP_FORMAT, version: 1, exportedAt: new Date().toISOString(), library, playlists };
    const name = 'shalom-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    const json = JSON.stringify(data, null, 2);

    if (typeof File === 'function' && navigator.canShare && navigator.share) {
        const file = new File([json], name, { type: 'application/json' });
        if (navigator.canShare({ files: [file] })) {
            try {
                await navigator.share({ files: [file], title: 'Shalom backup' });
                return 'Backup shared';
            } catch (e) {
                if (e && e.name === 'AbortError') return '';
                // fall through to a plain download
            }
        }
    }

    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return 'Backup downloaded';
}

const normalizeSong = s => ({
    id: typeof s.id === 'string' && s.id ? s.id : uid(),
    title: String(s.title || 'Untitled'),
    author: String(s.author || ''),
    language: ['en', 'zh', 'bilingual'].includes(s.language) ? s.language : (hasChinese(s.lyrics) ? 'zh' : 'en'),
    key: String(s.key || ''),
    lyrics: String(s.lyrics || ''),
    addedAt: Number(s.addedAt) || Date.now()
});

// Parses a backup file and returns { library, playlists } with every song
// normalised. Throws a user-readable Error on anything unrecognisable.
function parseBackup(text) {
    let data;
    try {
        data = JSON.parse(text);
    } catch (e) {
        throw new Error('Not a valid backup file');
    }
    if (!data || data.format !== BACKUP_FORMAT || !Array.isArray(data.library) || !Array.isArray(data.playlists)) {
        throw new Error('Not a Shalom backup file');
    }
    const library = data.library.filter(s => s && typeof s === 'object').map(normalizeSong);
    const playlists = data.playlists
        .filter(p => p && typeof p === 'object' && Array.isArray(p.songs))
        .map(p => ({
            id: typeof p.id === 'string' && p.id ? p.id : uid(),
            name: String(p.name || 'Setlist'),
            songs: p.songs.filter(s => s && typeof s === 'object').map(normalizeSong)
        }));
    return { library, playlists };
}
