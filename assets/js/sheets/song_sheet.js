/* =========================================================
Song view sheet
========================================================= */
const LYRIC_SCALES = [0.85, 1, 1.15, 1.3, 1.5, 1.75];

// Keeps the screen awake while lyrics are on screen (Screen Wake Lock API,
// where supported). The lock is dropped by the browser when the tab is
// hidden, so it's re-acquired when the app becomes visible again.
function useWakeLock() {
    useEffect(() => {
        if (!('wakeLock' in navigator)) return;
        let lock = null, alive = true;
        const acquire = async () => {
            if (!alive || document.visibilityState !== 'visible' || (lock && !lock.released)) return;
            try {
                const l = await navigator.wakeLock.request('screen');
                // The sheet may have closed while the request was pending.
                if (!alive) { l.release().catch(() => {}); return; }
                lock = l;
            } catch (e) {}
        };
        const onVis = () => { if (document.visibilityState === 'visible') acquire(); };
        acquire();
        document.addEventListener('visibilitychange', onVis);
        return () => {
            alive = false;
            document.removeEventListener('visibilitychange', onVis);
            if (lock) lock.release().catch(() => {});
        };
    }, []);
}

function SongSheet({
    song,
    preview,
    inLibrary,
    context,
    onSave,
    onEdit,
    onAddToPl,
    onDelete,
    showToast
}) {
    useWakeLock();

    const [view, setViewState] = useState(() => prefs.get('selah-view', { pinyin: true, scale: 1 }));
    const setView = patch => setViewState(v => {
        const next = { ...v, ...patch };
        prefs.set('selah-view', next);
        return next;
    });
    const zh = hasChinese(song.lyrics);
    const found = LYRIC_SCALES.indexOf(view.scale);
    const si = found === -1 ? 1 : found; // unknown stored value → default size
    const scale = LYRIC_SCALES[si];
    const bump = d => setView({ scale: LYRIC_SCALES[Math.min(LYRIC_SCALES.length - 1, Math.max(0, si + d))] });

    return html`
        <div>
            <div className="flex items-center gap-2 mb-3">
            ${zh && html`
                <button className=${segBtn(view.pinyin)} aria-pressed=${view.pinyin}
                onClick=${() => setView({ pinyin: !view.pinyin })}>Pinyin</button>`}
            <div className="ml-auto flex items-center gap-1.5" role="group" aria-label="Lyrics text size">
                <button className=${segBtn()} aria-label="Smaller text" disabled=${si <= 0} onClick=${() => bump(-1)}>A−</button>
                <button className=${segBtn()} aria-label="Larger text" disabled=${si >= LYRIC_SCALES.length - 1} onClick=${() => bump(1)}>A+</button>
            </div>
            </div>
            <div className=${SONGVIEW}>
            ${song.key ? html`<div className=${KEYCHIP}>${song.key}</div>` : null}
            <h3 className=${SONGVIEW_H3}>${song.title}</h3>
            <div className=${SONGVIEW_AUTHOR}>${song.author ? song.author + ' · ' : ''}${langLabel(song.language)}</div>
            <div className=${SONGVIEW_RULE}></div>
            <${Lyrics} text=${song.lyrics || ''} showPinyin=${view.pinyin} scale=${scale}/>
            </div>
            ${preview
                ? html`
                <div className=${cx(ACTIONS, 'mt-3.5')}>
                    <button className=${btnClass('small')} disabled=${inLibrary} onClick=${() => onSave(song)}>${inLibrary ? 'In library ✓' : 'Save to library'}</button>
                    <button className=${cx(btnClass('small quiet'), 'flex items-center gap-1.5')} onClick=${() => shareText(song.title, songShareText(song), showToast)}>${ICON_SHARE} Share</button>
                </div>`
                : html`
                <div className="flex gap-1.5 flex-wrap mt-3.5 items-center">
                    <button className=${cx(btnClass('small'), 'whitespace-nowrap')} onClick=${() => onAddToPl(song)}>+ Add to setlist</button>
                    <button className=${btnClass('small quiet')} onClick=${() => onEdit(song)}>Edit</button>
                    <button className=${cx(btnClass('small quiet'), 'flex items-center gap-1.5')} onClick=${() => shareText(song.title, songShareText(song), showToast)}>
                    <span className="hidden min-[380px]:inline-flex">${ICON_SHARE}</span>Share
                    </button>
                    <button className=${cx(btnClass('small danger'), 'whitespace-nowrap')} onClick=${() => onDelete(song)}
                    aria-label=${context && context.kind === 'setlist' ? 'Remove from setlist' : 'Delete song'}>
                    ${context && context.kind === 'setlist' ? 'Remove' : 'Delete'}
                    </button>
                </div>`}
        </div>`;
}
