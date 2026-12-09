const SUPABASE_URL = 'https://mokrluwfbytfsslsapwa.supabase.co';
const SUPABASE_KEY = 'sb_publishable_BCiR6YGOBX7VOWzXxLFWAQ_yp5hp2bj';
const ADMIN_EMAIL = 'davidkasimilu71@gmail.com';
const SUPPORT_EMAIL = 'davidkasimilu71@gmail.com';
const SUPPORT_PHONE = '+245704284530';

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const app = document.getElementById('app');
let user = null, profile = null, listings = [];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const icons = {
  home: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
};

const isAdmin = () => profile?.role === 'admin' || user?.email?.toLowerCase() === ADMIN_EMAIL;
const go = p => { location.replace('#' + p); };

async function loadUser() {
  const { data } = await sb.auth.getSession();
  user = data.session?.user || null;
  profile = null;
  if (user) {
    const { data: p } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
    profile = p;
  }
}

async function loadListings() {
  const { data } = await sb.from('listings').select('*').order('created_at', { ascending: false });
  listings = data || [];
}

function shell(inner, active) {
  const tabs = [['/feed', 'home'], ['/search', 'search'], ['/notifications', 'bell'], ['/profile', 'user']];
  return `<header class="top"><img src="assets/logo.png" alt="Hama KE"></header>
  <main class="wrap">${inner}</main>
  <nav class="bottom">${tabs.map(([p, i]) => `<a href="#${p}" class="${active === p ? 'on' : ''}" aria-label="${i}">${svg(icons[i])}</a>`).join('')}</nav>`;
}

const card = l => `<article class="card">
  ${l.image_url ? `<img src="${esc(l.image_url)}" alt="" loading="lazy">` : ''}
  <div class="cb">
    <h3>${esc(l.title)}</h3>
    <p class="meta">${esc(l.location || '')}${l.school ? ' · near ' + esc(l.school) : ''}</p>
    ${l.price ? `<p class="price">KES ${Number(l.price).toLocaleString()} / month</p>` : ''}
    ${l.description ? `<p>${esc(l.description)}</p>` : ''}
    ${l.contact_name ? `<p class="meta">Contact: ${esc(l.contact_name)}</p>` : ''}
    <div class="acts">
      ${l.contact_phone ? `<a class="btn sm" href="tel:${esc(l.contact_phone)}">Call</a>` : ''}
      ${l.contact_email ? `<a class="btn sm ghost" href="mailto:${esc(l.contact_email)}">Email</a>` : ''}
    </div>
  </div>
</article>`;

const supportLine = () => `<p class="foot">Support: <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> · <a href="tel:${SUPPORT_PHONE}">${SUPPORT_PHONE}</a></p>`;

/* ---------- pages ---------- */
function landing() {
  app.innerHTML = `<header class="top"><img src="assets/logo.png" alt="Hama KE">
    <div class="links"><a class="btn sm ghost" href="#/login">Log in</a><a class="btn sm" href="#/signup">Sign up</a></div></header>
  <main class="wrap">
    <section class="hero">
      <img src="assets/logo-tagline.png" alt="Hama KE Student Housing">
      <h1>Find housing near your school</h1>
      <p>For university, college and TVET students.</p>
      <a class="btn" href="#/signup">Get started</a><a class="btn ghost" href="#/login">Log in</a>
    </section>
    <section class="points">
      <div><b>Near your school</b><br>Browse houses listed close to campus.</div>
      <div><b>Photos and contacts</b><br>See the house and call the landlord directly.</div>
      <div><b>Updates</b><br>Get notices from the admin.</div>
    </section>
    ${supportLine()}
  </main>`;
}

function authPage(mode) {
  const su = mode === 'signup';
  app.innerHTML = `<main class="wrap auth">
    <a href="#/"><img src="assets/logo-tagline.png" alt="Hama KE"></a>
    <h2>${su ? 'Create account' : 'Log in'}</h2>
    <form id="f">
      ${su ? '<input name="full_name" placeholder="Full name" required><input name="school" placeholder="Your school">' : ''}
      <input name="email" type="email" placeholder="Email" required>
      <input name="password" type="password" placeholder="Password" minlength="6" required>
      <p class="msg" id="msg"></p>
      <button class="btn">${su ? 'Sign up' : 'Log in'}</button>
    </form>
    <p class="sw">${su ? 'Have an account? <a href="#/login">Log in</a>' : 'New here? <a href="#/signup">Sign up</a>'}</p>
  </main>`;
  document.getElementById('f').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), msg = document.getElementById('msg');
    msg.className = 'msg'; msg.textContent = '';
    const email = f.get('email').trim(), password = f.get('password');
    if (su) {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { full_name: f.get('full_name'), school: f.get('school') } } });
      if (error) return msg.textContent = error.message;
      if (!data.session) { msg.className = 'msg ok'; msg.textContent = 'Check your email to confirm, then log in.'; return; }
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) return msg.textContent = error.message;
    }
    route();
  };
}

async function feed() {
  await loadListings();
  app.innerHTML = shell(`<h2>Houses</h2>${listings.length ? listings.map(card).join('') : '<p class="empty">No houses posted yet.</p>'}`, '/feed');
}

async function search() {
  await loadListings();
  app.innerHTML = shell(`<input id="q" placeholder="Search by area, school or title" autofocus><div id="res" style="margin-top:14px"></div>`, '/search');
  const q = document.getElementById('q'), res = document.getElementById('res');
  const show = () => {
    const t = q.value.toLowerCase().trim();
    const r = listings.filter(l => !t || [l.title, l.location, l.school, l.description].join(' ').toLowerCase().includes(t));
    res.innerHTML = r.length ? r.map(card).join('') : '<p class="empty">No results.</p>';
  };
  q.oninput = show; show();
}

async function notifications() {
  const { data } = await sb.from('notifications').select('*').order('created_at', { ascending: false });
  const n = data || [];
  app.innerHTML = shell(`<h2>Notifications</h2>${n.length ? n.map(x => `<div class="note"><b>${esc(x.title)}</b><p>${esc(x.body || '')}</p><small>${new Date(x.created_at).toLocaleDateString()}</small></div>`).join('') : '<p class="empty">No notifications.</p>'}`, '/notifications');
}

function profilePage() {
  app.innerHTML = shell(`<h2>Profile</h2>
    <div class="kv">
      <div><span>Name</span>${esc(profile?.full_name || '-')}</div>
      <div><span>Email</span>${esc(user.email)}</div>
      <div><span>School</span>${esc(profile?.school || '-')}</div>
    </div>
    ${isAdmin() ? '<p style="margin-bottom:12px"><a class="btn ghost" href="#/admin">Admin dashboard</a></p>' : ''}
    <button class="btn red" id="out">Log out</button><br><br>${supportLine()}`, '/profile');
  document.getElementById('out').onclick = logout;
}

async function logout() { await sb.auth.signOut(); user = profile = null; go('/'); }

async function admin() {
  await loadListings();
  const { data: nn } = await sb.from('notifications').select('*').order('created_at', { ascending: false });
  app.innerHTML = `<header class="top"><span><img src="assets/logo.png" alt="Hama KE" style="display:inline-block;vertical-align:middle"> <span class="badge">Admin</span></span>
    <div class="links"><a class="btn sm ghost" href="#/feed">View feed</a><button class="btn sm red" id="out">Log out</button></div></header>
  <main class="wrap">
    <h2>Post a house</h2>
    <form id="lf" class="panel">
      <input name="title" placeholder="Title (e.g. Bedsitter near gate B)" required>
      <input name="price" type="number" placeholder="Rent per month (KES)">
      <input name="location" placeholder="Location / estate">
      <input name="school" placeholder="Nearest school">
      <textarea name="description" placeholder="Description"></textarea>
      <input name="contact_name" placeholder="Contact name">
      <input name="contact_phone" placeholder="Contact phone" required>
      <input name="contact_email" type="email" placeholder="Contact email">
      <label>House picture</label><input name="image" type="file" accept="image/*">
      <p class="msg" id="lmsg"></p>
      <button class="btn">Post</button>
    </form>

    <h2>Send notification</h2>
    <form id="nf" class="panel">
      <input name="title" placeholder="Title" required>
      <textarea name="body" placeholder="Message"></textarea>
      <p class="msg" id="nmsg"></p>
      <button class="btn">Send</button>
    </form>

    <h2>Posted houses</h2>
    <div class="panel">${listings.length ? listings.map(l => `<div class="row"><span>${esc(l.title)}</span><button class="btn sm red" data-del="listings:${l.id}">Delete</button></div>`).join('') : '<p class="empty">None yet.</p>'}</div>
    <h2>Sent notifications</h2>
    <div class="panel">${(nn || []).length ? nn.map(n => `<div class="row"><span>${esc(n.title)}</span><button class="btn sm red" data-del="notifications:${n.id}">Delete</button></div>`).join('') : '<p class="empty">None yet.</p>'}</div>
  </main>`;

  document.getElementById('out').onclick = logout;

  document.getElementById('lf').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), msg = document.getElementById('lmsg');
    msg.className = 'msg'; msg.textContent = 'Posting...';
    let image_url = null;
    const file = f.get('image');
    if (file && file.size) {
      const path = `${Date.now()}-${file.name.replace(/[^\w.]/g, '_')}`;
      const up = await sb.storage.from('house-images').upload(path, file);
      if (up.error) return msg.textContent = up.error.message;
      image_url = sb.storage.from('house-images').getPublicUrl(path).data.publicUrl;
    }
    const { error } = await sb.from('listings').insert({
      title: f.get('title'), price: f.get('price') ? Number(f.get('price')) : null,
      location: f.get('location'), school: f.get('school'), description: f.get('description'),
      contact_name: f.get('contact_name'), contact_phone: f.get('contact_phone'),
      contact_email: f.get('contact_email'), image_url
    });
    if (error) return msg.textContent = error.message;
    admin();
  };

  document.getElementById('nf').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), msg = document.getElementById('nmsg');
    const { error } = await sb.from('notifications').insert({ title: f.get('title'), body: f.get('body') });
    if (error) return msg.textContent = error.message;
    admin();
  };

  app.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    if (!confirm('Delete this?')) return;
    const [table, id] = b.dataset.del.split(':');
    await sb.from(table).delete().eq('id', id);
    admin();
  });
}

/* ---------- router ---------- */
async function route() {
  const r = (location.hash || '#/').slice(1) || '/';
  await loadUser();
  const priv = ['/feed', '/search', '/notifications', '/profile', '/admin'];
  if (!user && priv.includes(r)) return go('/login');
  if (user && (r === '/' || r === '/login' || r === '/signup')) return go(isAdmin() ? '/admin' : '/feed');
  if (r === '/admin' && !isAdmin()) return go('/feed');
  window.scrollTo(0, 0);
  if (r === '/login') return authPage('login');
  if (r === '/signup') return authPage('signup');
  if (r === '/feed') return feed();
  if (r === '/search') return search();
  if (r === '/notifications') return notifications();
  if (r === '/profile') return profilePage();
  if (r === '/admin') return admin();
  landing();
}

window.addEventListener('hashchange', route);
route();
