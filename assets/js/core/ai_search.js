/* =========================================================
AI song search (Gemini free key)
========================================================= */
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

async function aiSearch(q, apiKey, signal) {
    if (!apiKey) throw new Error('No API key set');

    const prompt =
        `You are helping a church worship team find a song. The user's query (song title or author, may be English or Chinese): "${q}".

Search the web for this worship song. Then respond with ONLY a JSON object, no markdown fences, no commentary, in this exact shape:
{"found": true, "songs":[{"title":"", "author":"", "language":"en|zh|bilingual", "key":"", "lyrics":""}]}

Rules:
- Return at most 5 best-matching songs.
- "author": composer/writer or the ministry (e.g. Stream of Praise, Hillsong). Required.
- "key": the commonly used original key if known, else "".
- "lyrics": the song's lyrics with verse/chorus line breaks (\\n).
- If nothing relevant is found: {"found": false, "songs": []}.
Respond with the JSON object only.`;

    const resp = await fetch(GEMINI_URL, {
        method: 'POST',
        signal,
        headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            tools: [{ google_search: {} }]
        })
    });

    // Error responses aren't always JSON (proxies, captive portals…), so read
    // as text first and turn anything unexpected into a readable message.
    const raw = await resp.text();
    let data = null;
    try {
        data = JSON.parse(raw);
    } catch (e) {}

    if (!resp.ok || !data || data.error) {
        const msg = data && data.error && data.error.message;
        if (resp.status === 400 && /api key/i.test(msg || '')) throw new Error('Your API key was rejected — check it in Settings');
        if (resp.status === 429) {
            // Gemini 429s cover both per-minute limits and the free tier's daily
            // quota (search grounding is capped separately), so say which one.
            const details = JSON.stringify((data && data.error && data.error.details) || '');
            const retry = (details.match(/"retryDelay":"(\d+)s?/) || [])[1];
            if (/PerDay/i.test(details) || /per day|daily/i.test(msg || '')) {
                throw new Error('Daily free quota used up — it resets at midnight Pacific Time, or use a key with billing enabled');
            }
            throw new Error(`Rate limit reached — wait ${retry ? retry + ' seconds' : 'a minute'} and try again`);
        }
        throw new Error(msg || `Gemini API error (HTTP ${resp.status})`);
    }

    const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    const text = parts.map(p => p.text || '').join('\n');
    const parsed = extractJSON(text);

    if (!parsed || !parsed.found || !Array.isArray(parsed.songs)) return [];

    return parsed.songs
        .filter(s => s && typeof s === 'object' && (s.title || s.lyrics))
        .map(s => ({
            title: String(s.title || 'Untitled'),
            author: String(s.author || ''),
            language: ['en', 'zh', 'bilingual'].includes(s.language) ? s.language : (hasChinese(s.lyrics) ? 'zh' : 'en'),
            key: String(s.key || ''),
            lyrics: String(s.lyrics || '')
        }));
}
