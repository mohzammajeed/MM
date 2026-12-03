import { firebaseConfig } from './firebase-config.js';
import { defaults } from './defaults.js';
import { esc, link, live, fixedPages } from './render.js';
const V = 'https://www.gstatic.com/firebasejs/10.12.2/';
const { initializeApp } = await import(V + 'firebase-app.js');
const A = await import(V + 'firebase-auth.js');
const F = await import(V + 'firebase-firestore.js');
const fb = initializeApp(firebaseConfig), auth = A.getAuth(fb), db = F.getFirestore(fb);

const $ = s => document.querySelector(s);
const app = $('#app'), bar = $('#bar');
let data, images, tab = 'settings';
const say = (text, bad) => { const n = $('#note'); n.textContent = text; n.hidden = !text; n.classList.toggle('err', !!bad); if (text) scrollTo(0, 0); };
const fail = e => say(e.code === 'permission-denied' ? 'Permission denied. Publish firestore.rules with your own User UID in it (see README).' : 'Something went wrong: ' + (e.code || e.message), true);

const groups = {
  'Profile': { name: 'Full name', role: 'Job title', intro: 'Introduction', location: 'Location' },
  'Statistics (empty number hides it)': { stat1_num: 'Stat 1 number', stat1_top: 'Stat 1 word', stat1_bottom: 'Stat 1 label', stat2_num: 'Stat 2 number', stat2_top: 'Stat 2 word', stat2_bottom: 'Stat 2 label', stat3_num: 'Stat 3 number', stat3_top: 'Stat 3 word', stat3_bottom: 'Stat 3 label' },
  'Bottom banner': { cta_title: 'Heading', cta_text: 'Text', cta_button: 'Button' },
  'Contact and social': { email: 'Email', phone: 'Phone', whatsapp: 'WhatsApp number with country code', github: 'GitHub URL', linkedin: 'LinkedIn URL', instagram: 'Instagram URL', facebook: 'Facebook URL' },
  'Search engines': { site_url: 'Main site address, e.g. https://yourname.netlify.app', seo_title: 'Home page title', seo_desc: 'Home page description' }
};
const labels = { title: 'Title', slug: 'Web address slug (empty = from title)', summary: 'Short summary', icon: 'Icon', category: 'Category (Website or Mobile App)', tech: 'Technology', link: 'Live project URL', body: 'Content ("## " heading, "- " list, [text](https://link))', meta_title: 'SEO title (optional)', meta_desc: 'SEO description (optional)' };
const cols = {
  services: ['title', 'slug', 'summary', 'icon', 'body', 'meta_title', 'meta_desc'],
  projects: ['title', 'slug', 'category', 'tech', 'summary', 'body', 'link', 'meta_title', 'meta_desc'],
  pages: ['title', 'slug', 'body', 'meta_title', 'meta_desc']
};
const tabs = { settings: 'Settings', services: 'Services', projects: 'Portfolio', pages: 'Pages', messages: 'Messages', tools: 'SEO & password' };

function field(name, label, value, area) {
  return area ? `<label>${label}<textarea name="${name}" rows="${name === 'body' ? 14 : 3}">${esc(value)}</textarea></label>`
    : `<label>${label}<input name="${name}" value="${esc(value)}"></label>`;
}
const check = (name, label, on) => `<label><input type="checkbox" name="${name}"${on ? ' checked' : ''}> ${label}</label>`;
const picker = (current, label) => `<label>${label}<input type="file" name="file" accept="image/jpeg,image/png,image/webp"></label>`
  + (images[current] ? `<img class="shot" src="${esc(images[current])}" alt="Current image">${check('remove', 'Remove image', false)}` : '');

/** Shrinks the picture so it fits in a Firestore document (no paid Storage plan needed). */
async function saveImage(file) {
  const bmp = await createImageBitmap(file);
  let width = Math.min(1000, bmp.width), src;
  do {
    const c = document.createElement('canvas');
    c.width = width; c.height = Math.max(1, Math.round(bmp.height * width / bmp.width));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    src = c.toDataURL('image/jpeg', 0.8); width = Math.round(width * 0.8);
  } while (src.length > 200000 && width > 200);
  const ref = await F.addDoc(F.collection(db, 'images'), { src });
  images[ref.id] = src; return ref.id;
}
async function dropImage(id) { if (id && images[id]) { await F.deleteDoc(F.doc(db, 'images', id)); delete images[id]; } }
const saveList = (type, items) => F.setDoc(F.doc(db, 'site', type), { items });

async function load() {
  data = structuredClone(defaults); images = {};
  (await F.getDocs(F.collection(db, 'site'))).forEach(d => {
    if (d.id === 'settings') Object.assign(data.settings, d.data());
    else if (d.id in data) data[d.id] = d.data().items || [];
  });
  (await F.getDocs(F.collection(db, 'images'))).forEach(d => { images[d.id] = d.data().src; });
}

function show(next) {
  tab = next;
  bar.innerHTML = Object.entries(tabs).map(([k, t]) => `<button data-tab="${k}"${k === tab ? ' aria-current="page"' : ''}>${t}</button>`).join('') + '<a href="index.html" target="_blank">View site</a><button id="out">Log out</button>';
  bar.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { say(''); show(b.dataset.tab); });
  $('#out').onclick = () => A.signOut(auth);
  ({ settings, services: () => list('services'), projects: () => list('projects'), pages: () => list('pages'), messages, tools })[tab]();
}

function onSubmit(form, work) {
  form.onsubmit = async ev => {
    ev.preventDefault();
    const b = ev.submitter; if (b) b.disabled = true;
    try { await work(new FormData(form)); } catch (e) { fail(e); }
    if (b) b.disabled = false;
  };
}

function settings() {
  const s = data.settings;
  app.innerHTML = '<h1>Settings</h1><form class="form">' + Object.entries(groups).map(([g, f]) =>
    `<fieldset class="card"><legend>${g}</legend>${Object.entries(f).map(([k, l]) => field(k, l, s[k], ['intro', 'seo_desc'].includes(k))).join('')}${g === 'Profile' ? picker(s.photo, 'Logo photo, shown at the top left (a square picture works best; "M" shows if empty)') : ''}</fieldset>`).join('')
    + '<button class="btn">Save settings</button></form>';
  onSubmit(app.querySelector('form'), async fd => {
    const next = { ...s }, old = s.photo, file = fd.get('file');
    Object.values(groups).forEach(f => Object.keys(f).forEach(k => next[k] = fd.get(k).trim()));
    if (file.size) next.photo = await saveImage(file); else if (fd.get('remove')) next.photo = '';
    await F.setDoc(F.doc(db, 'site', 'settings'), next);
    data.settings = next;
    if (old !== next.photo) await dropImage(old);
    say('Settings saved.'); show('settings');
  });
}

function list(type) {
  app.innerHTML = `<h1>${tabs[type]}</h1><p><button class="btn" data-i="-1">Add new</button></p><div class="card list">${data[type].map((r, i) =>
    `<div class="svc"><div><h3>${esc(r.title)}</h3><p>${String(r.published) !== '0' ? 'Published' : 'Hidden'} · <button class="link" data-i="${i}">Edit</button>${i ? ` · <button class="link" data-up="${i}">Move up</button>` : ''}</p></div></div>`).join('')}</div>`;
  app.querySelectorAll('[data-i]').forEach(b => b.onclick = () => edit(type, +b.dataset.i));
  app.querySelectorAll('[data-up]').forEach(b => b.onclick = async () => {
    const items = [...data[type]], i = +b.dataset.up;
    [items[i - 1], items[i]] = [items[i], items[i - 1]];
    try { await saveList(type, items); data[type] = items; show(type); } catch (e) { fail(e); }
  });
}

function edit(type, i) {
  say('');
  const r = data[type][i] || { published: '1', footer: '1', icon: 'code', category: 'Website' };
  app.innerHTML = `<h1>${i < 0 ? 'New item' : 'Edit'} — ${tabs[type]}</h1><form class="card form">`
    + cols[type].map(c => c === 'icon'
      ? `<label>Icon<select name="icon">${['web', 'mobile', 'design', 'code', 'shop', 'seo'].map(o => `<option${r.icon === o ? ' selected' : ''}>${o}</option>`).join('')}</select></label>`
      : field(c, labels[c], r[c], ['body', 'summary', 'meta_desc'].includes(c))).join('')
    + (type === 'projects' ? picker(r.image, 'Screenshot') : '')
    + (type === 'pages' ? check('footer', 'Show link in footer', String(r.footer) !== '0') : '')
    + check('published', 'Published', String(r.published) !== '0')
    + '<button class="btn">Save</button>' + (i >= 0 ? '<button class="btn danger" type="button" id="del">Delete</button>' : '') + '</form>';
  onSubmit(app.querySelector('form'), async fd => {
    const item = { ...r };
    cols[type].forEach(c => item[c] = fd.get(c).trim());
    item.slug = (item.slug || item.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    item.published = fd.get('published') ? '1' : '0';
    if (type === 'pages') item.footer = fd.get('footer') ? '1' : '0';
    if (!item.title || !item.slug) return say('Enter a title using some English letters or numbers.', true);
    if (data[type].some((x, n) => n !== i && x.slug === item.slug)) return say('That slug is already used.', true);
    if (type === 'projects') {
      const file = fd.get('file');
      if (file.size) item.image = await saveImage(file); else if (fd.get('remove')) item.image = '';
    }
    const items = [...data[type]];
    if (i < 0) items.push(item); else items[i] = item;
    await saveList(type, items); data[type] = items;
    if (r.image && r.image !== item.image) await dropImage(r.image);
    say('Saved.'); show(type);
  });
  const del = $('#del');
  if (del) del.onclick = async () => {
    if (!confirm('Delete this permanently?')) return;
    try {
      const items = data[type].filter((_, n) => n !== i);
      await saveList(type, items); data[type] = items; await dropImage(r.image);
      say('Deleted.'); show(type);
    } catch (e) { fail(e); }
  };
}

async function messages() {
  app.innerHTML = '<h1>Messages</h1><p>Loading…</p>';
  try {
    const snap = await F.getDocs(F.query(F.collection(db, 'messages'), F.orderBy('created', 'desc'), F.limit(100)));
    if (tab !== 'messages') return;
    app.innerHTML = '<h1>Messages</h1>' + (snap.docs.map(d => {
      const m = d.data();
      return `<article class="card msg"><h3>${esc(m.name)}</h3><p><a href="mailto:${esc(m.email)}">${esc(m.email)}</a> · ${esc(m.created?.toDate?.().toLocaleString() || '')}</p><p style="white-space:pre-wrap">${esc(m.message)}</p><button class="link" data-del="${esc(d.id)}">Delete</button></article>`;
    }).join('') || '<p>No messages yet.</p>');
    app.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      if (!confirm('Delete this message?')) return;
      try { await F.deleteDoc(F.doc(db, 'messages', b.dataset.del)); messages(); } catch (e) { fail(e); }
    });
  } catch (e) { fail(e); }
}

function tools() {
  app.innerHTML = `<h1>SEO & password</h1><div class="card form" style="padding:20px"><p>After adding or removing pages, download a new sitemap and upload it to your host, replacing the old one.</p><button class="btn" id="map">Download sitemap.xml</button></div>
<div class="card form" style="padding:20px"><p>Send a password reset link to ${esc(auth.currentUser.email)}.</p><button class="btn" id="reset">Email me a reset link</button></div>`;
  $('#map').onclick = () => {
    const base = (data.settings.site_url || '').replace(/\/+$/, '');
    if (!/^https:\/\//.test(base)) return say('First enter your main site address (https://…) in Settings.', true);
    const urls = ['', 'services.html', 'portfolio.html', 'contact.html', ...['services', 'projects', 'pages'].flatMap(t => live(data[t]).map(r => link(t, r.slug)))];
    // fixed pages that were hidden or deleted are left out automatically
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map(u => `<url><loc>${esc(base + '/' + u)}</loc></url>`).join('\n') + '\n</urlset>\n';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([xml], { type: 'application/xml' })); a.download = 'sitemap.xml'; a.click();
  };
  $('#reset').onclick = async () => { try { await A.sendPasswordResetEmail(auth, auth.currentUser.email); say('Reset email sent.'); } catch (e) { fail(e); } };
}

function login() {
  bar.hidden = true;
  app.innerHTML = '<h1>Admin login</h1><form class="card form"><label>Email<input type="email" name="email" required autocomplete="username"></label><label>Password<input type="password" name="password" required autocomplete="current-password"></label><button class="btn">Log in</button></form>';
  const form = app.querySelector('form');
  form.onsubmit = async ev => {
    ev.preventDefault(); say('');
    try { await A.signInWithEmailAndPassword(auth, form.email.value, form.password.value); }
    catch (e) { say('Login failed: ' + (e.code || e.message), true); }
  };
}

A.onAuthStateChanged(auth, async user => {
  if (!user) return login();
  try { await load(); bar.hidden = false; show('settings'); } catch (e) { fail(e); }
});
