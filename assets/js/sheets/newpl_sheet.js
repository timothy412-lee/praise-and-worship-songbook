/* =========================================================
New setlist sheet
========================================================= */
// Default name is the coming Sunday (today, if it's Sunday) — that's what
// most setlists are for.
function nextSundayLabel() {
    const d = new Date();
    d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
    return 'Sunday ' + d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

function NewPlSheet({
    onCreate,
    onClose,
    showToast
}) {
    const [name, setName] = useState(nextSundayLabel);

    return html`
        <form onSubmit=${e => { e.preventDefault(); if (!name.trim()) { showToast('Name is required'); return; } onCreate(name.trim()); }}>
            <h2 className=${SECTION_H2}>New setlist</h2>
            <label className=${LABEL_F} htmlFor="pl-name">Name</label>
            <input id="pl-name" type="text" className=${FIELD} value=${name} autoFocus onFocus=${e => e.target.select()} onChange=${e => setName(e.target.value)}/>
            <div className=${cx(ACTIONS, 'mt-3.5')}>
            <button type="submit" className=${btnClass()}>Create</button>
            <button type="button" className=${btnClass('quiet')} onClick=${onClose}>Cancel</button>
            </div>
        </form>`;
}
