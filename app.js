(() => {
  const $ = (id) => document.getElementById(id);
  const VIBES = ['Emotional', 'Hype', 'Chill', 'Mysterious', 'Romantic', 'Dark', 'Funny'];
  const LS = { engine: 'hookline.engine', key: 'hookline.geminiKey', hist: 'hookline.history' };
  let vibe = VIBES[0];
  let last = null;

  // ---------- small helpers ----------
  const toast = (msg) => {
    const t = $('toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove('on'), 1600);
  };
  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); toast('Copied'); }
    catch { toast('Copy failed'); }
  };
  const store = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
  const load = (k, d = '') => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
  const engineName = (e) => ({ server: 'Hookline AI (Gemini)', gemini: 'Gemini', offline: 'Offline templates' })[e];

  // ---------- vibe chips ----------
  VIBES.forEach((v) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = v;
    b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', v === vibe);
    b.onclick = () => { vibe = v; [...$('vibes').children].forEach((c) => c.setAttribute('aria-checked', c === b)); };
    $('vibes').append(b);
  });

  // ---------- engines ----------
  const parseJSON = (txt) => {
    const m = String(txt).match(/\{[\s\S]*\}/);
    if (!m) throw new Error('The AI did not return usable JSON. Try again.');
    return JSON.parse(m[0]);
  };

  async function viaServer(input) {
    const r = await fetch('/api/generate', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input)
    });
    let j = {};
    try { j = await r.json(); } catch {}
    if (!r.ok) throw new Error(j.error || 'The AI service is unavailable (' + r.status + '). Try again, or switch engine.');
    return parseJSON(j.text);
  }

  async function viaGemini(prompt) {
    const key = load(LS.key);
    if (!key) throw new Error('Add your Gemini key in Engine settings first.');
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.9 } })
    });
    if (!r.ok) throw new Error('Gemini error ' + r.status + '. Check your key.');
    const j = await r.json();
    return parseJSON(j.candidates?.[0]?.content?.parts?.[0]?.text || '');
  }

  function viaOffline({ kind, topic, vibe, artist }) {
    const t = topic.trim().replace(/[.!?]+$/, '');
    const cap = t.charAt(0).toUpperCase() + t.slice(1);
    const who = artist ? ` | ${artist}` : '';
    const noun = kind === 'song' ? 'Song' : 'Short Film';
    const slug = (s) => '#' + s.replace(/[^a-z0-9]/gi, '');
    const words = t.split(/\s+/).filter((w) => w.length > 3).slice(0, 3);
    return {
      titles: [
        `${cap} (Official ${noun})${who}`,
        `Why ${t} hits different`,
        `${vibe} ${noun}: ${cap}`,
        `What if ${t}?`,
        `${cap} | New ${noun} 2026`
      ].map((s) => s.slice(0, 70)),
      description: `${cap}. A ${vibe.toLowerCase()} ${kind} you will want to watch twice.\nPress play, then tell us in the comments what it made you feel.\n\nAbout this ${kind}\nMade independently with a lot of late nights. If it moves you, subscribe so you never miss the next release.\n\nCredits\n${kind === 'song' ? 'Music' : 'Directed'} by: ${artist || '[name]'}\nEdit: [name]\n\nOffline template mode. Switch to an AI engine for fresh copy.`,
      hashtags: ['#' + noun.replace(' ', ''), '#NewRelease', '#' + vibe, '#IndieCreator', '#YouTube', ...words.map(slug), '#2026'].slice(0, 8)
    };
  }

  async function generate(input) {
    const engine = load(LS.engine, 'server');
    let out;
    if (engine === 'gemini') out = await viaGemini(buildPrompt(input));
    else if (engine === 'offline') out = viaOffline(input);
    else out = await viaServer(input);
    return normalize(out);
  }

  function normalize(o) {
    const titles = (o.titles || []).map(String).filter(Boolean).slice(0, 6);
    const tags = (o.hashtags || []).map((h) => '#' + String(h).replace(/^#+/, '').replace(/\s+/g, '')).filter((h) => h.length > 1).slice(0, 10);
    if (!titles.length || !o.description) throw new Error('Incomplete answer from the AI. Try again.');
    return { titles, description: String(o.description).trim(), tags };
  }

  // ---------- render ----------
  function render(res) {
    last = res;
    const ol = $('titles'); ol.innerHTML = '';
    res.titles.forEach((t) => {
      const li = document.createElement('li');
      li.title = 'Click to copy';
      const s = document.createElement('span'); s.className = 't'; s.textContent = t;
      const n = document.createElement('span'); n.className = 'n' + (t.length > 70 ? ' warn' : ''); n.textContent = t.length + ' chars';
      li.append(s, n); li.onclick = () => copy(t); ol.append(li);
    });
    $('desc').textContent = res.description;
    const tg = $('tags'); tg.innerHTML = '';
    res.tags.forEach((h) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tag'; b.textContent = h; b.onclick = () => copy(h); tg.append(b); });
    $('results').hidden = false;
    $('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const everything = () => `${last.titles.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\n${last.description}\n\n${last.tags.join(' ')}`;

  // ---------- history ----------
  const getHist = () => { try { return JSON.parse(load(LS.hist, '[]')); } catch { return []; } };
  function pushHist(input, res) {
    const h = [{ input, res }, ...getHist().filter((x) => x.input.topic !== input.topic)].slice(0, 6);
    store(LS.hist, JSON.stringify(h)); drawHist();
  }
  function drawHist() {
    const h = getHist(); $('historyWrap').hidden = !h.length; $('history').innerHTML = '';
    h.forEach((x) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = x.input.topic;
      b.onclick = () => { $('topic').value = x.input.topic; render(x.res); };
      $('history').append(b);
    });
  }

  // ---------- events ----------
  async function run() {
    const input = {
      kind: document.querySelector('input[name=kind]:checked').value,
      topic: $('topic').value.trim(), vibe, artist: $('artist').value.trim(), lang: $('lang').value
    };
    if (!input.topic) return;
    const btn = $('go'); btn.disabled = true; btn.querySelector('.eq').hidden = false; btn.querySelector('.label').textContent = 'Writing...';
    $('err').hidden = true;
    try { const res = await generate(input); render(res); pushHist(input, res); }
    catch (e) { $('err').textContent = e.message || 'Something went wrong.'; $('err').hidden = false; }
    finally { btn.disabled = false; btn.querySelector('.eq').hidden = true; btn.querySelector('.label').textContent = 'Generate ideas'; }
  }
  $('form').addEventListener('submit', (e) => { e.preventDefault(); run(); });
  $('again').onclick = run;
  $('copyEverything').onclick = () => last && copy(everything());
  document.querySelectorAll('[data-copy]').forEach((b) => b.onclick = () => {
    if (!last) return;
    const k = b.dataset.copy;
    copy(k === 'titles' ? last.titles.join('\n') : k === 'desc' ? last.description : last.tags.join(' '));
  });

  // settings
  const syncKey = () => { $('keyField').hidden = $('engine').value !== 'gemini'; };
  $('settingsBtn').onclick = () => { $('engine').value = load(LS.engine, 'server'); $('geminiKey').value = load(LS.key); syncKey(); $('settings').showModal(); };
  $('engine').onchange = syncKey;
  $('settingsForm').addEventListener('submit', () => {
    store(LS.engine, $('engine').value); store(LS.key, $('geminiKey').value.trim() || null); tag();
  });
  const tag = () => { $('engineTag').textContent = 'Engine: ' + engineName(load(LS.engine, 'server')); };
  tag(); drawHist();
})();

// date + local time in the ticker
(() => {
  const d = document.getElementById('today'), c = document.getElementById('clock');
  const tick = () => {
    const n = new Date();
    d.textContent = n.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
    c.textContent = 'LOCAL ' + n.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  };
  tick(); setInterval(tick, 20000);
})();
