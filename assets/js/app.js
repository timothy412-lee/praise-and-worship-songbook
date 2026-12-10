/* =========================================================
App
========================================================= */

// Slide-down-to-close for bottom sheets. A drag can start from the sticky
// header (always) or from the sheet body while it's scrolled to the top.
// Pointer capture is deferred until the gesture is clearly a downward drag,
// so ordinary taps on buttons inside the sheet are never retargeted.
function useSheetDrag(sheetRef, onClose) {
    const [dragY, setDragY] = useState(0);
    const st = useRef({ tracking: false, dragging: false, startX: 0, startY: 0, dy: 0 });

    const onPointerDown = e => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.target.closest('input, textarea, select, button, a, audio, [role="button"]')) return;
        const el = sheetRef.current;
        const fromHead = !!e.target.closest('[data-sheet-head]');
        if (!fromHead && el && el.scrollTop > 0) return;
        st.current = { tracking: true, dragging: false, startX: e.clientX, startY: e.clientY, dy: 0 };
    };

    const onPointerMove = e => {
        const s = st.current;
        if (!s.tracking) return;
        const dx = e.clientX - s.startX, dy = e.clientY - s.startY;
        if (!s.dragging) {
            if (dy < -4 || (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy))) { s.tracking = false; return; }
            if (dy < 6) return;
            s.dragging = true;
            try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
        }
        s.dy = Math.max(0, dy);
        setDragY(s.dy);
    };

    const onPointerUp = e => {
        const s = st.current;
        const wasDragging = s.dragging, dy = s.dy;
        st.current = { tracking: false, dragging: false, startX: 0, startY: 0, dy: 0 };
        if (!wasDragging) return;
        setDragY(0);
        // pointercancel means the browser took over the gesture — never close on that.
        if (e.type === 'pointerup' && dy > 90) onClose();
    };

    const style = {
        transform: dragY ? `translateY(${dragY}px)` : undefined,
        transition: st.current.dragging ? 'none' : 'transform 0.2s ease'
    };

    return { style, reset: () => setDragY(0), handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp } };
}

function App() {
    const [tab, setTabState] = useState(() => {
        const h = (location.hash || '').replace('#', '');
        if (TABS.includes(h)) return h;
        const t = prefs.get('selah-tab', null);
        return TABS.includes(t) ? t : 'search';
    });

    const setTab = t => {
        setTabState(t);
        prefs.set('selah-tab', t);
        try {
            history.replaceState(null, '', '#' + t);
        } catch (e) {}
    };

    useEffect(() => {
        const onHash = () => {
            const h = (location.hash || '').replace('#', '');
            if (TABS.includes(h)) setTabState(h);
        };
        window.addEventListener('hashchange', onHash);
        return () => window.removeEventListener('hashchange', onHash);
    }, []);

    const [loaded, setLoaded] = useState(false);
    const [lib, setLib] = useState([]);
    const [pls, setPls] = useState([]);
    const [curPl, setCurPlState] = useState('');
    const [apiKey, setApiKey] = useState('');
    const [sheet, setSheet] = useState(null);
    const [toast, setToast] = useState(null); // { msg, action?: { label, fn } }
    const toastTimer = useRef(0);
    const [updateReady, setUpdateReady] = useState(false);
    const sheetElRef = useRef(null);

    const setCurPl = id => {
        setCurPlState(id);
        prefs.set('selah-curpl', id);
    };

    useEffect(() => {
        const onUpdate = () => setUpdateReady(true);
        window.addEventListener('shalom:update-ready', onUpdate);
        return () => window.removeEventListener('shalom:update-ready', onUpdate);
    }, []);

    /* ---------- load + persist ---------- */
    useEffect(() => {
        (async () => {
            const l = (await store.get('selah-library')) || [];
            let p = (await store.get('selah-playlists')) || [];
            if (p.length === 0) {
                p = [{ id: 'pl-thisweek', name: 'This Week', songs: [] }];
            }

            // One-time migration: older setlists stored `songIds` referencing the
            // shared library by id. Convert those into independent song copies so
            // each setlist (and the library) can be edited without affecting the
            // others going forward. (Persisted by the effect below.)
            p = p.map(pl => {
                if (pl.songs) return pl;
                const songs = (pl.songIds || [])
                    .map(sid => l.find(x => x.id === sid))
                    .filter(Boolean)
                    .map(s => ({ ...s, id: uid() }));
                const { songIds, ...rest } = pl;
                return { ...rest, songs };
            });

            const savedPl = prefs.get('selah-curpl', null);
            setLib(l);
            setPls(p);
            setCurPlState(p.some(x => x.id === savedPl) ? savedPl : p[0].id);
            setApiKey((await store.get('selah-apikey')) || '');
            setLoaded(true); // must be last: it unlocks the persist effects below
        })();
    }, []);

    // Persist on change — gated on `loaded` so the initial empty state can
    // never overwrite stored data before the async load has finished.
    useEffect(() => { if (loaded) store.set('selah-library', lib); }, [lib, loaded]);
    useEffect(() => { if (loaded) store.set('selah-playlists', pls); }, [pls, loaded]);

    /* ---------- toast ---------- */
    const showToast = (msg, action) => {
        setToast({ msg, action });
        clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(null), action ? 5000 : 2400);
    };
    const undoToast = (msg, undo) => showToast(msg, { label: 'Undo', fn: undo });

    /* ---------- sheet chrome ---------- */
    const closeSheet = () => setSheet(null);
    const drag = useSheetDrag(sheetElRef, closeSheet);

    useEffect(() => {
        if (!sheet) return;
        drag.reset();
        const onKey = e => { if (e.key === 'Escape') setSheet(null); };
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKey);
        };
    }, [!!sheet]);

    /* ---------- library ---------- */
    const saveNewSong = s => {
        const song = {
            id: uid(),
            title: s.title || 'Untitled',
            author: s.author || '',
            language: s.language || 'en',
            key: s.key || '',
            lyrics: s.lyrics || '',
            addedAt: Date.now()
        };
        setLib(l => [song, ...l]);
        return song;
    };

    const deleteSong = id => {
        const idx = lib.findIndex(x => x.id === id);
        if (idx === -1) return;
        const song = lib[idx];
        setLib(l => l.filter(x => x.id !== id));
        setSheet(null);
        undoToast(`Deleted "${song.title}"`, () => setLib(l => {
            if (l.some(x => x.id === id)) return l;
            const a = [...l];
            a.splice(Math.min(idx, a.length), 0, song);
            return a;
        }));
    };

    /* ---------- setlists ---------- */
    const updatePl = (plId, fn) => setPls(ps => ps.map(p => p.id === plId ? { ...p, songs: fn(p.songs) } : p));

    const moveInPl = (plId, i, d) => updatePl(plId, songs => {
        const j = i + d;
        if (j < 0 || j >= songs.length) return songs;
        const a = [...songs];
        [a[i], a[j]] = [a[j], a[i]];
        return a;
    });

    const removeFromPl = (plId, songId) => {
        const p = pls.find(x => x.id === plId);
        const idx = p ? p.songs.findIndex(x => x.id === songId) : -1;
        if (idx === -1) return;
        const song = p.songs[idx];
        updatePl(plId, songs => songs.filter(x => x.id !== songId));
        setSheet(null);
        undoToast(`Removed "${song.title}"`, () => updatePl(plId, songs => {
            if (songs.some(x => x.id === songId)) return songs;
            const a = [...songs];
            a.splice(Math.min(idx, a.length), 0, song);
            return a;
        }));
    };

    const deletePl = id => {
        const next = pls.filter(x => x.id !== id);
        if (next.length === 0) return;
        const gone = pls.find(x => x.id === id);
        const idx = pls.indexOf(gone);
        setPls(next);
        setCurPl(next[Math.max(0, idx - 1)].id);
        undoToast(`Deleted "${gone.name}"`, () => {
            setPls(ps => {
                if (ps.some(x => x.id === id)) return ps;
                const a = [...ps];
                a.splice(Math.min(idx, a.length), 0, gone);
                return a;
            });
            setCurPl(id);
        });
    };

    // Setlists hold independent copies of songs — they never share an id with
    // the library or other setlists, so edits in one place don't leak elsewhere.
    const addToPl = (plId, song) => updatePl(plId, songs => [...songs, { ...song, id: uid() }]);

    const createPl = (name, song) => {
        const p = { id: uid(), name, songs: song ? [{ ...song, id: uid() }] : [] };
        setPls(ps => [...ps, p]);
        setCurPl(p.id);
        setSheet(null);
        showToast(song ? `Added to ${name}` : `Created ${name}`);
    };

    /* ---------- edit / import ---------- */
    const saveEdit = f => {
        const ctx = sheet.context;
        if (sheet.song && ctx && ctx.kind === 'setlist') {
            // Editing a song opened from a setlist only updates that setlist's copy.
            updatePl(ctx.plId, songs => songs.map(x => x.id === sheet.song.id ? { ...x, ...f } : x));
        } else if (sheet.song) {
            setLib(l => l.map(x => x.id === sheet.song.id ? { ...x, ...f } : x));
        } else {
            saveNewSong(f);
        }
        setSheet(null);
        showToast('Saved');
    };

    const importBackup = data => {
        const libIds = new Set(lib.map(s => s.id));
        const newSongs = data.library.filter(s => !libIds.has(s.id) && !lib.some(x => sameSong(x, s)));
        const plIds = new Set(pls.map(p => p.id));
        const newPls = data.playlists.filter(p => !plIds.has(p.id));
        setLib(l => [...newSongs, ...l]);
        setPls(ps => [...ps, ...newPls]);
        setSheet(null);
        showToast(newSongs.length || newPls.length
            ? `Imported ${newSongs.length} song${newSongs.length === 1 ? '' : 's'} and ${newPls.length} setlist${newPls.length === 1 ? '' : 's'}`
            : 'Nothing new to import');
    };

    /* ---------- render ---------- */
    function renderSheet() {
        switch (sheet.type) {
            case 'song': {
                const ctx = sheet.context;
                return html`<${SongSheet} song=${sheet.song} preview=${!!sheet.preview} context=${ctx}
                    inLibrary=${lib.some(x => sameSong(x, sheet.song))}
                    onSave=${s => { saveNewSong(s); showToast('Saved to library'); }}
                    onEdit=${s => setSheet({ type: 'edit', song: s, context: ctx })}
                    onAddToPl=${s => setSheet({ type: 'pickpl', song: s })}
                    onDelete=${s => ctx && ctx.kind === 'setlist' ? removeFromPl(ctx.plId, s.id) : deleteSong(s.id)}
                    showToast=${showToast}/>`;
            }
            case 'edit':
                return html`<${EditSheet} song=${sheet.song} showToast=${showToast} onClose=${closeSheet} onSave=${saveEdit}/>`;
            case 'settings':
                return html`<${SettingsSheet} apiKey=${apiKey} lib=${lib} pls=${pls} showToast=${showToast}
                    onClose=${closeSheet}
                    onImport=${importBackup}
                    onSave=${k => {
                        setApiKey(k);
                        store.set('selah-apikey', k);
                        setSheet(null);
                        showToast(k ? 'Settings saved' : 'Settings saved (no API key)');
                    }}/>`;
            case 'pickpl':
                return html`<${PickPlSheet} song=${sheet.song} pls=${pls}
                    onNewPl=${() => setSheet({ type: 'newpl', song: sheet.song })}
                    onPick=${(plId, has) => {
                        if (!has) {
                            addToPl(plId, sheet.song);
                            showToast('Added to ' + (pls.find(p => p.id === plId) || {}).name);
                        }
                        setSheet(null);
                    }}/>`;
            case 'newpl':
                return html`<${NewPlSheet} showToast=${showToast} onClose=${closeSheet} onCreate=${name => createPl(name, sheet.song)}/>`;
            default:
                return null;
        }
    }

    return html`
        <${React.Fragment}>
            <header className="flex items-center bg-surface border-b border-line px-5 pt-[calc(env(safe-area-inset-top,0px)+16px)] pb-[13px]">
            <h1 className="font-bold text-xl tracking-wide text-primary">Shalom</h1>
            <button className=${cx(ICONBTN, 'ml-auto')} aria-label="Settings" title="Settings" onClick=${() => setSheet({ type: 'settings' })}>${ICON_SETTINGS}</button>
            </header>
            <main className="flex-1 overflow-y-auto px-4 pt-5 pb-[calc(96px+env(safe-area-inset-bottom,0px))]">
            <${SearchPanel} active=${tab === 'search'} apiKey=${apiKey} lib=${lib}
                onSaveSong=${saveNewSong}
                onViewSong=${s => setSheet({ type: 'song', song: s, preview: true })}
                onAddManual=${() => setSheet({ type: 'edit', song: null })}
                onOpenSettings=${() => setSheet({ type: 'settings' })}
                showToast=${showToast}/>
            <${LibraryPanel} active=${tab === 'library'} ready=${loaded} lib=${lib}
                onOpen=${s => setSheet({ type: 'song', song: s, context: { kind: 'library' } })}
                onDelete=${deleteSong}/>
            <${SetlistPanel} active=${tab === 'setlist'} ready=${loaded} pls=${pls} curPl=${curPl} setCurPl=${setCurPl}
                onNewPl=${() => setSheet({ type: 'newpl' })}
                onDelPl=${deletePl}
                onMove=${moveInPl}
                onRemove=${removeFromPl}
                onOpen=${(p, s) => setSheet({ type: 'song', song: s, context: { kind: 'setlist', plId: p.id } })}
                showToast=${showToast}/>
            <${KeyPanel} active=${tab === 'key'} showToast=${showToast}/>
            </main>

            <nav className=${NAV_TABS} aria-label="Main">
            ${TABS.map(t => html`
                <button key=${t} className=${cx(NAV_BTN, tab === t && NAV_BTN_ON)} aria-current=${tab === t ? 'page' : undefined} onClick=${() => setTab(t)}>
                ${tab === t && html`<span className=${NAV_INDICATOR}></span>`}
                ${ICONS[t]}
                ${TAB_LABELS[t]}
                </button>`)}
            </nav>

            ${sheet && html`
            <div className=${OVERLAY} onClick=${e => { if (e.target === e.currentTarget) closeSheet(); }}>
                <div className=${SHEET} ref=${sheetElRef} role="dialog" aria-modal="true" style=${drag.style} ...${drag.handlers}>
                <div className=${SHEET_HEAD} data-sheet-head="">
                    <span className=${SHEET_BAR}></span>
                    <button className=${ICONBTN} aria-label="Close" onClick=${closeSheet}>${ICON_CLOSE}</button>
                </div>
                ${renderSheet()}
                </div>
            </div>`}

            <div className=${TOAST_STACK} aria-live="polite">
            ${updateReady && html`<div className=${cx(TOAST, 'cursor-pointer')} role="button" onClick=${() => window.location.reload()}>A new version is ready — tap to refresh</div>`}
            ${toast && html`
                <div className=${TOAST}>
                <span className="flex-1">${toast.msg}</span>
                ${toast.action && html`<button className=${TOAST_ACTION} onClick=${() => { toast.action.fn(); setToast(null); }}>${toast.action.label}</button>`}
                </div>`}
            </div>
        <//>`;
}

ReactDOM.createRoot(document.getElementById('root')).render(html`<${App}/>`);

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').then(reg => {
        // Re-check for a new version whenever the app is reopened/foregrounded.
        reg.update().catch(() => {});
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') reg.update().catch(() => {});
        });

        reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', () => {
                // "installed" + an existing controller means this is an update,
                // not the first-ever install.
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                    window.dispatchEvent(new CustomEvent('shalom:update-ready'));
                }
            });
        });
    }).catch(() => {});
}
