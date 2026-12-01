# Hookline

An idea machine for YouTube releases. Type a song or short film topic, pick a vibe, and get:

- 5 title options (with character counts, click to copy)
- a ready to paste description
- 8 hashtags

Built for The Moon Devs build task (option: Idea machine).

Live: https://hookline-alpha-ten.vercel.app

## How it works

- Plain HTML, CSS and JavaScript. No build step.
- `api/generate.js` is a Vercel serverless function. It builds the prompt and calls the Gemini API, so the API key stays on the server.
- `prompt.js` holds the prompt and is shared by the browser and the function.
- Engine settings in the UI let you use your own Gemini key (stored only in your browser) or an offline template mode that needs no AI.

## Run it

Offline templates only (no key needed):

```bash
python3 -m http.server 8000
# open http://localhost:8000, then Engine settings -> Offline templates
```

Full version with the server function:

```bash
npm i -g vercel
export GEMINI_API_KEY=your_key   # free key: https://aistudio.google.com/apikey
vercel dev
```

Or deploy: import the repo on Vercel and add `GEMINI_API_KEY` as an environment variable.

## Tools used

Claude (AI coding assistant) for scaffolding and iteration, Google Gemini API for generation, Vercel for hosting, GitHub for source.
