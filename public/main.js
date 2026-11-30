(() => {
  const EMAIL = 'Tipandsipbarservices@outlook.com';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1000px)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Theme (light default, dark optional) ---------- */
  const root = document.documentElement, themeBtn = $('.theme');
  const setTheme = t => {
    root.dataset.theme = t;
    try { localStorage.setItem('theme', t); } catch (e) {}
    themeBtn && themeBtn.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    const m = $('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#0a1428' : '#fbf9f4';
  };
  setTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');
  themeBtn && themeBtn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    if (document.startViewTransition && !reduce) document.startViewTransition(() => setTheme(next));
    else setTheme(next);
  });

  /* ---------- Packages (pricing page) ---------- */
  const T = 'Beer, wine & champagne pour service';
  const O = ['Menu guidance & alcohol ordering guide', 'General & liquor liability insurance'];
  const B = ['Photo booth', 'Set up & tear down'];
  const R = 'Photos received by email & text';
  const S = 'Saturday: 3 hr minimum · Sun–Fri: 2 hr minimum';
  const G = [
    { id: 'trailer', l: 'Horse trailer bar', t: 'Vintage horse trailer bar',
      d: 'Our show-stopping vintage horse trailer brings charm, character and cocktails to any celebration, fully staffed by licensed bartenders.',
      m: 'Minimum 4 hours of service. Up to 125 guests included, then $2 per guest per service hour.',
      n: 'Host provides the alcohol. Add-ons and additional hours available on request.',
      p: [
        ['Package one', 'Beer, wine & champagne pour service', '$1,250', '4 hr service minimum', ['2 hr setup & 1 hr breakdown', ...O, '2 licensed bartenders', T, '2 tap keg system', 'Bottled water', '9, 12 & 16 oz compostable drinkware', 'Ice for chilling & serving', 'Festive lighting', 'Décor']],
        ['Package two', 'Beer, wine & signature cocktails', '$1,475', '4 hr service minimum', ['2 hr setup & 1 hr breakdown', ...O, '2 licensed bartenders', 'Bar supplies', 'Beer & wine pour service', '2 signature cocktails', 'Fresh squeezed juices for signature cocktails', 'Mixers for signature cocktails', '1 specialty mocktail (if desired)', '2 tap keg system', 'Bottled water', 'Fresh & dehydrated garnishes', '9, 12 & 16 oz compostable drinkware', 'Cocktail straws', 'Napkins', 'Ice for chilling & serving', 'Festive lighting', 'Décor']]
      ] },
    { id: 'standalone', l: 'Portable bar', t: 'Portable bars',
      d: 'Sleek, stylish and customizable bars in black or white, designed to elevate your event space. Fully staffed, with setup and polish handled by us.',
      m: 'Saturday: 4 hr minimum. Sunday–Friday: 3 hr minimum. Up to 125 guests included, then $2 per guest per service hour.',
      n: 'Client provides all alcohol. Add-ons and additional hours available on request.',
      p: [
        ['Package one', 'Beer, wine & champagne pour service', '$110', 'Per hour, with service minimums', ['Choice of black or white bar', 'Bar area setup & cleanup', ...O, '1 or 2 certified bartenders', T, 'Water dispenser', 'Custom menu', 'Décor'], '', '/hr'],
        ['Package two', 'Pour service + signature cocktails', '$900', 'Flat rate', ['Choice of black or white bar', 'Bar area setup & cleanup', ...O, '2 certified bartenders', 'Beer, wine & champagne service', '2 signature cocktails', 'Mixers & homemade syrups for signature cocktails', 'Fresh & dehydrated garnishes', 'Water dispenser', '9 & 16 oz compostable drinkware', 'Cocktail straws', 'Ice for chilling & serving', 'Custom menu', 'Décor']]
      ] },
    { id: 'booth', l: 'Photo booth', t: 'Luxury photo booth',
      d: 'A modern booth with elegant backdrops and instant sharing, customizable down to the Tap to Start screen. Guests get photos by text or email, ready to share.',
      m: 'Add the photo booth to any bar package and take $10 off.',
      n: 'We have one booth, so reserve your date early. The host receives a link to the full gallery after the event.',
      p: [
        ['Silver package', 'Simple & digital', '$500', '2 hour max rental', [...B, 'Black backdrop curtain', 'Digital photos', R]],
        ['Gold package', 'Backdrop, props & boomerangs', '$800', S, [...B, 'Backdrop & props', 'Custom Tap to Start screen', 'Custom photo template', 'Additional lighting', 'Digital photos & boomerangs', 'Choose 1–2 photo filters', R], 'Most popular'],
        ['Platinum package', 'Everything, every format', '$1,100', S, [...B, 'Backdrop & props', 'Custom Tap to Start screen', 'Custom photo template', 'Additional lighting', 'Digital photos, videos, GIFs & boomerangs', 'Pose tips & face effects', R]]
      ] },
    { id: 'guestbook', l: 'Audio guestbook', t: 'Audio guestbook',
      d: 'A unique way to capture heartfelt messages and voices you’ll cherish forever.',
      m: 'Pricing on request. Pairs beautifully with any bar or photo booth package.', n: '', p: [] }
  ];
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const SHOW = 7;
  const tabs = $('.tabs'), panels = $('#panels');
  if (tabs && panels) {
    tabs.innerHTML = '<span class="pill" aria-hidden="true"></span>' + G.map((g, i) =>
      `<button role="tab" id="tab-${g.id}" aria-controls="panel-${g.id}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${g.l}</button>`).join('');
    panels.innerHTML = G.map((g, i) => `
      <div class="panel" role="tabpanel" id="panel-${g.id}" aria-labelledby="tab-${g.id}"${i ? ' hidden' : ''}>
        <div class="panel-head"><h3>${g.t}</h3><div><p>${esc(g.d)}</p><p class="terms">${esc(g.m)}</p></div></div>
        ${g.p.length ? `<div class="cards">${g.p.map(p => `
          <article class="card${p[5] ? ' pop' : ''}">
            ${p[5] ? `<span class="tag">${p[5]}</span>` : ''}
            <small>${p[0]}</small><h4>${esc(p[1])}</h4>
            <div class="price"><span>Starting at</span><b>${p[2]}${p[6] ? `<em class="per">${p[6]}</em>` : ''}</b></div>
            <p class="meta">${esc(p[3])}</p>
            <ul>${p[4].map((x, k) => `<li${k >= SHOW ? ' class="more"' : ''}>${esc(x)}</li>`).join('')}</ul>
            ${p[4].length > SHOW ? `<button type="button" class="toggle" aria-expanded="false">Show all ${p[4].length} inclusions</button>` : ''}
            <a class="btn${p[5] ? '' : ' btn-ghost'}" href="/book?service=${encodeURIComponent(g.l)}&package=${encodeURIComponent(p[0])}">Book this package</a>
          </article>`).join('')}</div>`
        : `<div class="solo"><ul><li>Guests leave heartfelt voice messages</li><li>A keepsake to replay for years</li><li>Pairs with any bar or photo booth package</li></ul><a class="btn" href="/book?service=Audio%20guestbook">Ask about availability</a></div>`}
        ${g.n ? `<p class="note">${esc(g.n)}</p>` : ''}
      </div>`).join('');

    const btns = $$('button', tabs), pans = $$('.panel', panels), pill = $('.pill', tabs);
    const movePill = () => {
      const b = btns.find(x => x.getAttribute('aria-selected') === 'true');
      pill.style.width = b.offsetWidth + 'px'; pill.style.height = b.offsetHeight + 'px';
      pill.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop}px)`;
    };
    const select = (i, push) => {
      btns.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
      pans.forEach((p, k) => p.hidden = k !== i);
      movePill();
      if (push) history.replaceState(null, '', '#' + G[i].id);
    };
    btns.forEach((b, i) => b.addEventListener('click', () => select(i, true)));
    tabs.addEventListener('keydown', e => {
      const i = btns.indexOf(document.activeElement); if (i < 0) return;
      const n = e.key === 'ArrowRight' ? (i + 1) % G.length : e.key === 'ArrowLeft' ? (i - 1 + G.length) % G.length : -1;
      if (n >= 0) { select(n, true); btns[n].focus(); e.preventDefault(); }
    });
    const fromHash = () => { const i = G.findIndex(g => '#' + g.id === location.hash); if (i >= 0) select(i); };
    addEventListener('hashchange', fromHash);
    addEventListener('resize', movePill);
    document.fonts && document.fonts.ready.then(movePill);
    select(0); fromHash();
    panels.addEventListener('click', e => {
      const t = e.target.closest('.toggle'); if (!t) return;
      const c = t.closest('.card'), open = c.classList.toggle('open');
      t.setAttribute('aria-expanded', open);
      t.textContent = open ? 'Show fewer' : `Show all ${$$('li', c).length} inclusions`;
    });
  }

  /* ---------- Quote form (book page) ---------- */
  const f = $('#quote');
  if (f) {
    const q = new URLSearchParams(location.search);
    const svc = q.get('service'), pkg = q.get('package');
    if (svc) {
      const map = { 'Horse trailer bar': 'Horse trailer bar', 'Portable bar': 'Portable bar', 'Photo booth': 'Photo booth', 'Audio guestbook': 'Audio guestbook' };
      const box = $(`input[value="${map[svc] || svc}"]`, f); if (box) box.checked = true;
      if (pkg) f.msg.value = `I’m interested in the ${svc}: ${pkg}.\n`;
    }
    f.date.min = new Date().toISOString().slice(0, 10);
    const err = $('.err', f);
    f.addEventListener('submit', e => {
      e.preventDefault();
      const bad = [];
      [['name', v => v.trim()], ['email', v => /^\S+@\S+\.\S+$/.test(v)], ['date', v => v]].forEach(([k, ok]) => {
        const valid = !!ok(f[k].value); f[k].setAttribute('aria-invalid', !valid); if (!valid) bad.push(f[k]);
      });
      if (bad.length) { err.textContent = 'Please add your name, a valid email and your event date.'; err.hidden = false; bad[0].focus(); return; }
      err.hidden = true;
      const v = k => f[k].value.trim();
      const svcs = $$('input[name=svc]:checked', f).map(x => x.value).join(', ') || 'Not sure yet';
      const date = new Date(v('date') + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
      const body = `Hi Tip & Sip,\n\nI'd like a quote for my event.\n\nName: ${v('name')}\nEmail: ${v('email')}\nPhone: ${v('phone') || '-'}\nEvent date: ${date}\nEvent type: ${v('type')}\nGuests: ${v('guests') || '-'}\nVenue / city: ${v('venue') || '-'}\nInterested in: ${svcs}\n\n${v('msg')}\n\nThank you!`;
      if (window.gtag) gtag('event', 'generate_lead', { event_category: 'quote_form' });
      location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Quote request: ${v('type')} on ${date}`)}&body=${encodeURIComponent(body)}`;
      let s = $('.sent', f);
      if (!s) { s = document.createElement('p'); s.className = 'sent'; s.setAttribute('role', 'status'); f.appendChild(s); }
      s.innerHTML = `Your email app should open with your details filled in. If it didn’t, email <a href="mailto:${EMAIL}">${EMAIL}</a> or text <a href="sms:+15093934914">(509) 393-4914</a>.`;
    });
  }

  /* ---------- Gallery lightbox ---------- */
  const lb = $('.lb');
  if (lb && lb.showModal) {
    const img = $('img', lb);
    $$('.gi').forEach(b => b.addEventListener('click', () => { img.src = b.dataset.full; img.alt = $('img', b).alt; lb.showModal(); }));
    lb.addEventListener('click', e => { if (e.target !== img) lb.close(); });
  }

  /* ---------- Copy email ---------- */
  $$('.copy').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied!'; } catch (e) { b.textContent = 'Press Ctrl+C'; }
    setTimeout(() => b.textContent = 'Copy', 1800);
  }));

  /* ---------- Mobile nav ---------- */
  const burger = $('.burger'), nav = $('#nav');
  const setNav = o => { nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? 'Close menu' : 'Open menu'); };
  burger.addEventListener('click', () => setNav(!nav.classList.contains('open')));
  nav.addEventListener('click', e => e.target.closest('a') && setNav(false));
  addEventListener('keydown', e => e.key === 'Escape' && setNav(false));

  /* ---------- Scroll reveal ---------- */
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target; el.classList.add('in'); io.unobserve(el);
      setTimeout(() => el.classList.add('done'), 1300 + (parseInt(el.style.getPropertyValue('--d')) || 0));
    }), { threshold: .1, rootMargin: '0px 0px -6% 0px' });
    const groups = ['.svc', '.gl', '.why-list li', '.steps li', '.rev', '.gi', '.soc a', '.card', '.sd', '.faq details'];
    $$('.sec-head, .why-copy, .dry, .tabs, .panel-head, .c-info, .form, .rating, .cta-in, .center, .faq').forEach(el => { el.dataset.r = ''; io.observe(el); });
    groups.forEach(sel => {
      const els = $$(sel);
      els.forEach((el, i) => {
        if (el.closest('[data-r]')) return;
        el.dataset.r = ''; el.style.setProperty('--d', `${(i % 4) * 90}ms`); io.observe(el);
      });
    });
  }

  /* ---------- Scroll effects: header state, mobile CTA, parallax ---------- */
  const hdr = $('.hdr'), mcta = $('.mcta'), contact = $('#contact');
  const glows = $$('.glow'), para = fine && !reduce ? $$('.sd>img, .svc-img') : [];
  let ticking = false;
  const onScroll = () => {
    const y = scrollY;
    hdr.classList.toggle('scrolled', y > 10);
    if (mcta) {
      const r = contact && contact.getBoundingClientRect();
      mcta.classList.toggle('away', y < 420 || (r && r.top < innerHeight && r.bottom > 0));
    }
    if (!reduce) glows.forEach((g, i) => g.style.transform = `translate3d(0,${y * (i ? -.12 : .18)}px,0)`);
    para.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      el.style.translate = `0 ${p * -18}px`;
    });
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- Desktop: hero tilt with eased follow ---------- */
  const art = $('.hero-art');
  if (art && fine && !reduce) {
    const img = $('img', art);
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const loop = () => {
      cx += (tx - cx) * .08; cy += (ty - cy) * .08;
      img.style.setProperty('--rx', `${cy.toFixed(3)}deg`); img.style.setProperty('--ry', `${cx.toFixed(3)}deg`);
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > .01 ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
    $('.hero').addEventListener('pointermove', e => {
      const r = art.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - .5) * 8; ty = (.5 - (e.clientY - r.top) / r.height) * 8; kick();
    });
    $('.hero').addEventListener('pointerleave', () => { tx = ty = 0; kick(); });

    /* magnetic buttons */
    $$('.btn').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.translate = `${(e.clientX - r.left - r.width / 2) * .15}px ${(e.clientY - r.top - r.height / 2) * .25}px`;
      });
      b.addEventListener('pointerleave', () => b.style.translate = '');
    });
  }

  const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();
})();
