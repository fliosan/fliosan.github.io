// Builds the portfolio for its home at https://alphasoft.com.uz/me/
//
//   node tools/build.mjs [version]
//
// docs/ stays the source (written for the site root, so `npx wrangler dev`
// style previews of docs/ keep working). This script writes:
//   dist/me/**  – the site with every root path ("/x") moved under /me/,
//                 deployed to Cloudflare by `npx wrangler deploy`
//   pages/**    – redirect stubs that send fliosan.github.io visitors to the
//                 same page on the new URL (deployed by the Pages workflow)
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'docs');
const BASE = '/me/';
const ORIGIN = 'https://alphasoft.com.uz';
const NEW_URL = ORIGIN + BASE;
const OLD_URL = 'https://fliosan.github.io/';
const SKIP = new Set(['.nojekyll', 'robots.txt']); // robots.txt only means anything at a domain root

let version = process.argv[2];
if (!version) {
  try { version = execFileSync('git', ['rev-parse', '--short=8', 'HEAD'], { cwd: ROOT }).toString().trim(); }
  catch { version = Date.now().toString(36); }
}

const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? walk(path) : [path];
});

function rebase(text) {
  return text
    .replaceAll(OLD_URL, NEW_URL)
    // href="/x", src='/x', and the escaped href=\"/x\" inside i18n.js strings; never "//cdn"
    .replace(/\b(href|src|action|poster)=(\\?["'])\/(?!\/)/g, `$1=$2${BASE}`)
    .replace(/url\((["']?)\/(?!\/)/g, `url($1${BASE}`)
    // cache busting, same as the old Pages workflow did
    .replace(/(["'])\/me\/(styles\.css|script\.js|i18n\.js)\1/g, `$1/me/$2?v=${version}$1`);
}

// dist/me/
const DIST = join(ROOT, 'dist');
rmSync(DIST, { recursive: true, force: true });
const files = walk(SRC);
for (const file of files) {
  const rel = relative(SRC, file);
  if (SKIP.has(rel)) continue;
  const out = join(DIST, 'me', rel);
  mkdirSync(dirname(out), { recursive: true });
  if (/\.(html|js|css|xml|txt|json|webmanifest)$/.test(rel)) writeFileSync(out, rebase(readFileSync(file, 'utf8')));
  else cpSync(file, out);
}

// Fail loudly if a root path slipped through.
for (const file of walk(DIST)) {
  if (!/\.(html|js|css)$/.test(file)) continue;
  const text = readFileSync(file, 'utf8');
  const leak = text.match(/\b(?:href|src|action|poster)=\\?["']\/(?!\/|me\/)[^"'\\]*|url\(["']?\/(?!\/|me\/)[^)]*|fliosan\.github\.io/);
  if (leak) throw new Error(`Unrebased path in ${relative(DIST, file)}: ${leak[0]}`);
}

// pages/ – redirect stubs for every HTML page plus a catch-all 404.
const PAGES = join(ROOT, 'pages');
rmSync(PAGES, { recursive: true, force: true });
const stub = (target, keepPath) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Moved to alphasoft.com.uz/me</title>
<link rel="canonical" href="${target}">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=${target}">
<script>location.replace(${keepPath
    ? `${JSON.stringify(NEW_URL)} + location.pathname.replace(/^\\/+/, '') + location.search + location.hash`
    : `${JSON.stringify(target)} + location.search + location.hash`});</script>
<style>body{margin:0;padding:48px 16px;font:16px/1.5 -apple-system,system-ui,sans-serif;text-align:center;background:#fff;color:#222}a{color:#0b63ce}@media(prefers-color-scheme:dark){body{background:#111;color:#eee}a{color:#6aa8ff}}</style>
</head>
<body><p>This portfolio has moved to <a href="${target}">${target.replace('https://', '')}</a>.</p></body>
</html>
`;
for (const file of files.filter((f) => f.endsWith('.html'))) {
  const rel = relative(SRC, file);
  const target = NEW_URL + rel.replace(/(^|\/)index\.html$/, '$1');
  mkdirSync(dirname(join(PAGES, rel)), { recursive: true });
  writeFileSync(join(PAGES, rel), stub(target, false));
}
writeFileSync(join(PAGES, '404.html'), stub(NEW_URL, true));
writeFileSync(join(PAGES, '.nojekyll'), '');

console.log(`Built dist/me (${walk(DIST).length} files, v=${version}) and pages/ (${walk(PAGES).length} redirect files)`);
