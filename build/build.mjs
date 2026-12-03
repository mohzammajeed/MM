// Optional: regenerates the .html pages from assets/defaults.js  (node build/build.mjs)
import { writeFileSync } from 'node:fs';
import { defaults as d } from '../assets/defaults.js';
import { render, contactForm, esc } from '../assets/render.js';
const root = new URL('../', import.meta.url);
function make(file, page, slug = '') {
  const r = render(d, page === 'view' || page === '404' ? 'pages' : page, slug);
  if (page === '404') r.title = 'Page not found — ' + d.settings.name;
  const base = page === '404' ? '<base href="/">\n' : '';
  const ld = page === 'home' ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Person', name: d.settings.name, jobTitle: d.settings.role }).replace(/</g, '\\u003c')}</script>\n` : '';
  writeFileSync(new URL(file, root), `<!doctype html>
<html lang="en-GB"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${base}<title>${esc(r.title)}</title>
<meta name="description" content="${esc(r.desc)}">
${page === '404' ? '<meta name="robots" content="noindex">\n' : ''}<meta property="og:type" content="website"><meta property="og:title" content="${esc(r.title)}"><meta property="og:description" content="${esc(r.desc)}">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="assets/style.css">
<script src="assets/ui.js"></script>
${ld}</head><body data-page="${page}" data-slug="${slug}">
<a class="skip" href="#main">Skip to content</a>
<header class="wrap top" id="top">${r.header}</header>
<main id="main" class="wrap"><div id="content">${page === 'view' ? '<p>Loading…</p>' : r.main}</div>${page === 'contact' ? contactForm : ''}</main>
<div id="bottom">${r.footer}</div>
${page === '404' ? '' : '<script type="module" src="assets/site.js"></script>\n'}</body></html>
`);
}
make('index.html', 'home');
for (const p of ['services', 'portfolio', 'contact']) make(p + '.html', p);
for (const p of d.pages) make(p.slug + '.html', 'pages', p.slug);
for (const s of d.services) make(`service-${s.slug}.html`, 'services', s.slug);
for (const s of d.projects) make(`project-${s.slug}.html`, 'projects', s.slug);
make('view.html', 'view'); make('404.html', '404');
