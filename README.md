# The Mysterious Case – preview

Episode 1, "Zwei fehlende Minuten": a playable detective story of about ten minutes, with two short animated films and a 3D aircraft cabin in between. German and English.

This repository holds the built website only.

| What | Where |
| --- | --- |
| Website | `dist/site` |
| Cloudflare Workers settings | `wrangler.jsonc` |

## Cloudflare

Workers → Create → Import a repository. Project name `mysteriouscase` (the same as `name` in `wrangler.jsonc`), build command empty, deploy command `npx wrangler deploy`. After that every push to `main` goes online by itself.

## On your own computer

The page needs a web server; opening `index.html` with a double click does not work.

```bash
cd dist/site && python3 -m http.server 8000
```

Then open http://localhost:8000.
