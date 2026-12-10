/* =========================================================
Setlist panel
========================================================= */
function SetlistPanel({
    active,
    ready,
    pls,
    curPl,
    setCurPl,
    onNewPl,
    onDelPl,
    onMove,
    onRemove,
    onOpen,
    showToast
}) {
    const [armDel, setArmDel] = useState(false);

    useEffect(() => {
        if (armDel) {
            const t = setTimeout(() => setArmDel(false), 2500);
            return () => clearTimeout(t);
        }
    }, [armDel]);

    // Disarm when switching setlists so "Sure?" never applies to the wrong one.
    useEffect(() => setArmDel(false), [curPl]);

    const p = pls.find(x => x.id === curPl);
    const canDelete = pls.length > 1;

    return html`
        <section className=${panelClass(active)}>
            <h2 className=${SECTION_H2}>Setlists</h2>
            <p className=${HINT_P}>Plan this week's worship. Reorder with the arrows, swipe left to remove.</p>
            <div className=${ROW}>
            <select className=${SELECT} value=${curPl} onChange=${e => setCurPl(e.target.value)} aria-label="Current setlist">
                ${pls.map(x => html`<option key=${x.id} value=${x.id}>${x.name} (${x.songs.length})</option>`)}
            </select>
            <button className=${cx(btnClass('quiet small'), 'whitespace-nowrap')} onClick=${onNewPl}>+ New</button>
            <button className=${cx(btnClass(armDel ? 'danger small' : 'quiet small'), 'whitespace-nowrap flex items-center')}
                disabled=${!canDelete}
                title=${canDelete ? 'Delete this setlist' : "You can't delete your only setlist"}
                aria-label="Delete setlist"
                onClick=${() => {
                    if (!armDel) { setArmDel(true); return; }
                    setArmDel(false); onDelPl(curPl);
                }}>${armDel ? 'Sure?' : ICON_TRASH}</button>
            </div>
            <div className="mt-3.5">
            ${!ready || !p ? null : p.songs.length === 0
                ? html`<div className=${EMPTY}><span className=${EMPTY_BIG}>♫</span>No songs yet.<br/>Open a song in the Library and tap "Add to setlist".</div>`
                : html`
                ${p.songs.map((s, i) => html`
                    <${SwipeRow} key=${s.id} onRemove=${() => onRemove(p.id, s.id)}>
                        <div className=${cx(SONGROW, 'mb-0')}>
                        <div className=${ORDBTNS}>
                            <button className=${cx(ORDBTN, 'disabled:opacity-30 disabled:cursor-default')} aria-label="Move up" disabled=${i === 0}
                                onClick=${e => { e.stopPropagation(); onMove(p.id, i, -1); }}>▲</button>
                            <button className=${cx(ORDBTN, 'disabled:opacity-30 disabled:cursor-default')} aria-label="Move down" disabled=${i === p.songs.length - 1}
                                onClick=${e => { e.stopPropagation(); onMove(p.id, i, 1); }}>▼</button>
                        </div>
                        <div className=${GROW} role="button" tabIndex="0" onClick=${() => onOpen(p, s)}
                            onKeyDown=${e => { if (e.key === 'Enter') onOpen(p, s); }}>
                            <div className=${SONGROW_T}>${i + 1}. ${s.title}</div>
                            <div className=${SONGROW_A}>${s.author}</div>
                        </div>
                        ${s.key ? html`<span className=${BADGE}>${s.key}</span>` : null}
                        </div>
                    <//>`)}
                <div className=${ACTIONS}>
                    <button className=${cx(btnClass('quiet small'), 'flex items-center gap-1.5')}
                        onClick=${() => shareText(p.name, setlistShareText(p), showToast)}>${ICON_SHARE} Share setlist</button>
                </div>`}
            </div>
        </section>`;
}
