/* =========================================================
Settings sheet (API key + backup / restore)
========================================================= */
function SettingsSheet({
    apiKey,
    lib,
    pls,
    onSave,
    onImport,
    onClose,
    showToast
}) {
    const [k, setK] = useState(apiKey);
    const [reveal, setReveal] = useState(false);
    const fileRef = useRef(null);

    async function onFile(e) {
        const file = e.target.files && e.target.files[0];
        e.target.value = ''; // allow re-picking the same file later
        if (!file) return;
        try {
            onImport(parseBackup(await file.text()));
        } catch (err) {
            showToast(err.message || 'Could not read that file');
        }
    }

    return html`
        <div>
            <h2 className=${SECTION_H2}>Settings</h2>
            <form onSubmit=${e => { e.preventDefault(); onSave(k.trim()); }}>
            <label className=${LABEL_F} htmlFor="set-key">Gemini API key</label>
            <div className=${ROW}>
                <input id="set-key" type=${reveal ? 'text' : 'password'} className=${FIELD} value=${k} onChange=${e => setK(e.target.value)}
                placeholder="Paste your key" autoComplete="off" autoCapitalize="off" spellCheck="false"/>
                <button type="button" className=${cx(btnClass('quiet small'), 'whitespace-nowrap')} onClick=${() => setReveal(r => !r)}>${reveal ? 'Hide' : 'Show'}</button>
            </div>
            <p className=${cx(HINT_P, 'mt-2')}>Go to <a className="text-primary underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">aistudio.google.com</a>, sign in with a Google account, and tap "Get API key" — it's free, no credit card needed, and includes web search.${' '}
            The key is stored only on this device — don't save it on a shared or public device.</p>
            <div className=${cx(ACTIONS, 'mt-2.5')}>
                <button type="submit" className=${btnClass()}>Save</button>
                <button type="button" className=${btnClass('quiet')} onClick=${onClose}>Cancel</button>
            </div>
            </form>

            <div className="h-px bg-line my-6"></div>

            <h2 className=${SECTION_H2}>Backup</h2>
            <p className=${HINT_P}>Your library and setlists live only on this device. Export a backup file to keep them safe or move them to another phone. Importing merges — nothing you already have is overwritten.</p>
            <div className=${ACTIONS}>
            <button className=${btnClass('small ghost')} onClick=${async () => {
                try {
                    const msg = await exportBackup(lib, pls);
                    if (msg) showToast(msg);
                } catch (e) {
                    showToast('Export failed');
                }
            }}>
                Export (${lib.length} song${lib.length === 1 ? '' : 's'}, ${pls.length} setlist${pls.length === 1 ? '' : 's'})
            </button>
            <button className=${btnClass('small quiet')} onClick=${() => fileRef.current && fileRef.current.click()}>Import…</button>
            <input ref=${fileRef} type="file" accept="application/json,.json" className="hidden" onChange=${onFile}/>
            </div>
        </div>`;
}
