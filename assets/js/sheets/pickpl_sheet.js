/* =========================================================
Pick-a-setlist sheet
========================================================= */
function PickPlSheet({
    song,
    pls,
    onPick,
    onNewPl
}) {
    return html`
        <div>
            <h2 className=${SECTION_H2}>Add "${song.title}" to…</h2>
            <div className="mt-3">
            ${pls.map(p => {
                const has = p.songs.some(x => sameSong(x, song));
                return html`
                <div className=${cx(SONGROW, has && 'opacity-60')} key=${p.id} role="button" tabIndex="0"
                    onClick=${() => onPick(p.id, has)} onKeyDown=${e => { if (e.key === 'Enter') onPick(p.id, has); }}>
                <div className=${GROW}><div className=${SONGROW_T}>${p.name}</div><div className=${SONGROW_A}>${p.songs.length} song${p.songs.length === 1 ? '' : 's'}</div></div>
                ${has ? html`<span className=${BADGE}>added ✓</span>` : null}
                </div>`;
            })}
            </div>
            <button className=${cx(btnClass('ghost small'), 'mt-1')} onClick=${onNewPl}>+ New setlist with this song</button>
        </div>`;
}
