/* Tip & Sip CRM — single-page admin. Talks to api.php. */
(() => {
  'use strict';
  const S = { content: null, csrf: '', dirty: false, view: 'dashboard', leads: [], fonts: { heading: {}, body: {} }, siteUrl: '', updated: null, cal: null };
  const app = document.getElementById('app');

  /* ---------------- helpers ---------------- */
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style') el.style.cssText = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    return el;
  };
  const $ = (s, r = document) => r.querySelector(s);
  const clone = o => JSON.parse(JSON.stringify(o));
  const uid = () => Math.random().toString(36).slice(2, 8);
  const src = p => !p ? '' : /^(https?:|data:|blob:)/.test(p) ? p : (S.siteUrl || '') + p;
  const today = () => { if (S.today) return S.today; const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const fmtDate = d => { if (!d) return ''; const t = new Date(d.length === 10 ? d + 'T12:00' : d); return isNaN(t) ? d : t.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
  const fmtDT = d => { const t = new Date(d); return isNaN(t) ? d : t.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); };
  const slugify = s => (s || '').toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-').slice(0, 80);

  let toastT;
  const toast = (msg, err) => {
    let t = $('.toast'); if (!t) { t = h('div', { class: 'toast', role: 'status' }); document.body.append(t); }
    t.textContent = msg; t.className = 'toast on' + (err ? ' err' : '');
    clearTimeout(toastT); toastT = setTimeout(() => t.className = 'toast' + (err ? ' err' : ''), err ? 5000 : 2600);
  };

  async function api(action, body, opts = {}) {
    const init = { method: body === undefined ? 'GET' : 'POST', headers: {}, credentials: 'same-origin' };
    if (body instanceof FormData) init.body = body;
    else if (body !== undefined) { init.body = JSON.stringify(body); init.headers['Content-Type'] = 'application/json'; }
    if (init.method === 'POST') init.headers['X-CSRF'] = S.csrf;
    let r, j;
    try { r = await fetch('api.php?a=' + action, init); j = await r.json(); }
    catch (e) { j = { ok: false, error: 'Could not reach the server. Check your connection.' }; }
    if (r && r.status === 401 && action !== 'login') { S.content = null; renderLogin('Your session ended. Please sign in again.'); }
    if (!j.ok && !opts.quiet) toast(j.error || 'Something went wrong.', true);
    return j;
  }

  /* ---------------- dirty state & saving ---------------- */
  const markDirty = () => { S.dirty = true; updateStatus(); };
  function updateStatus() {
    const st = $('.status'), btn = $('#saveBtn');
    if (!st) return;
    st.className = 'status' + (S.dirty ? ' dirty' : '');
    st.textContent = S.dirty ? 'Unsaved changes' : (S.updated ? 'All changes saved' : 'Up to date');
    if (btn) btn.disabled = !S.dirty;
  }
  async function save() {
    const btn = $('#saveBtn'); if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
    const j = await api('save', { content: S.content, note: S.view });
    if (btn) btn.textContent = 'Save changes';
    if (j.ok) { S.content = j.content; S.updated = j.updated; S.dirty = false; toast('Saved. Your website is updated.'); render(); }
    else updateStatus();
  }
  addEventListener('beforeunload', e => { if (S.dirty) { e.preventDefault(); e.returnValue = ''; } });
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && S.content) { e.preventDefault(); if (S.dirty) save(); } });

  /* ---------------- form controls ---------------- */
  const field = (label, input, help, cls) => h('label', { class: 'field' + (cls ? ' ' + cls : '') }, h('span', {}, label), input, help ? h('em', {}, help) : null);

  function text(obj, key, label, help, opts = {}) {
    const i = h('input', { type: opts.type || 'text', value: obj[key] ?? '', placeholder: opts.placeholder || '', maxlength: opts.max || 400 });
    i.addEventListener('input', () => { obj[key] = opts.type === 'number' ? i.value : i.value; markDirty(); opts.onInput && opts.onInput(i.value); });
    return field(label, i, help, opts.cls);
  }
  function area(obj, key, label, help, opts = {}) {
    const t = h('textarea', { rows: opts.rows || 3, placeholder: opts.placeholder || '' });
    t.value = obj[key] ?? '';
    t.addEventListener('input', () => { obj[key] = t.value; markDirty(); opts.onInput && opts.onInput(t.value); });
    return field(label, t, help, opts.cls);
  }
  function lines(obj, key, label, help, opts = {}) {
    const t = h('textarea', { rows: opts.rows || 6 });
    t.value = (obj[key] || []).join('\n');
    t.addEventListener('input', () => { obj[key] = t.value.split('\n').map(s => s.trim()).filter(Boolean); markDirty(); });
    return field(label, t, help || 'One per line.', opts.cls);
  }
  function md(obj, key, label, help, opts = {}) {
    const t = h('textarea', { rows: opts.rows || 10 });
    t.value = obj[key] ?? '';
    t.addEventListener('input', () => { obj[key] = t.value; markDirty(); });
    const wrap = (pre, post = pre, ph = 'text') => () => {
      const [a, b] = [t.selectionStart, t.selectionEnd], sel = t.value.slice(a, b) || ph;
      t.setRangeText(pre + sel + post, a, b, 'select'); t.focus(); t.dispatchEvent(new Event('input'));
    };
    const line = pre => () => {
      const a = t.selectionStart, start = t.value.lastIndexOf('\n', a - 1) + 1;
      t.setRangeText(pre, start, start, 'end'); t.focus(); t.dispatchEvent(new Event('input'));
    };
    const imgBtn = async () => {
      const url = await pickAndUpload({}); if (!url) return;
      const a = t.selectionStart; t.setRangeText(`\n\n![Photo caption](${url})\n\n`, a, a, 'end'); t.dispatchEvent(new Event('input'));
    };
    const bar = h('div', { class: 'mdbar' },
      h('button', { type: 'button', onclick: line('## ') }, 'Heading'),
      h('button', { type: 'button', onclick: wrap('**') }, 'Bold'),
      h('button', { type: 'button', onclick: line('- ') }, '• List'),
      h('button', { type: 'button', onclick: wrap('[', '](https://)', 'link text') }, 'Link'),
      h('button', { type: 'button', onclick: line('> ') }, 'Quote'),
      h('button', { type: 'button', onclick: imgBtn }, 'Photo'));
    return h('div', { class: 'field ' + (opts.cls || '') }, h('span', {}, label), bar, t, h('em', {}, help || 'Leave an empty line between paragraphs.'));
  }
  function toggle(obj, key, label, onChange) {
    const i = h('input', { type: 'checkbox' }); i.checked = !!obj[key];
    i.addEventListener('change', () => { obj[key] = i.checked; markDirty(); onChange && onChange(i.checked); });
    return h('label', { class: 'toggle' }, i, h('i'), label);
  }
  function select(obj, key, label, options, help, onChange) {
    const s = h('select', {}, options.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return h('option', { value: v, selected: obj[key] === v }, l); }));
    s.addEventListener('change', () => { obj[key] = s.value; markDirty(); onChange && onChange(s.value); });
    return field(label, s, help);
  }
  function color(obj, key, label, onChange) {
    const c = h('input', { type: 'color', value: obj[key] || '#000000' });
    const t = h('input', { type: 'text', value: obj[key] || '', maxlength: 7 });
    const set = v => { obj[key] = v; markDirty(); onChange && onChange(); };
    c.addEventListener('input', () => { t.value = c.value; set(c.value); });
    t.addEventListener('input', () => { if (/^#[0-9a-f]{6}$/i.test(t.value)) { c.value = t.value; set(t.value); } });
    return h('label', { class: 'field' }, h('span', {}, label), h('div', { class: 'colorf' }, c, t));
  }

  /* ---------------- images ---------------- */
  async function resizeImage(file, max, keepAlpha) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
    const bmp = await createImageBitmap(file).catch(() => null); if (!bmp) return file;
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * scale); cv.height = Math.round(bmp.height * scale);
    cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
    const blob = await new Promise(r => cv.toBlob(r, 'image/webp', .86));
    if (blob && blob.type === 'image/webp' && blob.size < file.size * 1.2) return new File([blob], file.name.replace(/\.\w+$/, '') + '.webp', { type: 'image/webp' });
    if (scale === 1) return file;
    const alt = await new Promise(r => cv.toBlob(r, keepAlpha ? 'image/png' : 'image/jpeg', .88));
    return alt ? new File([alt], file.name.replace(/\.\w+$/, '') + (keepAlpha ? '.png' : '.jpg'), { type: alt.type }) : file;
  }
  async function uploadFile(file, opts = {}) {
    if (!/^image\//.test(file.type)) { toast('Please choose an image file.', true); return null; }
    const small = await resizeImage(file, opts.max || 2200, !!opts.alpha);
    const fd = new FormData(); fd.append('file', small);
    const j = await api('upload', fd);
    return j.ok ? j.url : null;
  }
  function pickFiles(multiple) {
    return new Promise(res => {
      const i = h('input', { type: 'file', accept: 'image/*', multiple: multiple || null, style: 'display:none' });
      i.addEventListener('change', () => { res([...i.files]); i.remove(); });
      document.body.append(i); i.click();
    });
  }
  async function pickAndUpload(opts) {
    const [f] = await pickFiles(false); if (!f) return null;
    toast('Uploading…'); const url = await uploadFile(f, opts); if (url) toast('Uploaded'); return url;
  }
  function image(obj, key, label, help, opts = {}) {
    const th = h('div', { class: 'thumb' + (opts.contain ? ' contain' : '') + (opts.dark ? ' dark' : '') });
    const paint = () => { th.style.backgroundImage = obj[key] ? `url("${src(obj[key])}")` : ''; th.textContent = obj[key] ? '' : 'No image'; };
    paint();
    const up = h('button', { type: 'button', class: 'btn sm', onclick: async () => { const u = await pickAndUpload(opts); if (u) { obj[key] = u; paint(); markDirty(); opts.onChange && opts.onChange(); } } }, obj[key] ? 'Replace' : 'Upload');
    const rm = opts.removable !== false ? h('button', { type: 'button', class: 'btn sm ghost', onclick: () => { obj[key] = ''; paint(); markDirty(); opts.onChange && opts.onChange(); } }, 'Remove') : null;
    return h('div', { class: 'field ' + (opts.cls || '') }, h('span', {}, label), h('div', { class: 'imgf' }, th, h('div', { class: 'acts' }, up, rm)), help ? h('em', {}, help) : null);
  }

  /* ---------------- list editor ---------------- */
  function listEditor(arr, { title, sub, thumb, body, make, addLabel = 'Add', hiddenKey, openFirst, onChange }) {
    const box = h('div', { class: 'items' });
    const open = new Set(openFirst && arr.length === 0 ? [] : []);
    const draw = () => {
      box.innerHTML = '';
      arr.forEach((item, i) => {
        item.__k = item.__k || uid();
        const isOpen = open.has(item.__k);
        const el = h('div', { class: 'item' + (isOpen ? ' open' : '') + (hiddenKey && !item[hiddenKey] ? ' hidden-item' : '') });
        const move = d => e => { e.stopPropagation(); const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; markDirty(); draw(); onChange && onChange(); };
        const head = h('div', { class: 'item-head', onclick: () => { open.has(item.__k) ? open.delete(item.__k) : open.add(item.__k); draw(); } },
          h('span', { class: 'chev' }, '›'),
          thumb && thumb(item) ? h('span', { class: 'mini', style: `background-image:url("${src(thumb(item))}")` }) : null,
          h('span', { class: 't' }, title(item) || 'Untitled', sub ? h('small', {}, sub(item)) : null),
          hiddenKey ? h('span', { class: 'pill ' + (item[hiddenKey] ? 'ok' : 'off') }, item[hiddenKey] ? 'Visible' : 'Hidden') : null,
          h('button', { type: 'button', class: 'btn icon sm ghost', title: 'Move up', onclick: move(-1), disabled: i === 0 }, '↑'),
          h('button', { type: 'button', class: 'btn icon sm ghost', title: 'Move down', onclick: move(1), disabled: i === arr.length - 1 }, '↓'),
          h('button', { type: 'button', class: 'btn icon sm ghost', title: 'Duplicate', onclick: e => { e.stopPropagation(); const c = clone(item); delete c.__k; if (c.slug) c.slug += '-copy'; arr.splice(i + 1, 0, c); markDirty(); draw(); onChange && onChange(); } }, '⧉'),
          h('button', { type: 'button', class: 'btn icon sm danger', title: 'Delete', onclick: e => { e.stopPropagation(); if (confirm('Delete “' + (title(item) || 'this item') + '”? You can undo this from Account & history after saving.')) { arr.splice(i, 1); markDirty(); draw(); onChange && onChange(); } } }, '✕'));
        el.append(head);
        if (isOpen) {
          const b = h('div', { class: 'item-body' });
          body(item, b, () => { const t = $('.t', head); t.firstChild.textContent = title(item) || 'Untitled'; });
          el.append(b);
        }
        box.append(el);
      });
      if (!arr.length) box.append(h('div', { class: 'empty' }, 'Nothing here yet.'));
    };
    draw();
    const add = h('button', { type: 'button', class: 'btn', onclick: () => { const n = make(); n.__k = uid(); arr.push(n); open.add(n.__k); markDirty(); draw(); onChange && onChange(); box.lastChild.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }, '+ ' + addLabel);
    return h('div', {}, box, h('div', { class: 'row', style: 'margin-top:12px' }, add));
  }

  const card = (title, desc, ...kids) => h('section', { class: 'card' }, title ? h('h2', {}, title) : null, desc ? h('p', { class: 'desc' }, desc) : null, ...kids);
  const g2 = (...k) => h('div', { class: 'grid2' }, ...k);
  const help = html => h('div', { class: 'help', html });
  const siteLink = (path, label = 'View on site ↗') => h('a', { class: 'btn sm', href: src(path), target: '_blank', rel: 'noopener' }, label);

  /* ---------------- views ---------------- */
  const VIEWS = [
    ['Overview', [['dashboard', 'Dashboard', '◎'], ['leads', 'Quote requests', '✉'], ['availability', 'Availability', '▦']]],
    ['Website', [['home', 'Home page & sections', '⌂'], ['services', 'Services & pricing', '$'], ['gallery', 'Gallery', '▣'], ['reviews', 'Reviews', '★'], ['faq', 'FAQs', '?'], ['team', 'Team', '☺'], ['pages', 'Pages', '▤'], ['journal', 'Journal / blog', '✎']]],
    ['Settings', [['menu', 'Menu & navigation', '☰'], ['promo', 'Promotion banner', '✦'], ['booking', 'Booking button', '→'], ['brand', 'Logo, colours & fonts', '◐'], ['business', 'Business details', 'ℹ'], ['notify', 'Email notifications', '✆'], ['account', 'Account & history', '⚙']]],
  ];
  const TITLES = Object.fromEntries(VIEWS.flatMap(([, v]) => v.map(([k, t]) => [k, t])));

  const R = {};

  R.dashboard = v => {
    const c = S.content, L = S.leads;
    const newCount = L.filter(l => l.status === 'new').length;
    const upcoming = (c.booked || []).filter(d => d >= today()).sort();
    const thisMonth = L.filter(l => (l.created_at || '').slice(0, 7) === today().slice(0, 7)).length;
    v.append(h('div', { class: 'stats' },
      h('div', { class: 'stat' }, h('b', {}, newCount), h('span', {}, 'New quote requests')),
      h('div', { class: 'stat' }, h('b', {}, thisMonth), h('span', {}, 'Requests this month')),
      h('div', { class: 'stat' }, h('b', {}, upcoming.length), h('span', {}, 'Upcoming booked dates')),
      h('div', { class: 'stat' }, h('b', {}, (c.gallery || []).length), h('span', {}, 'Gallery photos'))));
    const recent = L.slice(0, 5);
    v.append(card('Latest quote requests', null,
      recent.length ? h('div', { class: 'items' }, recent.map(l => h('div', { class: 'item' }, h('div', { class: 'item-head', onclick: () => go('leads') },
        h('span', { class: 't' }, l.name, h('small', {}, (l.event_type || '') + ' · ' + fmtDate(l.event_date))), statusPill(l.status), h('small', { style: 'color:var(--faint)' }, fmtDT(l.created_at)))))) : h('p', { class: 'desc' }, 'No requests yet. They’ll appear here as soon as someone fills in the form on your Book page.'),
      h('div', { class: 'row', style: 'margin-top:12px' }, h('button', { class: 'btn', onclick: () => go('leads') }, 'All quote requests'))));
    const promoOn = c.promo.enabled && (!c.promo.start || c.promo.start <= today()) && (!c.promo.end || c.promo.end >= today());
    v.append(card('Quick actions', 'The things you’ll do most often.', h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: () => go('services') }, 'Edit prices'),
      h('button', { class: 'btn', onclick: () => go('gallery') }, 'Add photos'),
      h('button', { class: 'btn', onclick: () => go('availability') }, 'Mark a date booked'),
      h('button', { class: 'btn', onclick: () => go('promo') }, promoOn ? 'Promotion: live' : 'Start a promotion'),
      h('button', { class: 'btn', onclick: () => go('journal') }, 'Write a journal post'),
      siteLink('/', 'Open my website ↗'))));
    v.append(help('<b>How saving works:</b> make your changes, then press <b>Save changes</b> at the top. Your website updates straight away. Every save keeps a backup, so you can always go back under <b>Account &amp; history</b>.'));
  };

  const STATUSES = [['new', 'New'], ['contacted', 'Contacted'], ['quoted', 'Quoted'], ['booked', 'Booked'], ['lost', 'Not going ahead']];
  const statusPill = s => h('span', { class: 'pill ' + ({ new: 'warn', booked: 'ok', lost: 'off' }[s] || '') }, (STATUSES.find(x => x[0] === s) || [, s])[1]);

  R.leads = v => {
    let filter = 'all', q = '';
    v.append(h('p', { class: 'intro' }, 'Every request sent from the Book page lands here. Update the status as you go, add private notes, and reply by email or phone.'));
    const bar = h('div', { class: 'row', style: 'margin-bottom:12px' });
    const filters = h('div', { class: 'filters' });
    const search = h('input', { type: 'text', placeholder: 'Search name, email, venue…', style: 'border:1px solid var(--line2);border-radius:8px;padding:7px 10px;min-width:220px' });
    bar.append(filters, h('span', { class: 'spacer' }), search, h('a', { class: 'btn', href: 'api.php?a=leads_csv' }, 'Export to Excel (CSV)'));
    const list = h('div', { class: 'items' });
    v.append(bar, list);
    const draw = () => {
      filters.innerHTML = '';
      [['all', 'All'], ...STATUSES].forEach(([k, l]) => {
        const n = k === 'all' ? S.leads.length : S.leads.filter(x => x.status === k).length;
        filters.append(h('button', { class: filter === k ? 'on' : '', onclick: () => { filter = k; draw(); } }, `${l} (${n})`));
      });
      list.innerHTML = '';
      const rows = S.leads.filter(l => (filter === 'all' || l.status === filter) && (!q || JSON.stringify(l).toLowerCase().includes(q)));
      if (!rows.length) { list.append(h('div', { class: 'empty' }, S.leads.length ? 'No requests match.' : 'No quote requests yet.')); return; }
      rows.forEach(l => {
        const el = h('div', { class: 'item lead' });
        const head = h('div', { class: 'item-head', onclick: () => el.classList.toggle('open') }, h('span', { class: 'chev' }, '›'),
          h('span', { class: 't' }, l.name, h('small', {}, `${l.event_type || 'Event'} · ${fmtDate(l.event_date) || 'date TBC'}${l.guests ? ' · ' + l.guests + ' guests' : ''}`)),
          statusPill(l.status), h('small', { style: 'color:var(--faint);white-space:nowrap' }, fmtDT(l.created_at)));
        const st = h('select', {}, STATUSES.map(([k, t]) => h('option', { value: k, selected: l.status === k }, t)));
        const notes = h('textarea', { rows: 3, placeholder: 'Private notes (only you can see these)' }); notes.value = l.notes || '';
        const saveLead = async () => { const j = await api('lead', { id: l.id, status: st.value, notes: notes.value }); if (j.ok) { l.status = st.value; l.notes = notes.value; toast('Request updated'); draw(); renderSide(); } };
        const subj = encodeURIComponent('Your Tip & Sip quote for ' + (fmtDate(l.event_date) || 'your event'));
        el.append(head, h('div', { class: 'item-body' },
          h('dl', {}, h('dt', {}, 'Email'), h('dd', {}, h('a', { href: 'mailto:' + l.email + '?subject=' + subj }, l.email)),
            h('dt', {}, 'Phone'), h('dd', {}, l.phone ? h('a', { href: 'tel:' + l.phone }, l.phone) : '—'),
            h('dt', {}, 'Event date'), h('dd', {}, fmtDate(l.event_date) || '—'),
            h('dt', {}, 'Event type'), h('dd', {}, l.event_type || '—'),
            h('dt', {}, 'Guests'), h('dd', {}, l.guests || '—'),
            h('dt', {}, 'Venue / city'), h('dd', {}, l.venue || '—'),
            h('dt', {}, 'Interested in'), h('dd', {}, l.services || '—')),
          l.message ? h('div', { class: 'msg' }, l.message) : null,
          h('div', { class: 'grid2', style: 'margin-top:14px' }, field('Status', st), field('Notes', notes)),
          h('div', { class: 'row', style: 'margin-top:12px' },
            h('button', { class: 'btn primary', onclick: saveLead }, 'Update request'),
            h('a', { class: 'btn', href: 'mailto:' + l.email + '?subject=' + subj }, 'Reply by email'),
            l.phone ? h('a', { class: 'btn', href: 'sms:' + l.phone }, 'Text') : null,
            l.event_date ? h('button', { class: 'btn', onclick: () => { const b = S.content.booked; if (!b.includes(l.event_date)) { b.push(l.event_date); b.sort(); markDirty(); toast('Date marked as booked. Press Save changes to publish.'); } else toast('That date is already marked as booked.'); } }, 'Mark date booked') : null,
            h('span', { class: 'spacer' }),
            h('button', { class: 'btn danger', onclick: async () => { if (confirm('Delete this request permanently?')) { const j = await api('lead', { id: l.id, delete: true }); if (j.ok) { S.leads = S.leads.filter(x => x.id !== l.id); draw(); renderSide(); toast('Deleted'); } } } }, 'Delete'))));
        list.append(el);
      });
    };
    search.addEventListener('input', () => { q = search.value.trim().toLowerCase(); draw(); });
    draw();
  };

  R.availability = v => {
    const c = S.content; c.booked = c.booked || [];
    v.append(h('p', { class: 'intro' }, 'Tap a day to mark it booked (tap again to free it). Booked dates show on your Book page, and anyone choosing one of them sees a friendly heads-up.'));
    const d0 = S.cal || new Date(); S.cal = new Date(d0.getFullYear(), d0.getMonth(), 1);
    const leadDates = new Set(S.leads.filter(l => l.status !== 'lost').map(l => l.event_date));
    const box = h('div', { class: 'cal' });
    const listBox = h('div');
    const draw = () => {
      const y = S.cal.getFullYear(), m = S.cal.getMonth();
      const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
      box.innerHTML = '';
      box.append(h('div', { class: 'cal-head' },
        h('button', { class: 'btn sm', onclick: () => { S.cal = new Date(y, m - 1, 1); draw(); } }, '← Prev'),
        h('b', {}, S.cal.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })),
        h('button', { class: 'btn sm', onclick: () => { S.cal = new Date(y, m + 1, 1); draw(); } }, 'Next →')));
      const grid = h('div', { class: 'cal-grid' }, ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => h('div', { class: 'dow' }, d)));
      for (let i = 0; i < first; i++) grid.append(h('div'));
      for (let d = 1; d <= days; d++) {
        const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const booked = c.booked.includes(iso);
        grid.append(h('button', { type: 'button', class: [booked && 'booked', iso < today() && 'past', iso === today() && 'today', leadDates.has(iso) && 'lead'].filter(Boolean).join(' '), title: leadDates.has(iso) ? 'Someone requested a quote for this date' : '', onclick: () => {
          const i = c.booked.indexOf(iso); i >= 0 ? c.booked.splice(i, 1) : c.booked.push(iso); c.booked.sort(); markDirty(); draw();
        } }, d));
      }
      box.append(grid, h('div', { class: 'legend' }, h('span', {}, h('i', { style: 'background:var(--navy)' }), 'Booked'), h('span', {}, h('i', { style: 'background:var(--brass2);border-radius:50%' }), 'Has a quote request')));
      const up = c.booked.filter(x => x >= today());
      listBox.innerHTML = '';
      listBox.append(card('Upcoming booked dates', up.length ? null : 'None yet.', up.length ? h('div', { class: 'row' }, up.map(x => h('span', { class: 'pill' }, fmtDate(x)))) : null));
    };
    draw();
    v.append(card('Calendar', null, box), listBox, h('div', { class: 'row' }, siteLink('/book', 'See it on the Book page ↗')));
  };

  R.home = v => {
    const c = S.content, hm = c.home, sec = c.sections;
    v.append(card('Top of the home page', 'The first thing visitors see. Put a word between *stars* to colour it gold.',
      g2(text(hm, 'eyebrow', 'Small line above the headline'), text(hm, 'headline', 'Headline', 'Example: Raise a glass to *unforgettable* celebrations.'),
        area(hm, 'lead', 'Intro paragraph', null, { cls: 'full', rows: 3 }),
        image(hm, 'heroImage', 'Main photo', 'Wide photos work best.'), image(hm, 'heroInset', 'Small overlapping photo'))));
    v.append(card('Introduction', null, g2(area(hm, 'statement', 'Short story about you', null, { rows: 4 }), image(hm, 'statementImage', 'Photo beside it'))));
    v.append(card('“The details” section', null, g2(text(hm, 'detailsTitle', 'Title'), area(hm, 'detailsText', 'Paragraph'))));
    v.append(card('Closing banner (bottom of every page)', null, g2(text(hm, 'footerLabel', 'Small line'), text(hm, 'footerTitle', 'Big line'))));
    const labels = { logoAnimation: 'Logo animation (on scroll)', statement: 'Introduction', services: 'Service tiles', menu: 'Starting-prices menu', details: '“The details”', team: 'Team (only if you’ve added people)', reviews: 'Reviews', gallery: 'Gallery preview', journal: 'Latest journal posts (if any)', footerCta: 'Closing banner on every page' };
    v.append(card('Show or hide sections', 'Turn sections off for a quiet season, then back on with one tap. Remember to save.',
      h('div', { style: 'display:grid;gap:12px' }, Object.keys(labels).map(k => toggle(sec, k, labels[k]))), h('div', { class: 'row', style: 'margin-top:14px' }, siteLink('/'))));
  };

  const ART = [['/img/art/beer.webp', 'Beer (logo art)'], ['/img/art/wine.webp', 'Wine (logo art)'], ['/img/art/margarita.webp', 'Margarita (logo art)'], ['/img/art/booth-navy.webp', 'Photo booth (logo art)'], ['', 'None']];
  R.services = v => {
    const c = S.content;
    v.append(help('Each service has its own section on the <b>Services</b> page and a tab on the <b>Pricing</b> page. Add packages inside a service to show priced options. Give a package a <b>highlight tag</b> (for example “Most popular”) to make it stand out.'));
    v.append(listEditor(c.services, {
      title: s => s.name, sub: s => s.from, thumb: s => s.image, hiddenKey: 'show', addLabel: 'Add a service or seasonal offer',
      make: () => ({ id: 'service-' + uid(), show: true, name: 'New service', tabName: '', title: '', from: 'From $', image: '', imageAlt: '', art: '', description: '', terms: '', note: '', specs: [], packages: [] }),
      body: (s, b, retitle) => {
        b.append(h('div', { class: 'row', style: 'margin-top:12px' }, toggle(s, 'show', 'Show on website'), siteLink('/services#' + s.id), siteLink('/pricing#' + s.id, 'View pricing ↗')));
        b.append(g2(text(s, 'name', 'Name', null, { onInput: retitle }), text(s, 'from', 'Starting price label', 'Example: From $1,250'),
          text(s, 'tabName', 'Short name (tabs & form)', 'Leave empty to use the name.'), text(s, 'title', 'Full title (Services page)'),
          area(s, 'description', 'Description', null, { cls: 'full' }), text(s, 'terms', 'Terms line', 'Example: Minimum 4 hours of service…'), text(s, 'note', 'Small note under packages'),
          image(s, 'image', 'Photo'), select(s, 'art', 'Decorative artwork', ART.concat(s.art && !ART.some(a => a[0] === s.art) ? [[s.art, 'Custom']] : []))));
        const specs = h('div', { class: 'sub' }, h('b', {}, 'Quick facts (Services page)'), listEditor(s.specs = s.specs || [], {
          title: x => x.label + ': ' + x.value, addLabel: 'Add a fact', make: () => ({ label: 'Label', value: 'Value' }),
          body: (x, bb, rt) => bb.append(g2(text(x, 'label', 'Label', null, { onInput: rt }), text(x, 'value', 'Value', null, { onInput: rt }))) }));
        const pk = h('div', { class: 'sub' }, h('b', {}, 'Packages & prices'), listEditor(s.packages = s.packages || [], {
          title: p => `${p.label} — ${p.title}`, sub: p => p.price + (p.per || '') + (p.tag ? ' · ' + p.tag : ''), addLabel: 'Add a package',
          make: () => ({ label: 'Package', title: 'New package', price: '$', per: '', meta: '', tag: '', items: [] }),
          body: (p, bb, rt) => bb.append(g2(text(p, 'label', 'Label', 'Example: Package one, Gold', { onInput: rt }), text(p, 'title', 'Title', null, { onInput: rt }),
            text(p, 'price', 'Price', 'Example: $1,475', { onInput: rt }), text(p, 'per', 'Price suffix', 'Example: /hr (optional)'),
            text(p, 'meta', 'Small detail under price', 'Example: 4 hr service minimum'), text(p, 'tag', 'Highlight tag (optional)', 'Example: Most popular'),
            lines(p, 'items', 'What’s included', 'One item per line.', { cls: 'full', rows: 8 }))) }));
        b.append(specs, pk);
      } }));
  };

  R.gallery = v => {
    const c = S.content, G = c.gallery;
    const known = { trailer: 'Trailer bar', portable: 'Portable bars', booth: 'Photo booth', cocktails: 'Cocktails', wedding: 'Weddings' };
    v.append(h('p', { class: 'intro' }, 'Drag photos to reorder (or use the arrows). The first five also appear on your home page. Tick categories so visitors can filter.'));
    const drop = h('div', { class: 'drop' }, 'Drop photos here, or ', h('button', { class: 'btn sm', onclick: async () => addFiles(await pickFiles(true)) }, 'Choose photos'), h('div', { style: 'font-size:12px;margin-top:6px' }, 'Large photos are resized automatically.'));
    const grid = h('div', { class: 'ggrid' });
    const addFiles = async files => {
      for (const [i, f] of files.entries()) { toast(`Uploading ${i + 1} of ${files.length}…`); const u = await uploadFile(f); if (u) { G.unshift({ src: u, caption: '', cats: '' }); markDirty(); draw(); } }
      if (files.length) toast('Photos added. Add captions, then Save changes.');
    };
    ['dragover', 'dragenter'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', e => addFiles([...e.dataTransfer.files].filter(f => f.type.startsWith('image/'))));
    let dragI = -1;
    const draw = () => {
      grid.innerHTML = '';
      G.forEach((g, i) => {
        const cats = new Set((g.cats || '').split(/[\s,]+/).filter(Boolean));
        const cap = h('textarea', { placeholder: 'Caption (also used for accessibility)' }); cap.value = g.caption || '';
        cap.addEventListener('input', () => { g.caption = cap.value; markDirty(); });
        const catBox = h('div', { class: 'gcats' }, Object.entries(known).map(([k, l]) => {
          const cb = h('input', { type: 'checkbox' }); cb.checked = cats.has(k);
          cb.addEventListener('change', () => { cb.checked ? cats.add(k) : cats.delete(k); g.cats = [...cats].join(' '); markDirty(); });
          return h('label', {}, cb, h('span', {}, l));
        }));
        const move = d => () => { const j = i + d; if (j < 0 || j >= G.length) return; [G[i], G[j]] = [G[j], G[i]]; markDirty(); draw(); };
        const el = h('div', { class: 'gcard', draggable: 'true' },
          h('div', { class: 'gimg', style: `background-image:url("${src(g.src)}")` }, h('span', { class: 'gnum' }, i + 1)),
          h('div', { class: 'gb' }, cap, catBox, h('div', { class: 'row' },
            h('span', {}, h('button', { class: 'btn icon sm ghost', onclick: move(-1), title: 'Earlier' }, '←'), h('button', { class: 'btn icon sm ghost', onclick: move(1), title: 'Later' }, '→')),
            h('button', { class: 'btn icon sm danger', title: 'Remove', onclick: () => { if (confirm('Remove this photo from the gallery?')) { G.splice(i, 1); markDirty(); draw(); } } }, '✕'))));
        el.addEventListener('dragstart', e => { dragI = i; el.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; });
        el.addEventListener('dragend', () => { el.classList.remove('drag'); dragI = -1; });
        el.addEventListener('dragover', e => { if (dragI < 0) return; e.preventDefault(); el.classList.add('over'); });
        el.addEventListener('dragleave', () => el.classList.remove('over'));
        el.addEventListener('drop', e => { e.preventDefault(); el.classList.remove('over'); if (dragI < 0 || dragI === i) return; const [m] = G.splice(dragI, 1); G.splice(i, 0, m); markDirty(); draw(); });
        grid.append(el);
      });
    };
    draw();
    v.append(drop, grid, h('div', { class: 'row', style: 'margin-top:14px' }, siteLink('/gallery')));
  };

  R.reviews = v => {
    v.append(h('p', { class: 'intro' }, 'Reviews appear on the home page, the Reviews page and the Pricing page. Copy new ones from Google and paste them here.'));
    v.append(listEditor(S.content.reviews, {
      title: r => r.name, sub: r => r.kind + ' · ' + r.date, thumb: r => r.avatar, hiddenKey: 'show', addLabel: 'Add a review',
      make: () => ({ name: 'Name', avatar: '', kind: 'Wedding', date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }), text: '', show: true }),
      body: (r, b, rt) => b.append(h('div', { class: 'row', style: 'margin-top:12px' }, toggle(r, 'show', 'Show on website')),
        g2(text(r, 'name', 'Name', null, { onInput: rt }), image(r, 'avatar', 'Profile photo (optional)', 'Leave empty to show initials.', { max: 300 }),
          text(r, 'kind', 'Event', 'Example: Wedding · Leavenworth'), text(r, 'date', 'Date', 'Example: October 3, 2025'),
          area(r, 'text', 'Review', null, { cls: 'full', rows: 5 }))) }));
    v.append(h('div', { class: 'row', style: 'margin-top:14px' }, siteLink('/reviews')));
  };

  R.faq = v => {
    v.append(listEditor(S.content.faq, {
      title: f => f.q, addLabel: 'Add a question', make: () => ({ q: 'New question?', a: '' }),
      body: (f, b, rt) => b.append(text(f, 'q', 'Question', null, { onInput: rt, max: 300 }), md(f, 'a', 'Answer', 'Use **bold** for emphasis and “- ” for bullet points.', { rows: 6 })) }));
    v.append(h('div', { class: 'row', style: 'margin-top:14px' }, siteLink('/faq')));
  };

  R.team = v => {
    v.append(h('p', { class: 'intro' }, 'Add the people behind the bar. The team section appears on the home page once at least one person is visible (you can also hide it under Home page & sections).'));
    v.append(listEditor(S.content.team = S.content.team || [], {
      title: m => m.name, sub: m => m.role, thumb: m => m.photo, hiddenKey: 'show', addLabel: 'Add a team member',
      make: () => ({ name: 'Name', role: '', photo: '', bio: '', show: true }),
      body: (m, b, rt) => b.append(h('div', { class: 'row', style: 'margin-top:12px' }, toggle(m, 'show', 'Show on website')),
        g2(text(m, 'name', 'Name', null, { onInput: rt }), text(m, 'role', 'Role', 'Example: Owner & lead bartender'), image(m, 'photo', 'Photo', 'Portrait photos look best.'), area(m, 'bio', 'Short bio', null, { rows: 4 }))) }));
  };

  const TEMPLATES = [['standard', 'Standard: title, photo and text'], ['feature', 'Feature: full-screen photo with title on top'], ['packages', 'Packages: text plus your service tiles']];
  R.pages = v => {
    v.append(help('Create new pages such as <b>Wedding Packages</b> or <b>Corporate Events</b>. Each page gets its own address (for example <span class="kbd">/wedding-packages</span>). To show it in the menu, use <b>Add to menu</b> and save.'));
    v.append(listEditor(S.content.pages = S.content.pages || [], {
      title: p => p.title, sub: p => '/' + (p.slug || slugify(p.title)), thumb: p => p.image, hiddenKey: 'show', addLabel: 'Create a page',
      make: () => ({ title: 'New page', slug: '', template: 'standard', eyebrow: '', intro: '', image: '', body: '', services: '', show: true }),
      body: (p, b, rt) => {
        const slugIn = text(p, 'slug', 'Web address', 'Lowercase words with dashes. Leave empty to create it from the title.');
        b.append(h('div', { class: 'row', style: 'margin-top:12px' }, toggle(p, 'show', 'Published'), siteLink('/' + (p.slug || slugify(p.title)), 'View page ↗'),
          h('button', { class: 'btn sm', onclick: () => { const url = '/' + (p.slug || slugify(p.title)); if (!S.content.nav.some(n => n.url === url)) { S.content.nav.push({ label: p.title, url, show: true }); markDirty(); toast('Added to the menu. Press Save changes.'); } else toast('Already in the menu.'); } }, 'Add to menu')));
        b.append(g2(text(p, 'title', 'Title', 'Put a word in *stars* to colour it gold.', { onInput: x => { rt(); } }), slugIn,
          select(p, 'template', 'Template', TEMPLATES, null, () => render()), text(p, 'eyebrow', 'Small line above the title'),
          area(p, 'intro', 'Introduction', null, { rows: 3 }), image(p, 'image', 'Main photo')));
        if (p.template === 'packages') b.append(field('Services to show', h('div', { class: 'row' }, S.content.services.map(s => {
          const ids = new Set((p.services || '').split(',').filter(Boolean)); const cb = h('input', { type: 'checkbox' }); cb.checked = !ids.size || ids.has(s.id);
          cb.addEventListener('change', () => { const all = new Set((p.services || S.content.services.map(x => x.id).join(',')).split(',').filter(Boolean)); cb.checked ? all.add(s.id) : all.delete(s.id); p.services = [...all].join(','); markDirty(); });
          return h('label', { class: 'toggle' }, cb, h('i'), s.name);
        })), 'Untick any service you don’t want on this page.'));
        b.append(md(p, 'body', 'Page text', null, { rows: 12 }));
      } }));
  };

  R.journal = v => {
    v.append(help('Write updates, event recaps and tips. Published posts appear at <span class="kbd">/journal</span> and the latest three show on the home page. Add <b>Journal</b> to your menu under <b>Menu &amp; navigation</b>.'));
    v.append(listEditor(S.content.posts = S.content.posts || [], {
      title: p => p.title, sub: p => (p.published ? 'Published · ' : 'Draft · ') + fmtDate(p.date), thumb: p => p.image, hiddenKey: 'published', addLabel: 'Write a post',
      make: () => ({ title: 'New post', slug: '', date: today(), image: '', excerpt: '', body: '', published: false }),
      body: (p, b, rt) => {
        b.append(h('div', { class: 'row', style: 'margin-top:12px' }, toggle(p, 'published', 'Published'), siteLink('/journal/' + (p.slug || slugify(p.title)), 'View post ↗')));
        b.append(g2(text(p, 'title', 'Title', null, { onInput: rt }), text(p, 'slug', 'Web address', 'Leave empty to create it from the title.'),
          text(p, 'date', 'Date', 'Posts dated in the future stay hidden until that day.', { type: 'date' }), image(p, 'image', 'Cover photo'),
          area(p, 'excerpt', 'Short summary', 'Shown on the journal list.', { cls: 'full', rows: 2 })), md(p, 'body', 'Post', null, { rows: 14 }));
      } }));
  };

  R.menu = v => {
    const c = S.content;
    const pages = [['/services', 'Services'], ['/pricing', 'Pricing'], ['/gallery', 'Gallery'], ['/reviews', 'Reviews'], ['/faq', 'FAQ'], ['/journal', 'Journal'], ['/book', 'Book page'],
      ...c.pages.map(p => ['/' + (p.slug || slugify(p.title)), p.title + ' (your page)'])];
    v.append(h('p', { class: 'intro' }, 'Rename, reorder, hide or add links in the top menu and footer. “Home” and the booking button are always included.'));
    v.append(listEditor(c.nav, {
      title: n => n.label, sub: n => n.url, hiddenKey: 'show', addLabel: 'Add a link', make: () => ({ label: 'New link', url: '/', show: true }),
      body: (n, b, rt) => {
        const urlField = text(n, 'url', 'Link address', 'A page on your site (like /gallery) or a full web address.');
        const pick = h('select', {}, h('option', { value: '' }, 'Choose one of your pages…'), pages.map(([u, l]) => h('option', { value: u }, l)));
        pick.addEventListener('change', () => { if (!pick.value) return; n.url = pick.value; $('input', urlField).value = pick.value; markDirty(); rt(); });
        b.append(h('div', { class: 'row', style: 'margin-top:12px' }, toggle(n, 'show', 'Show in menu')), g2(text(n, 'label', 'Label', null, { onInput: rt }), field('Quick pick', pick), h('div', { class: 'full' }, urlField)));
      } }));
  };

  R.promo = v => {
    const p = S.content.promo;
    const pv = h('div', { class: 'promo-pv' });
    const status = h('span', { class: 'pill' });
    const paint = () => {
      pv.innerHTML = ''; pv.append(p.text || 'Your announcement', p.linkText ? h('a', {}, p.linkText) : '');
      const live = p.enabled && p.text && (!p.start || p.start <= today()) && (!p.end || p.end >= today());
      status.className = 'pill ' + (live ? 'ok' : p.enabled ? 'warn' : 'off');
      status.textContent = live ? 'Live now' : !p.enabled ? 'Off' : p.start > today() ? 'Scheduled from ' + fmtDate(p.start) : p.end && p.end < today() ? 'Ended ' + fmtDate(p.end) : 'Add a message';
    };
    const on = fn => (...a) => { fn && fn(...a); paint(); };
    v.append(card('Promotion banner', 'A slim announcement across the top of every page. Set dates and it switches on and off by itself.',
      h('div', { class: 'row', style: 'margin-bottom:14px' }, toggle(p, 'enabled', 'Banner on', on()), status),
      g2(text(p, 'text', 'Message', 'Example: Book a summer wedding before March 1 and save 10%', { cls: 'full', onInput: on() }),
        text(p, 'linkText', 'Link text (optional)', 'Example: Claim the offer', { onInput: on() }), text(p, 'linkUrl', 'Link goes to', 'Example: /book'),
        text(p, 'start', 'Start date (optional)', null, { type: 'date', onInput: on() }), text(p, 'end', 'End date (optional)', null, { type: 'date', onInput: on() })),
      h('div', { style: 'margin-top:16px' }, h('div', { class: 'field' }, h('span', {}, 'Preview'), pv))));
    paint();
  };

  R.booking = v => {
    const b = S.content.booking;
    v.append(card('Booking button', 'The main call-to-action button shown across the site.',
      g2(text(b, 'buttonText', 'Button text', 'Example: Reserve your date'), text(b, 'headerButtonText', 'Short text for the top menu', 'Example: Reserve'),
        text(b, 'url', 'Send people to an outside booking site (optional)', 'Leave empty to use your own Book page with the quote form. Paste a full link (https://…) to use another booking system.', { cls: 'full', placeholder: 'https://' }))));
  };

  const PRESETS = [['Midnight Luxe', { paper: '#f5f1e8', ink: '#121b2d', accent: '#94763f', night: '#0d1525' }], ['Ocean Fresh', { paper: '#f3f6f6', ink: '#10283a', accent: '#1f7a7a', night: '#0b2233' }],
    ['Blush & Gold', { paper: '#faf3ef', ink: '#2b1d1f', accent: '#b07d52', night: '#2a1a1d' }], ['Sage Garden', { paper: '#f3f4ee', ink: '#1f2a22', accent: '#7a8a5c', night: '#18211b' }]];
  R.brand = v => {
    const c = S.content, t = c.theme, L = c.logo;
    v.append(card('Logo', 'Upload PNG or WebP files with a transparent background for the cleanest look.', g2(
      image(L, 'light', 'Logo on light background', 'Shown in the top menu.', { contain: true, alpha: true, max: 900, removable: false }),
      image(L, 'dark', 'Logo on dark background', 'Shown in dark mode and the mobile menu.', { contain: true, dark: true, alpha: true, max: 900, removable: false }),
      image(L, 'footer', 'Footer logo', 'Shown on the dark footer.', { contain: true, dark: true, alpha: true, max: 1200, removable: false }))),
      help('The scrolling logo animation on the home page is made from the original artwork. If you change your logo, you can turn that animation off under <b>Home page &amp; sections</b>.'));
    const pv = h('div', { class: 'preview' });
    const paint = () => {
      const hf = t.headingFont, bf = t.bodyFont;
      const link = $('#pvfonts') || document.head.appendChild(h('link', { id: 'pvfonts', rel: 'stylesheet' }));
      link.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(hf) + ':wght@300;400&family=' + encodeURIComponent(bf) + ':wght@300;400&display=swap';
      pv.innerHTML = '';
      pv.append(h('div', { class: 'pv', style: `background:${t.paper};color:${t.ink};font-family:'${bf}',sans-serif` },
        h('div', { class: 'eb', style: `color:${t.accent}` }, 'Mobile bar & event services'),
        h('h3', { style: `font-family:'${hf}',serif` }, 'Raise a glass to ', h('span', { style: `color:${t.accent}` }, 'unforgettable'), ' celebrations.'),
        h('p', { style: 'font-size:13px;opacity:.75;max-width:40ch' }, 'A vintage horse trailer bar, two portable bars, certified bartenders and a photo booth.'),
        h('span', { class: 'bt', style: `background:${t.ink};color:${t.paper}` }, 'Reserve your date')),
        h('div', { class: 'pv', style: `background:${t.night};color:#f3eee4;font-family:'${bf}',sans-serif;padding:18px 26px` }, h('span', { style: `font-family:'${hf}',serif;font-size:22px` }, 'Starting prices'), h('span', { style: `float:right;color:${t.accent}` }, '$1,250')));
    };
    const colors = h('div', { class: 'grid2' }, color(t, 'paper', 'Background', paint), color(t, 'ink', 'Text', paint), color(t, 'accent', 'Accent (gold)', paint), color(t, 'night', 'Dark sections', paint));
    v.append(card('Colours', 'Pick a ready-made palette or set your own.',
      h('div', { class: 'swatches', style: 'margin-bottom:14px' }, PRESETS.map(([n, p]) => h('button', { type: 'button', class: 'swatch', onclick: () => { Object.assign(t, p); markDirty(); render(); } },
        h('i', {}, [p.paper, p.ink, p.accent, p.night].map(x => h('s', { style: 'background:' + x }))), n))),
      colors));
    v.append(card('Fonts', null, g2(
      select(t, 'headingFont', 'Headings', Object.keys(S.fonts.heading), null, paint),
      select(t, 'bodyFont', 'Body text', Object.keys(S.fonts.body), null, paint))));
    v.append(card('Preview', null, pv));
    paint();
  };

  R.business = v => {
    const b = S.content.business;
    v.append(card('Business details', 'Used in the header, footer, contact sections and the Book page.', g2(
      text(b, 'name', 'Business name'), text(b, 'email', 'Email', null, { type: 'email' }),
      text(b, 'phoneDisplay', 'Phone (as shown)', 'Example: (509) 393-4914'), text(b, 'phone', 'Phone (for tap-to-call)', 'Digits with country code, e.g. +15093934914'),
      text(b, 'city', 'Based in'), text(b, 'area', 'Service area'),
      area(b, 'footerText', 'Footer description', null, { cls: 'full', rows: 2 }))));
    v.append(card('Social media', 'Leave a box empty to hide that link.', g2(
      text(b, 'instagram', 'Instagram link', null, { type: 'url' }), text(b, 'facebook', 'Facebook link', null, { type: 'url' }), text(b, 'tiktok', 'TikTok link', null, { type: 'url' }))));
  };

  R.notify = v => {
    const n = S.content.notify;
    const res = h('span', { class: 'status' });
    v.append(card('Email notifications', 'Get an email every time someone sends a quote request. You can reply straight to that email to answer them.',
      h('div', { style: 'margin-bottom:14px' }, toggle(n, 'enabled', 'Send me an email for each new request')),
      text(n, 'emails', 'Send to', 'Separate several addresses with commas.'),
      h('div', { class: 'row', style: 'margin-top:14px' }, h('button', { class: 'btn', onclick: async () => {
        res.textContent = 'Sending…'; const j = await api('test_email', { emails: n.emails }, { quiet: true });
        res.textContent = j.ok ? 'Test sent. Check your inbox (and spam folder).' : (j.error || 'Could not send.'); res.className = 'status ' + (j.ok ? 'ok' : 'dirty');
      } }, 'Send a test email'), res)),
      help('Every request is also saved under <b>Quote requests</b>, so nothing is lost even if an email lands in spam.'));
  };

  R.account = v => {
    const cur = h('input', { type: 'password', autocomplete: 'current-password' }), nw = h('input', { type: 'password', autocomplete: 'new-password' }), nw2 = h('input', { type: 'password', autocomplete: 'new-password' });
    v.append(card('Change password', null, h('div', { class: 'grid3' }, field('Current password', cur), field('New password', nw, 'At least 10 characters.'), field('Repeat new password', nw2)),
      h('div', { class: 'row', style: 'margin-top:14px' }, h('button', { class: 'btn primary', onclick: async () => {
        if (nw.value !== nw2.value) return toast('The new passwords don’t match.', true);
        const j = await api('password', { current: cur.value, new: nw.value }); if (j.ok) { cur.value = nw.value = nw2.value = ''; toast('Password changed'); }
      } }, 'Change password'))));
    v.append(card('Download your website', 'One zip with your complete website: all pages, your content and settings, every photo and every quote request. Keep it as a backup, or use it to move your site to any hosting you choose.',
      h('div', { class: 'row' }, h('a', { class: 'btn primary', href: 'api.php?a=backup' }, 'Download full backup'), h('a', { class: 'btn', href: 'api.php?a=leads_csv' }, 'Quote requests only (Excel)'))));
    const hist = h('div', { class: 'items' }, h('p', { class: 'desc' }, 'Loading…'));
    v.append(card('Version history', 'Every save keeps the previous version. Restore one if something goes wrong.', hist));
    api('revisions').then(j => {
      hist.innerHTML = '';
      if (!j.ok || !j.revisions.length) { hist.append(h('p', { class: 'desc' }, 'No earlier versions yet.')); return; }
      j.revisions.forEach(r => hist.append(h('div', { class: 'item' }, h('div', { class: 'item-head' }, h('span', { class: 't' }, fmtDT(r.created_at), h('small', {}, r.note ? 'saved from ' + (TITLES[r.note] || r.note) : '')),
        h('button', { class: 'btn sm', onclick: async () => {
          if (S.dirty && !confirm('You have unsaved changes that will be lost. Continue?')) return;
          if (!confirm('Restore the website to this version? Your current version is kept in the history too.')) return;
          const k = await api('restore', { id: r.id }); if (k.ok) { S.content = k.content; S.dirty = false; toast('Restored'); render(); }
        } }, 'Restore')))));
    });
  };

  /* ---------------- shell ---------------- */
  function go(view) { S.view = view; try { history.replaceState(null, '', '#' + view); } catch (e) {} document.body.classList.remove('nav-open'); render(); scrollTo(0, 0); }

  function renderSide() {
    const side = $('.side'); if (!side) return;
    const newCount = S.leads.filter(l => l.status === 'new').length;
    side.innerHTML = '';
    side.append(h('div', { class: 'side-brand' }, h('img', { src: src(S.content.logo.dark || S.content.logo.light), alt: '' }), h('div', {}, h('b', {}, 'Tip & Sip CRM'), h('small', {}, 'Manage your website'))));
    VIEWS.forEach(([group, items]) => {
      side.append(h('h6', {}, group));
      items.forEach(([k, t, ico]) => side.append(h('a', { href: '#' + k, class: S.view === k ? 'on' : '', onclick: e => { e.preventDefault(); go(k); } },
        h('span', { class: 'ico' }, ico), t, k === 'leads' && newCount ? h('span', { class: 'badge' }, newCount) : null)));
    });
    side.append(h('div', { class: 'side-foot' }, h('a', { href: src('/'), target: '_blank', rel: 'noopener' }, 'Open website ↗'),
      h('a', { href: '#', onclick: async e => { e.preventDefault(); if (S.dirty && !confirm('You have unsaved changes. Sign out anyway?')) return; S.dirty = false; await api('logout', {}); location.reload(); } }, 'Sign out')));
  }

  function render() {
    if (!S.content) return;
    if (!$('.shell')) {
      app.className = '';
      app.innerHTML = '';
      app.append(h('div', { class: 'shell' }, h('aside', { class: 'side' }), h('div', { class: 'main' },
        h('div', { class: 'top' }, h('button', { class: 'burger', 'aria-label': 'Menu', onclick: () => document.body.classList.toggle('nav-open') }, '☰'), h('h1'), h('span', { class: 'status' }),
          h('a', { class: 'btn hide-sm', href: src('/'), target: '_blank', rel: 'noopener' }, 'View site ↗'),
          h('button', { class: 'btn primary', id: 'saveBtn', onclick: save, disabled: true }, 'Save changes')),
        h('div', { class: 'view' }))));
      document.addEventListener('click', e => { if (document.body.classList.contains('nav-open') && !e.target.closest('.side') && !e.target.closest('.burger')) document.body.classList.remove('nav-open'); });
    }
    renderSide();
    $('.top h1').textContent = TITLES[S.view] || '';
    const v = $('.view'); v.innerHTML = '';
    (R[S.view] || R.dashboard)(v);
    updateStatus();
  }

  function renderLogin(msg) {
    app.className = ''; app.innerHTML = '';
    const email = h('input', { type: 'email', autocomplete: 'username', required: true }), pw = h('input', { type: 'password', autocomplete: 'current-password', required: true });
    const err = h('p', { style: 'color:var(--err);font-size:13px;min-height:20px;margin:4px 0 8px' }, msg || '');
    const btn = h('button', { class: 'btn primary', type: 'submit' }, 'Sign in');
    const form = h('form', { class: 'login-card' }, h('img', { src: src('/img/logo-light-sm.png'), alt: 'Tip & Sip' }), h('h1', {}, 'Welcome back'), h('p', { class: 'sub' }, 'Sign in to manage your website'),
      field('Email', email), field('Password', pw), err, btn);
    form.addEventListener('submit', async e => {
      e.preventDefault(); btn.disabled = true; btn.textContent = 'Signing in…';
      const j = await api('login', { email: email.value, password: pw.value }, { quiet: true });
      btn.disabled = false; btn.textContent = 'Sign in';
      if (!j.ok) { err.textContent = j.error || 'Could not sign in.'; return; }
      S.csrf = j.csrf; await boot();
    });
    app.append(h('div', { class: 'login' }, form)); email.focus();
  }

  async function boot() {
    const me = await api('me', undefined, { quiet: true });
    S.csrf = me.csrf || ''; S.siteUrl = (me.siteUrl || '').replace(/\/$/, '');
    if (!me.admin) return renderLogin();
    const [c, l] = await Promise.all([api('content'), api('leads')]);
    if (!c.ok) return;
    S.content = c.content; S.fonts = c.fonts; S.siteUrl = (c.siteUrl || '').replace(/\/$/, ''); S.updated = c.updated; S.today = c.today; S.leads = l.ok ? l.leads : [];
    const hash = location.hash.slice(1); if (TITLES[hash]) S.view = hash;
    render();
  }
  boot();
})();
