# shahzod.dev — Pocket Theater

Personal portfolio of **Shahzod Abdujabborov**, senior Flutter / iOS / Android engineer.

The page behaves like an iOS session: CSS-drawn iPhones run live coded demos of my shipped apps,
a Dynamic Island is the navigation, skills are Settings toggles, and contact is an iMessage thread.

- **Live:** https://alphasoft.com.uz/me/ (https://fliosan.github.io/ redirects there)
- Hand-rolled vanilla HTML/CSS/JS — zero frameworks, no build step (`docs/`)
- Press `D` on the site for the Flutter-style widget inspector 🕵️

## Deploy

`docs/` is the source, written for a site root. `node tools/build.mjs` writes:

- `dist/me/` – the site with every path moved under `/me/`. The Cloudflare workflow builds and
  deploys it on every push to `main` (Worker `shahzod-abdujabborov`, routes `alphasoft.com.uz/me*`
  in `wrangler.jsonc`). It needs the `CLOUDFLARE_API_TOKEN` secret and `CLOUDFLARE_ACCOUNT_ID`
  variable. Manual deploy: `node tools/build.mjs && npx wrangler deploy`.
- `pages/` – redirect pages from fliosan.github.io to the same page on the new URL.
  The Pages workflow builds and publishes these on every push to `main`.
