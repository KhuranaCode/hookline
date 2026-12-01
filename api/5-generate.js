// Vercel serverless function: keeps the Gemini key on the server.
const { buildPrompt } = require('../prompt.js');

const clean = (s, n) => String(s || '').slice(0, n);

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: 'Server has no GEMINI_API_KEY set.' });
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const input = {
    kind: b.kind === 'film' ? 'film' : 'song',
    topic: clean(b.topic, 400),
    vibe: clean(b.vibe, 30),
    artist: clean(b.artist, 60),
    lang: ['English', 'Hinglish', 'Hindi', 'Punjabi'].includes(b.lang) ? b.lang : 'English'
  };
  if (!input.topic) return res.status(400).json({ error: 'Topic is required.' });
  try {
    // Free tier gets 503s at busy times: retry, then fall back to a lighter model.
    const models = ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-flash-latest'];
    let status = 0;
    for (const m of models) {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ parts: [{ text: buildPrompt(input) }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.9 }
        })
      });
      status = r.status;
      if (r.ok) {
        const j = await r.json();
        const text = j.candidates?.[0]?.content?.parts?.[0]?.text || '';
        res.setHeader('Cache-Control', 'no-store');
        return res.status(200).json({ text });
      }
      await new Promise((ok) => setTimeout(ok, 700));
    }
    return res.status(502).json({ error: 'Gemini is busy right now (' + status + '). Try again in a moment.' });
  } catch (e) {
    return res.status(502).json({ error: 'Could not reach Gemini.' });
  }
};
