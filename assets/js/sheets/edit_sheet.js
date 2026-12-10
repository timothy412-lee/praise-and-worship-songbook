/* =========================================================
Add / edit song sheet
========================================================= */
const KEY_SUGGESTIONS = ['C', 'C#', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B',
    'Cm', 'C#m', 'Dm', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm'];

function EditSheet({
    song,
    onSave,
    onClose,
    showToast
}) {
    const [f, setF] = useState({
        title: (song && song.title) || '',
        author: (song && song.author) || '',
        key: (song && song.key) || '',
        language: (song && song.language) || 'en',
        lyrics: (song && song.lyrics) || ''
    });
    const [langTouched, setLangTouched] = useState(!!song);

    const set = (k, v) => setF(o => {
        const next = { ...o, [k]: v };
        // For a brand-new song, guess the language from pasted lyrics until
        // the user picks one explicitly.
        if (k === 'lyrics' && !langTouched) next.language = hasChinese(v) ? (/[a-z]{3,}/i.test(v) ? 'bilingual' : 'zh') : 'en';
        return next;
    });

    function save() {
        if (!f.title.trim() || !f.lyrics.trim()) {
            showToast('Title and lyrics are required');
            return;
        }
        onSave({ ...f, title: f.title.trim(), author: f.author.trim(), key: f.key.trim() });
    }

    return html`
        <form onSubmit=${e => { e.preventDefault(); save(); }}>
            <h2 className=${SECTION_H2}>${song ? 'Edit song' : 'Add song'}</h2>
            <label className=${LABEL_F} htmlFor="ed-title">Title *</label>
            <input id="ed-title" type="text" className=${FIELD} value=${f.title} autoFocus=${!song} onChange=${e => set('title', e.target.value)}/>
            <label className=${LABEL_F} htmlFor="ed-author">Author</label>
            <input id="ed-author" type="text" className=${FIELD} value=${f.author} placeholder="Writer or ministry" onChange=${e => set('author', e.target.value)}/>
            <div className=${ROW}>
            <div className="flex-1">
                <label className=${LABEL_F} htmlFor="ed-key">Key</label>
                <input id="ed-key" type="text" className=${FIELD} value=${f.key} placeholder="e.g. G" list="ed-key-list" autoCapitalize="characters" onChange=${e => set('key', e.target.value)}/>
                <datalist id="ed-key-list">${KEY_SUGGESTIONS.map(k => html`<option key=${k} value=${k}/>`)}</datalist>
            </div>
            <div className="flex-1">
                <label className=${LABEL_F} htmlFor="ed-lang">Language</label>
                <select id="ed-lang" className=${SELECT} value=${f.language} onChange=${e => { setLangTouched(true); set('language', e.target.value); }}>
                <option value="en">English</option>
                <option value="zh">Chinese</option>
                <option value="bilingual">Bilingual</option>
                </select>
            </div>
            </div>
            <label className=${LABEL_F} htmlFor="ed-lyrics">Lyrics *</label>
            <textarea id="ed-lyrics" className=${TEXTAREA} value=${f.lyrics} placeholder="Paste or type the lyrics — leave a blank line between verses" onChange=${e => set('lyrics', e.target.value)}></textarea>
            <div className=${cx(ACTIONS, 'mt-3.5')}>
            <button type="submit" className=${btnClass()}>Save</button>
            <button type="button" className=${btnClass('quiet')} onClick=${onClose}>Cancel</button>
            </div>
        </form>`;
}
