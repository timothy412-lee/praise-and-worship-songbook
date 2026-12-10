/* =========================================================
Library panel
========================================================= */
const LIB_SORTS = {
    recent: { label: 'Newest', fn: (a, b) => (b.addedAt || 0) - (a.addedAt || 0) },
    title: { label: 'Title', fn: (a, b) => a.title.localeCompare(b.title) },
    author: { label: 'Author', fn: (a, b) => (a.author || '').localeCompare(b.author || '') || a.title.localeCompare(b.title) },
};

function LibraryPanel({
    active,
    ready,
    lib,
    onOpen,
    onDelete
}) {
    const [filter, setFilter] = useState('');
    const [sort, setSortState] = useState(() => {
        const v = prefs.get('selah-libsort', 'recent');
        return LIB_SORTS[v] ? v : 'recent';
    });
    const setSort = v => { setSortState(v); prefs.set('selah-libsort', v); };

    const f = filter.trim().toLowerCase();
    const list = lib
        .filter(s => !f || s.title.toLowerCase().includes(f) || (s.author || '').toLowerCase().includes(f) || (s.lyrics || '').toLowerCase().includes(f))
        .sort(LIB_SORTS[sort].fn);

    return html`
        <section className=${panelClass(active)}>
            <h2 className=${SECTION_H2}>Library${lib.length ? html` <span className="text-muted font-normal text-[0.9rem]">· ${lib.length} song${lib.length === 1 ? '' : 's'}</span>` : null}</h2>
            <p className=${HINT_P}>Songs you saved are stored on this device and searchable offline. Swipe left to delete a song.</p>
            <div className=${ROW}>
            <div className="flex-1 min-w-0">
                <input type="search" className=${FIELD} value=${filter} onChange=${e => setFilter(e.target.value)} placeholder="Filter by title, author, lyrics…"/>
            </div>
            <div className="w-[118px] shrink-0">
                <select className=${SELECT} value=${sort} onChange=${e => setSort(e.target.value)} aria-label="Sort songs">
                ${Object.entries(LIB_SORTS).map(([k, v]) => html`<option key=${k} value=${k}>${v.label}</option>`)}
                </select>
            </div>
            </div>
            <div className="mt-3.5">
            ${!ready ? null : list.length === 0
                ? html`<div className=${EMPTY}><span className=${EMPTY_BIG}>♪</span>${lib.length === 0 ? 'Your library is empty — search for a song, or add one manually.' : 'No songs match this filter.'}</div>`
                : list.map(s => html`
                <${SwipeRow} key=${s.id} onRemove=${() => onDelete(s.id)}>
                    <div className=${cx(SONGROW, 'mb-0')} role="button" tabIndex="0" onClick=${() => onOpen(s)}
                    onKeyDown=${e => { if (e.key === 'Enter') onOpen(s); }}>
                    <div className=${GROW}><div className=${SONGROW_T}>${s.title}</div><div className=${SONGROW_A}>${s.author}</div></div>
                    ${s.key ? html`<span className=${BADGE}>${s.key}</span>` : null}
                    <span className=${BADGE_LANG}>${langLabel(s.language)}</span>
                    </div>
                <//>`)}
            </div>
        </section>`;
}
