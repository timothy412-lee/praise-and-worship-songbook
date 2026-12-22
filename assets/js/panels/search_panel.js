/* =========================================================
Search panel
========================================================= */
function SearchPanel({
    active,
    apiKey,
    lib,
    onSaveSong,
    onViewSong,
    onOpenSettings,
    showToast,
    onAddManual
}) {
    const [q, setQ] = useState('');
    const [busy, setBusy] = useState(false);
    const [results, setResults] = useState(null);
    const [error, setError] = useState('');
    const abortRef = useRef(null);

    useEffect(() => () => abortRef.current && abortRef.current.abort(), []);

    const inLibrary = s => lib.some(x => sameSong(x, s));

    async function run() {
        const query = q.trim();
        if (!query || busy) return;
        if (!apiKey) {
            setError('');
            setResults(null);
            onOpenSettings();
            showToast('Add a Gemini API key to search the web');
            return;
        }

        const ctrl = new AbortController();
        abortRef.current = ctrl;
        setBusy(true);
        setError('');
        setResults(null);

        try {
            const songs = await aiSearch(query, apiKey, ctrl.signal);
            if (!ctrl.signal.aborted) setResults(songs);
        } catch (err) {
            if (!ctrl.signal.aborted) setError(err.message || 'Search failed');
        } finally {
            // A cancelled request may finish after a newer search started —
            // only the latest request is allowed to clear the busy state.
            if (abortRef.current === ctrl) {
                abortRef.current = null;
                setBusy(false);
            }
        }
    }

    function cancel() {
        if (abortRef.current) abortRef.current.abort();
        setBusy(false);
    }

    return html`
        <section className=${panelClass(active)}>
            <h2 className=${SECTION_H2}>Find a song</h2>
            <p className=${HINT_P}>Search by song title or author, in English or Chinese. Results are fetched live from the web by AI.</p>
            ${!apiKey && html`
            <div className=${cx(CARD, 'flex items-center gap-3')}>
                <div className="flex-1 text-[0.88rem] leading-[1.55] text-muted">AI search needs a free Gemini API key. Your library, setlists and key finder work without one.</div>
                <button className=${cx(btnClass('small ghost'), 'whitespace-nowrap')} onClick=${onOpenSettings}>Add key</button>
            </div>`}
            <form className=${ROW} onSubmit=${e => { e.preventDefault(); run(); }}>
            <input type="search" enterKeyHint="search" className=${FIELD} value=${q} onChange=${e => setQ(e.target.value)}
                onKeyDown=${e => {
                    // Enter that confirms a Chinese IME composition must not submit.
                    if (e.key === 'Enter' && (e.nativeEvent.isComposing || e.keyCode === 229)) e.preventDefault();
                }}
                placeholder="Song title or author"/>
            ${busy
                ? html`<button type="button" className=${cx(btnClass('quiet'), 'whitespace-nowrap')} onClick=${cancel}>Cancel</button>`
                : html`<button type="submit" className=${cx(btnClass(), 'whitespace-nowrap')} disabled=${!q.trim()}>Search</button>`}
            </form>
            <div className="mt-3.5" aria-live="polite">
            ${busy && html`<div className=${CARD}><span className=${SPIN}></span> Searching the web for "${q.trim()}"… this can take ~20–40s.</div>`}
            ${error && html`<div className=${EMPTY}><span className="inline-flex items-center justify-center w-10 h-10 mb-2 rounded-full bg-[#e5484d] text-white text-[1.7rem] font-extrabold leading-none" aria-hidden="true">!</span><br/>Search failed: ${error}<br/>Check your connection and try again, or add the song manually.</div>`}
            ${results && results.length === 0 && html`<div className=${EMPTY}><span className=${EMPTY_BIG}>◌</span>No matching song found. Try a different spelling, add the artist name, or add it manually below.</div>`}
            ${results && results.map((s, i) => {
                const saved = inLibrary(s);
                return html`
                <div className=${CARD} key=${i}>
                <h3 className=${CARD_H3}>${s.title}</h3>
                <div className=${CARD_META}>${s.author || 'Unknown author'}</div>
                <div>
                    ${s.key ? html`<span className=${BADGE}>Key ${s.key}</span>` : null}
                    <span className=${BADGE_LANG}>${langLabel(s.language)}</span>
                </div>
                <div className=${PREVIEW}>${!s.lyrics ? '(no lyrics returned)' : hasChinese(s.lyrics) ? html`<${Lyrics} text=${s.lyrics} showPinyin=${true}/>` : s.lyrics}</div>
                <div className=${ACTIONS}>
                    <button className=${btnClass('small')} disabled=${saved} onClick=${() => { onSaveSong(s); showToast('Saved to library'); }}>
                    ${saved ? 'In library ✓' : 'Save to library'}
                    </button>
                    <button className=${btnClass('small quiet')} onClick=${() => onViewSong(s)}>View full</button>
                </div>
                </div>`;
            })}
            </div>
            <div className="mt-[18px]">
            <button className=${btnClass('ghost')} onClick=${onAddManual}>+ Add a song manually</button>
            </div>
        </section>`;
}
