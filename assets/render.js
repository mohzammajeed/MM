// Shared by the browser and by build/build.mjs, so the static HTML matches the live page.
import { defaults } from './defaults.js';
export const fixedPages = ['about', 'faq', 'privacy', 'terms'];
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const yes = v => String(v) !== '0' && v !== false;
export const live = list => (list || []).filter(i => yes(i.published));
export const link = (type, slug) => {
  if (type === 'pages') return fixedPages.includes(slug) ? slug + '.html' : 'view.html?type=pages&slug=' + encodeURIComponent(slug);
  return defaults[type].some(i => i.slug === slug) ? `${type === 'services' ? 'service' : 'project'}-${slug}.html` : `view.html?type=${type}&slug=${encodeURIComponent(slug)}`;
};
const safeImg = v => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v || '') || /^https:\/\//.test(v || '') ? v : '';
const web = v => /^https?:\/\//.test(v || '');

export function rich(text, s) {
  const route = h => {
    let m;
    if ((m = h.match(/^\/(services|portfolio)\/([\w-]+)$/))) return link(m[1] === 'services' ? 'services' : 'projects', m[2]);
    if ((m = h.match(/^\/([\w-]*)$/))) return !m[1] ? 'index.html' : ['services', 'portfolio', 'contact'].includes(m[1]) ? m[1] + '.html' : link('pages', m[1]);
    return h;
  };
  return String(text || '').replace(/\r/g, '').trim().split(/\n\s*\n/).map(block => {
    let out = '', para = [], list = [];
    const flush = () => {
      if (para.length) out += `<p>${para.join('<br>')}</p>`;
      if (list.length) out += `<ul><li>${list.join('</li><li>')}</li></ul>`;
      para = []; list = [];
    };
    for (const line of block.split('\n')) {
      const x = esc(line).replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:|\/)[^)\s]+)\)/g, (_, t, h) => `<a href="${route(h)}">${t}</a>`);
      if (line.startsWith('## ')) { flush(); out += `<h2>${x.slice(3)}</h2>`; }
      else if (line.startsWith('- ')) { if (para.length) flush(); list.push(x.slice(2)); }
      else { if (list.length) flush(); para.push(x); }
    }
    flush(); return out;
  }).join('').replaceAll('{name}', esc(s.name)).replaceAll('{email}', esc(s.email || 'the contact form')).replaceAll('{location}', esc(s.location));
}

const icons = {
  web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  mobile: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  design: '<path d="M12 3l9 9-9 9-9-9z"/><circle cx="12" cy="12" r="2"/>',
  code: '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/>',
  shop: '<path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 016 0v2"/>',
  seo: '<circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/>'
};
const icon = n => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[n] || icons.code}</svg>`;
const serviceList = l => `<div class="card list">${l.map(r => `<a class="svc" href="${link('services', r.slug)}">${icon(r.icon)}<div><h3>${esc(r.title)}</h3><p>${esc(r.summary)}</p></div></a>`).join('')}</div>`;
const grid = (l, images) => `<div class="grid">${l.map(r => {
  const img = safeImg(images[r.image]);
  return `<a class="card proj" href="${link('projects', r.slug)}">${img ? `<img src="${img}" alt="${esc(r.title)} preview">` : `<span class="ph">${icon(r.category === 'Mobile App' ? 'mobile' : 'web')}</span>`}<h3>${esc(r.title)}</h3><p>${esc([r.category, r.tech].filter(Boolean).join(' • '))}</p></a>`;
}).join('')}</div>`;

export const contactForm = `<form class="card form" id="contact">
<label>Name<input name="name" required maxlength="100" autocomplete="name"></label>
<label>Email<input type="email" name="email" required maxlength="200" autocomplete="email"></label>
<label>Message<textarea name="message" rows="6" required minlength="10" maxlength="5000"></textarea></label>
<label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
<p class="small">Your details are used only to reply. See the <a href="privacy.html">Privacy Policy</a>.</p>
<button class="btn">Send message</button><p id="status" role="status"></p></form>`;

/** Returns {title, desc, header, main, footer, missing} for one page. */
export function render(data, page, slug, images = {}) {
  const s = data.settings, services = live(data.services), projects = live(data.projects), pages = live(data.pages), name = s.name;
  let title = s.seo_title, desc = s.seo_desc, main = '', missing = false;
  if (page === 'home') {
    const stats = [1, 2, 3].filter(i => s[`stat${i}_num`]).map(i => `<div><strong><b>${esc(s[`stat${i}_num`])}</b> ${esc(s[`stat${i}_top`])}</strong><span>${esc(s[`stat${i}_bottom`])}</span></div>`).join('');
    const words = String(name).trim().split(/\s+/), last = words.length > 1 ? words.pop() : '';
    main = `<section class="hero">`
      + (s.cta_text ? `<p class="badge"><i></i>${esc(s.cta_text)}</p>` : '')
      + `<h1>${esc(words.join(' '))}${last ? ` <em>${esc(last)}</em>` : ''}</h1><p class="role">${esc(s.role)}</p><p class="intro">${esc(s.intro)}</p>`
      + `<div class="btns"><a class="btn gold" href="portfolio.html">View Work</a><a class="btn ghost" href="contact.html">Contact</a></div>`
      + `<div class="art" aria-hidden="true"><div class="win"><b></b><b></b><b></b><span></span><span></span><span></span><span></span></div><div class="phone"><span></span><span></span><span></span></div><div class="chip">&lt;/&gt;</div></div></section>`
      + (stats ? `<div class="card stats">${stats}</div>` : '')
      + (services.length ? `<section><h2 class="u">Services</h2>${serviceList(services)}</section>` : '')
      + (projects.length ? `<section><div class="row"><h2 class="u">Portfolio</h2><a href="portfolio.html">See All →</a></div>${grid(projects.slice(0, 4), images)}</section>` : '');
  } else if (page === 'services') {
    title = `Services — ${name}`; desc = `Web development, mobile app and design services from ${name}.`;
    main = `<h1>Services</h1>${serviceList(services)}`;
  } else if (page === 'portfolio') {
    title = `Portfolio — ${name}`; desc = `Website and app projects by ${name}.`;
    main = `<h1>Portfolio</h1>${projects.length ? grid(projects, images) : '<p>Projects will appear here soon.</p>'}`;
  } else if (page === 'contact') {
    title = `Contact — ${name}`; desc = `Contact ${name} about a website or app project.`;
    const li = [];
    if (s.email) li.push(`Email: <a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`);
    if (s.phone) li.push(`Phone: <a href="tel:${esc(s.phone.replace(/[^+\d]/g, ''))}">${esc(s.phone)}</a>`);
    if (s.whatsapp) li.push(`<a href="https://wa.me/${esc(s.whatsapp.replace(/\D/g, ''))}">Message on WhatsApp</a>`);
    if (s.location) li.push(`Based in ${esc(s.location)}`);
    // the form itself is static HTML outside this block, so typing is never overwritten
    main = `<h1>Contact</h1><p class="intro">Tell me about your website or app idea.</p><ul class="plain">${li.map(x => `<li>${x}</li>`).join('')}</ul>`;
  } else {
    const type = ['services', 'projects'].includes(page) ? page : 'pages';
    const r = ({ services, projects, pages })[type].find(i => i.slug === slug);
    if (!r) { missing = true; title = `Page not found — ${name}`; main = '<h1>Page not found</h1><p><a class="btn" href="index.html">Back to home</a></p>'; }
    else {
      title = r.meta_title || `${r.title} — ${name}`; desc = r.meta_desc || r.summary || s.seo_desc;
      const img = safeImg(images[r.image]);
      main = `<article><h1>${esc(r.title)}</h1>`
        + (type === 'projects' ? `<p class="role">${esc([r.category, r.tech].filter(Boolean).join(' • '))}</p>` : '')
        + (img ? `<img class="shot" src="${img}" alt="${esc(r.title)}">` : '')
        + (r.summary ? `<p class="intro">${esc(r.summary)}</p>` : '') + rich(r.body, s)
        + (web(r.link) ? `<p><a class="btn" rel="noopener" href="${esc(r.link)}">Visit project</a></p>` : '') + '</article>';
    }
  }
  const current = { home: 'index.html', services: 'services.html', portfolio: 'portfolio.html', contact: 'contact.html' }[page] || (slug === 'about' ? 'about.html' : '');
  const nav = [['index.html', 'Home'], ['about.html', 'About'], ['services.html', 'Services'], ['portfolio.html', 'Portfolio'], ['contact.html', 'Contact']]
    .filter(n => n[0] !== 'about.html' || pages.some(p => p.slug === 'about'));
  const logo = safeImg(images[s.photo]);
  const header = `<a class="brand" href="index.html" aria-label="${esc(name)} - home"><span class="logo">M${logo ? `<img src="${logo}" alt="">` : ''}</span></a><p class="greet"><strong data-greet>👋 Hello!</strong><span>Welcome</span></p><div class="tools"><nav id="nav" aria-label="Main">${nav.map(([h, t]) => `<a href="${h}"${h === current ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav><button id="menu" class="ib" aria-label="Menu" aria-controls="nav" aria-expanded="false">☰</button><button id="theme" class="ib" aria-label="Switch light or dark theme">☾</button></div>`;
  const social = [['github', 'GitHub'], ['linkedin', 'LinkedIn'], ['instagram', 'Instagram'], ['facebook', 'Facebook']].filter(([k]) => web(s[k])).map(([k, t]) => `<a rel="me noopener" href="${esc(s[k])}">${t}</a>`).join('');
  const footer = (page === 'contact' ? '' : `<section class="cta"><h2>${esc(s.cta_title)}</h2><p>${esc(s.cta_text)}</p><a class="btn gold" href="contact.html">${esc(s.cta_button)}</a></section>`)
    + `<footer class="wrap"><p>${pages.filter(p => yes(p.footer)).map(p => `<a href="${link('pages', p.slug)}">${esc(p.title)}</a>`).join('')}<a href="contact.html">Contact</a></p><p>${social}</p><p>© ${new Date().getFullYear()} ${esc(name)}${s.location ? ' — ' + esc(s.location) : ''}</p></footer>`;
  return { title, desc, header, main, footer, missing };
}
