import { firebaseConfig } from './firebase-config.js';
import { defaults } from './defaults.js';
import { render } from './render.js';

const V = 'https://www.gstatic.com/firebasejs/10.12.2/';
const params = new URLSearchParams(location.search);
const page = document.body.dataset.page === 'view' ? params.get('type') : document.body.dataset.page;
const slug = document.body.dataset.slug || params.get('slug') || '';

function meta(sel, tag, attrs) {
  let el = document.head.querySelector(sel);
  if (!el) { el = document.createElement(tag); document.head.append(el); }
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
}
function paint(data, images) {
  const r = render(data, page, slug, images);
  document.title = r.title;
  document.querySelector('#top').innerHTML = r.header;
  document.querySelector('#content').innerHTML = r.main;
  document.querySelector('#bottom').innerHTML = r.footer;
  meta('meta[name=description]', 'meta', { name: 'description', content: r.desc });
  meta('meta[property="og:title"]', 'meta', { property: 'og:title', content: r.title });
  meta('meta[property="og:description"]', 'meta', { property: 'og:description', content: r.desc });
  if (r.missing) meta('meta[name=robots]', 'meta', { name: 'robots', content: 'noindex' });
  const base = (data.settings.site_url || '').replace(/\/+$/, '');
  if (/^https:\/\//.test(base) && !r.missing) {
    let file = location.pathname.split('/').pop();
    if (file && !file.includes('.')) file += '.html';           // hosts that hide ".html"
    if (file === 'index.html') file = '';
    meta('link[rel=canonical]', 'link', { rel: 'canonical', href: `${base}/${file}${location.search}` });
  }
}

let cache = null;
try { cache = JSON.parse(localStorage.getItem('site-cache')); } catch (e) {}
if (cache) paint(cache.data, cache.images);
else if (document.body.dataset.page === 'view') document.querySelector('#content').innerHTML = '<p>Loading…</p>';

let db, fs;
const ready = (async () => {
  const { initializeApp } = await import(V + 'firebase-app.js');
  fs = await import(V + 'firebase-firestore.js');
  db = fs.getFirestore(initializeApp(firebaseConfig));
})();

(async () => {
  try {
    await ready;
    const data = structuredClone(defaults), images = {};
    (await fs.getDocs(fs.collection(db, 'site'))).forEach(d => {
      if (d.id === 'settings') Object.assign(data.settings, d.data());
      else if (d.id in data) data[d.id] = d.data().items || [];
    });
    paint(data, images);
    (await fs.getDocs(fs.collection(db, 'images'))).forEach(d => { images[d.id] = d.data().src; });
    paint(data, images);
    try { localStorage.setItem('site-cache', JSON.stringify({ data, images })); } catch (e) {}
  } catch (err) {
    console.warn('Live content unavailable, showing built-in content.', err);
    if (!cache) paint(defaults, {});
  }
})();

const form = document.querySelector('#contact');
form?.addEventListener('submit', async ev => {
  ev.preventDefault();
  const status = form.querySelector('#status'), button = form.querySelector('button');
  const f = Object.fromEntries(new FormData(form));
  if (f.website) return;
  button.disabled = true; status.textContent = 'Sending…';
  try {
    await ready;
    await fs.addDoc(fs.collection(db, 'messages'), { name: f.name.trim(), email: f.email.trim(), message: f.message.trim(), created: fs.serverTimestamp() });
    form.reset(); status.textContent = 'Thank you. Your message has been received.';
  } catch (e) { status.textContent = 'Sorry, the message could not be sent. Please try again later.'; }
  button.disabled = false;
});
