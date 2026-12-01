// Shared by the browser (bring-your-own-key mode) and the Vercel function (api/generate.js).
function buildPrompt({ kind, topic, vibe, artist, lang }) {
  const what = kind === 'song' ? 'song' : 'short film';
  return `You are a YouTube growth writer for independent music and film creators.
Release type: ${what}
Topic: ${topic}
Vibe: ${vibe}
${artist ? 'Artist/studio: ' + artist : ''}
Language: ${lang}

Return ONLY JSON in this shape:
{"titles":[5 strings],"description":"string","hashtags":[8 strings]}

Rules:
- Titles: 5 distinct angles (curiosity, emotion, keyword-first, question, bold claim). Max 70 characters each. No clickbait lies. No emojis except at most one.
- Description: 90-140 words. First 2 lines must hook before "show more". Then what it is about, a line to subscribe, and credits placeholders like "Music: ${artist || '[artist]'}". Plain text, line breaks allowed.
- Hashtags: 8 items, each starting with #, no spaces, mix broad and specific.
- Write in ${lang}${lang === 'Hinglish' ? ' (Hindi in Latin script mixed with English)' : ''}.`;
}
if (typeof module !== 'undefined') module.exports = { buildPrompt };
