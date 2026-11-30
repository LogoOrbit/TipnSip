(() => {
  const EMAIL = 'Tipandsipbarservices@outlook.com';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desktop = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1000px)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* ---------- Theme ---------- */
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
    if (document.startViewTransition && !reduce) document.startViewTransition(() => setTheme(next)); else setTheme(next);
  });

  /* ---------- Pricing data ---------- */
  const T = 'Beer, wine & champagne pour service';
  const O = ['Menu guidance & alcohol ordering guide', 'General & liquor liability insurance'];
  const B = ['Photo booth', 'Set up & tear down'];
  const R = 'Photos sent by email & text';
  const S = 'Saturday: 3 hr minimum · Sun–Fri: 2 hr minimum';
  const G = [
    { id: 'trailer', l: 'Horse trailer bar', from: 'From $1,250', img: '/img/photos/trailer.webp', art: '/img/art/beer.webp', t: 'Vintage horse trailer bar',
      d: 'Our show-stopping vintage horse trailer brings charm, character and cocktails to any celebration, fully staffed by licensed bartenders.',
      m: 'Minimum 4 hours of service. Up to 125 guests included, then $2 per guest per service hour.',
      n: 'Host provides the alcohol. Add-ons and additional hours available on request.',
      p: [
        ['Package one', 'Beer, wine & champagne', '$1,250', '', '4 hr service minimum', ['2 hr setup & 1 hr breakdown', ...O, '2 licensed bartenders', T, '2 tap keg system', 'Bottled water', '9, 12 & 16 oz compostable drinkware', 'Ice for chilling & serving', 'Festive lighting', 'Décor']],
        ['Package two', 'Beer, wine & signature cocktails', '$1,475', '', '4 hr service minimum', ['2 hr setup & 1 hr breakdown', ...O, '2 licensed bartenders', 'Bar supplies', 'Beer & wine pour service', '2 signature cocktails', 'Fresh squeezed juices', 'Mixers for signature cocktails', '1 specialty mocktail (if desired)', '2 tap keg system', 'Bottled water', 'Fresh & dehydrated garnishes', '9, 12 & 16 oz compostable drinkware', 'Cocktail straws', 'Napkins', 'Ice for chilling & serving', 'Festive lighting', 'Décor'], 'Full cocktail bar']
      ] },
    { id: 'standalone', l: 'Portable bar', from: 'From $110/hr', img: '/img/photos/standalone.webp', art: '/img/art/wine.webp', t: 'Portable bars',
      d: 'Sleek, customizable bars in black or white, designed to elevate your event space. Fully staffed, with setup and polish handled by us.',
      m: 'Saturday: 4 hr minimum. Sunday–Friday: 3 hr minimum. Up to 125 guests included, then $2 per guest per service hour.',
      n: 'Client provides all alcohol. Add-ons and additional hours available on request.',
      p: [
        ['Package one', 'Beer, wine & champagne', '$110', '/hr', 'Hourly, with service minimums', ['Choice of black or white bar', 'Bar area setup & cleanup', ...O, '1 or 2 certified bartenders', T, 'Water dispenser', 'Custom menu', 'Décor']],
        ['Package two', 'Pour service + signature cocktails', '$900', '', 'Flat rate', ['Choice of black or white bar', 'Bar area setup & cleanup', ...O, '2 certified bartenders', 'Beer, wine & champagne service', '2 signature cocktails', 'Mixers & homemade syrups', 'Fresh & dehydrated garnishes', 'Water dispenser', '9 & 16 oz compostable drinkware', 'Cocktail straws', 'Ice for chilling & serving', 'Custom menu', 'Décor'], 'Full cocktail bar']
      ] },
    { id: 'booth', l: 'Photo booth', from: 'From $500', img: '/img/photos/booth.webp', art: '/img/art/booth-navy.webp', t: 'Luxury photo booth',
      d: 'A modern booth with elegant backdrops and instant sharing, customizable down to the Tap to Start screen. Guests get photos by text or email, ready to share.',
      m: 'Add the photo booth to any bar package and take $10 off.',
      n: 'We have one booth, so reserve your date early. The host receives a link to the full gallery after the event.',
      p: [
        ['Silver', 'Simple & digital', '$500', '', '2 hour max rental', [...B, 'Black backdrop curtain', 'Digital photos', R]],
        ['Gold', 'Backdrop, props & boomerangs', '$800', '', S, [...B, 'Backdrop & props', 'Custom Tap to Start screen', 'Custom photo template', 'Additional lighting', 'Digital photos & boomerangs', 'Choose 1–2 photo filters', R], 'Most popular'],
        ['Platinum', 'Everything, every format', '$1,100', '', S, [...B, 'Backdrop & props', 'Custom Tap to Start screen', 'Custom photo template', 'Additional lighting', 'Photos, videos, GIFs & boomerangs', 'Pose tips & face effects', R]]
      ] },
    { id: 'guestbook', l: 'Audio guestbook', from: 'Pricing on request', img: '/img/photos/guestbook.webp', art: '/img/art/margarita.webp', t: 'Audio guestbook',
      d: 'A unique way to capture heartfelt messages and voices you’ll cherish forever.',
      m: 'Pricing on request. Pairs beautifully with any bar or photo booth package.', n: '', p: [] }
  ];
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const tabs = $('.svc-tabs'), panels = $('#panels');
  if (tabs && panels) {
    tabs.innerHTML = G.map((g, i) => `<button role="tab" id="tab-${g.id}" aria-controls="panel-${g.id}" aria-selected="${!i}" tabindex="${i ? -1 : 0}"><img src="${g.img}" alt="" loading="lazy"><span><b>${g.l}</b><small>${g.from}</small></span></button>`).join('');
    panels.innerHTML = G.map((g, i) => `
      <div class="panel" role="tabpanel" id="panel-${g.id}" aria-labelledby="tab-${g.id}"${i ? ' hidden' : ''}>
        <div class="panel-head"><img src="${g.art}" alt="" aria-hidden="true"><div><h3>${g.t}</h3><p>${esc(g.d)}</p><p class="terms">${esc(g.m)}</p></div></div>
        ${g.p.length ? `<div class="cards">${g.p.map(p => `
          <article class="card${p[6] === 'Most popular' || (p[6] && g.p.length === 2) ? ' pop' : ''}">
            ${p[6] ? `<span class="tag">${p[6]}</span>` : ''}
            <small>${p[0]}</small><h4>${esc(p[1])}</h4>
            <div class="price"><b>${p[2]}</b>${p[3] ? `<em class="per">${p[3]}</em>` : ''}<span>starting price</span></div>
            <p class="meta">${esc(p[4])}</p>
            <a class="btn" href="/book?service=${encodeURIComponent(g.l)}&package=${encodeURIComponent(p[0] + ': ' + p[1])}">Book this package <i aria-hidden="true">→</i></a>
            <p class="inc-h">What’s included</p>
            <ul>${p[5].map(x => `<li>${esc(x)}</li>`).join('')}</ul>
          </article>`).join('')}</div>`
        : `<div class="solo"><ul><li>Guests leave heartfelt voice messages</li><li>A keepsake to replay for years</li><li>Pairs with any bar or photo booth package</li></ul><a class="btn" href="/book?service=Audio%20guestbook">Ask about availability <i aria-hidden="true">→</i></a></div>`}
        ${g.n ? `<p class="note">${esc(g.n)}</p>` : ''}
      </div>`).join('');
    const btns = $$('button', tabs), pans = $$('.panel', panels);
    const select = (i, push) => {
      btns.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
      pans.forEach((p, k) => p.hidden = k !== i);
      if (push) history.replaceState(null, '', '#' + G[i].id);
    };
    btns.forEach((b, i) => b.addEventListener('click', () => select(i, true)));
    tabs.addEventListener('keydown', e => {
      const i = btns.indexOf(document.activeElement); if (i < 0) return;
      const n = e.key === 'ArrowRight' ? (i + 1) % G.length : e.key === 'ArrowLeft' ? (i - 1 + G.length) % G.length : -1;
      if (n >= 0) { select(n, true); btns[n].focus(); e.preventDefault(); }
    });
    const fromHash = scroll => {
      const i = G.findIndex(g => '#' + g.id === location.hash);
      if (i >= 0) { select(i); if (scroll) $('#packages').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
    };
    addEventListener('hashchange', () => fromHash(true));
    fromHash(!!location.hash);
  }

  /* ---------- Quote form ---------- */
  const f = $('#quote');
  if (f) {
    const q = new URLSearchParams(location.search), svc = q.get('service'), pkg = q.get('package');
    if (svc) {
      const box = $$('input[name=svc]', f).find(x => svc.toLowerCase().startsWith(x.value.toLowerCase().split(' ')[0])); if (box) box.checked = true;
      f.msg.value = pkg ? `I’m interested in the ${svc}, ${pkg}.\n` : `I’m interested in the ${svc}.\n`;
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

  /* ---------- Gallery: filters ---------- */
  const tiles = $$('.gallery .gi');
  const filterBtns = $$('.filters button');
  filterBtns.forEach(b => b.addEventListener('click', () => {
    filterBtns.forEach(x => x.setAttribute('aria-pressed', x === b));
    const k = b.dataset.f;
    tiles.forEach(t => t.classList.add('fade'));
    setTimeout(() => {
      tiles.forEach(t => t.classList.toggle('hide', k !== 'all' && !t.dataset.cat.split(' ').includes(k)));
      requestAnimationFrame(() => tiles.filter(t => !t.classList.contains('hide')).forEach((t, i) => {
        t.style.transitionDelay = `${Math.min(i, 12) * 35}ms`; t.classList.remove('fade');
        setTimeout(() => t.style.transitionDelay = '', 900);
      }));
    }, reduce ? 0 : 320);
  }));

  /* ---------- Gallery: full-screen slider (arrows, keys, swipe) ---------- */
  if (tiles.length) {
    const lb = document.createElement('dialog');
    lb.className = 'lb'; lb.setAttribute('aria-label', 'Photo viewer');
    lb.innerHTML = '<div class="lb-track"></div><button class="lb-btn lb-prev" aria-label="Previous photo">←</button><button class="lb-btn lb-next" aria-label="Next photo">→</button><button class="lb-x" aria-label="Close">×</button><p class="lb-meta"><b></b><span></span></p>';
    document.body.appendChild(lb);
    const track = $('.lb-track', lb), meta = $('.lb-meta', lb);
    let list = [], idx = 0, startX = 0, dx = 0, drag = false, w = 1;
    const render = () => {
      track.innerHTML = list.map(t => `<div class="lb-slide"><img src="${t.dataset.full}" alt="${$('img', t).alt}" draggable="false"></div>`).join('');
    };
    const go = (i, anim = true) => {
      idx = (i + list.length) % list.length;
      track.style.transition = anim && !reduce ? 'transform .7s cubic-bezier(.16,1,.3,1)' : 'none';
      track.style.transform = `translate3d(${-idx * 100}%,0,0)`;
      $$('.lb-slide', track).forEach((s, k) => s.classList.toggle('cur', k === idx));
      $('b', meta).textContent = `${idx + 1} / ${list.length}`;
      $('span', meta).textContent = $('img', list[idx]).alt;
    };
    tiles.forEach(t => t.addEventListener('click', () => {
      list = tiles.filter(x => !x.classList.contains('hide')); render();
      lb.showModal ? lb.showModal() : lb.setAttribute('open', '');
      document.body.style.overflow = 'hidden';
      go(list.indexOf(t), false);
    }));
    const close = () => { lb.close ? lb.close() : lb.removeAttribute('open'); };
    lb.addEventListener('close', () => document.body.style.overflow = '');
    $('.lb-prev', lb).onclick = () => go(idx - 1);
    $('.lb-next', lb).onclick = () => go(idx + 1);
    $('.lb-x', lb).onclick = close;
    lb.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(idx + 1); if (e.key === 'ArrowLeft') go(idx - 1); });
    track.addEventListener('pointerdown', e => { drag = true; startX = e.clientX; dx = 0; w = lb.clientWidth; track.style.transition = 'none'; track.setPointerCapture(e.pointerId); });
    track.addEventListener('pointermove', e => {
      if (!drag) return; dx = e.clientX - startX;
      track.style.transform = `translate3d(calc(${-idx * 100}% + ${dx}px),0,0)`;
    });
    const end = () => {
      if (!drag) return; drag = false;
      if (Math.abs(dx) > Math.min(90, w * .18)) go(idx + (dx < 0 ? 1 : -1));
      else if (Math.abs(dx) < 6 && !reduce) { go(idx); }
      else go(idx);
    };
    track.addEventListener('pointerup', end); track.addEventListener('pointercancel', end);
    track.addEventListener('click', e => { if (Math.abs(dx) < 6 && e.target.tagName !== 'IMG') close(); });
  }

  /* ---------- Home: mosaic opens gallery ---------- */

  /* ---------- Copy email ---------- */
  $$('.copy').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; } catch (e) { b.textContent = 'Press Ctrl+C'; }
    setTimeout(() => b.textContent = 'Copy', 1800);
  }));

  /* ---------- Mobile nav ---------- */
  const burger = $('.burger'), nav = $('#nav');
  const setNav = o => { nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? 'Close menu' : 'Open menu'); };
  burger.addEventListener('click', () => setNav(!nav.classList.contains('open')));
  nav.addEventListener('click', e => e.target.closest('a') && setNav(false));
  addEventListener('keydown', e => e.key === 'Escape' && setNav(false));

  /* ---------- Services page: active jump link ---------- */
  const jumps = $$('.jump a');
  if (jumps.length && 'IntersectionObserver' in window) {
    const jo = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) jumps.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    $$('.sd').forEach(s => jo.observe(s));
  }

  /* ---------- Scroll reveal ---------- */
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; e.target.classList.add('in'); io.unobserve(e.target);
    }), { threshold: .12, rootMargin: '0px 0px -8% 0px' });
    const mark = (sel, kind, stagger) => $$(sel).forEach((el, i) => {
      if (el.closest('[data-r]') || el.closest('.marquee')) return;
      el.dataset.r = kind || '';
      if (stagger) el.style.setProperty('--d', `${(i % 4) * 100}ms`);
      io.observe(el);
    });
    mark('.sec-head, .why-copy, .menu-board, .included, .bundle>div, .c-info, .form, .rating, .cta-in, .center, .faq, .filters, .hb-grid, .svc-tabs, .soc, .timeline');
    mark('.svc, .rev, .hb, .card', '', true);
    mark('.sd-media, .mo, .why-photo, .gallery .gi', 'img', true);
    $$('.timeline').forEach(t => io.observe(t));
  }

  /* ---------- Logo scroll story ---------- */
  const ls = $('.logo-scroll');
  let lsUpdate = null;
  if (ls) {
    const bubbles = $('.ls-bubbles', ls);
    if (bubbles && !reduce) for (let i = 0; i < 22; i++) {
      const b = document.createElement('i'), s = 4 + Math.random() * 14;
      b.style.cssText = `left:${Math.random() * 100}%;width:${s}px;height:${s}px;animation-duration:${9 + Math.random() * 12}s;animation-delay:${-Math.random() * 20}s;--dx:${(Math.random() - .5) * 80}px;opacity:${.3 + Math.random() * .5}`;
      bubbles.appendChild(b);
    }
    const items = {}; $$('.ls-item', ls).forEach(el => items[el.dataset.k] = el);
    const script = $('.ls-script', ls), tag = $('.ls-tag', ls), cap = $('.ls-caption', ls), kick = $('.ls-kicker', ls), words = $$('[data-w]', kick);
    // start offsets (vw, vh, deg, scale) and timing
    const from = {
      wine: { x: -70, y: 30, r: -40, s: .6, d: 0 },
      beer: { x: -20, y: 90, r: 25, s: .6, d: .07 },
      margarita: { x: 75, y: -20, r: 50, s: .6, d: .14 },
      booth: { x: 40, y: -95, r: -20, s: .7, d: .21 }
    };
    let cur = 0, target = 0, raf = 0;
    const apply = p => {
      Object.entries(items).forEach(([k, el]) => {
        const o = from[k], t = easeOut(clamp((p - o.d) / .34));
        const settle = clamp((p - .9) / .1);
        const float = settle > 0 ? Math.sin(performance.now() / 900 + o.d * 20) * 4 * settle : 0;
        el.style.opacity = clamp(t * 1.6);
        el.style.transform = `translate3d(${o.x * (1 - t)}vw, calc(${o.y * (1 - t)}vh + ${float}px), 0) rotate(${o.r * (1 - t)}deg) scale(${o.s + (1 - o.s) * t})`;
      });
      words.forEach((w, i) => w.classList.toggle('on', p > from[['wine', 'beer', 'margarita', 'booth'][i]].d + .12));
      kick.classList.toggle('out', p > .6);
      const sp = easeInOut(clamp((p - .5) / .26));
      script.style.clipPath = `inset(-10% ${100 - sp * 100}% -10% 0)`;
      script.style.transform = `translate3d(0, ${(1 - sp) * 14}px, 0)`;
      const tp = easeOut(clamp((p - .72) / .14));
      tag.style.opacity = tp;
      tag.style.transform = `scaleX(${.7 + .3 * tp})`;
      cap.style.opacity = easeOut(clamp((p - .86) / .1));
      cap.style.transform = `translate3d(0, ${(1 - clamp((p - .86) / .1)) * 16}px, 0)`;
      bubbles.style.opacity = .35 + .65 * clamp(p * 2);
    };
    const measure = () => {
      const r = ls.getBoundingClientRect(), lead = innerHeight * .55, total = ls.offsetHeight - innerHeight + lead;
      target = clamp((lead - r.top) / (total || 1));
    };
    const loop = () => {
      cur += (target - cur) * .12;
      apply(cur);
      raf = (Math.abs(target - cur) > .0005 || cur > .9) && isNear() ? requestAnimationFrame(loop) : 0;
    };
    const isNear = () => { const r = ls.getBoundingClientRect(); return r.bottom > -100 && r.top < innerHeight + 100; };
    lsUpdate = () => { measure(); if (!raf && isNear()) raf = requestAnimationFrame(loop); };
    if (reduce) apply(1); else { measure(); cur = target; apply(cur); }
  }

  /* ---------- Scroll-driven effects (one rAF) ---------- */
  const hdr = $('.hdr'), mbar = $('.mbar'), contact = $('#quote');
  const pheroes = $$('.page-hero.photo, .cta-band');
  const floats = desktop && !reduce ? $$('.menu-art img, .sd-art, .hero-float') : [];
  let ticking = false;
  const onScroll = () => {
    const y = scrollY, vh = innerHeight;
    hdr.classList.toggle('scrolled', y > 10);
    if (mbar) {
      const cr = contact && contact.getBoundingClientRect();
      mbar.classList.toggle('show', y > 500 && !(cr && cr.top < vh && cr.bottom > 0));
    }
    if (!reduce) {
      pheroes.forEach(el => {
        const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
        el.style.setProperty('--py', `${(r.top + r.height / 2 - vh / 2) * -.12}px`);
      });
      floats.forEach((el, i) => {
        const r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
        const p = (r.top + r.height / 2 - vh / 2) / vh;
        el.style.translate = `0 ${p * -(30 + (i % 3) * 18)}px`;
      });
    }
    lsUpdate && lsUpdate();
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Desktop: hero tilt ---------- */
  const heroPhoto = $('.hero-photo');
  if (heroPhoto && desktop && !reduce) {
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const loop = () => {
      cx += (tx - cx) * .07; cy += (ty - cy) * .07;
      heroPhoto.style.setProperty('--rx', `${cy.toFixed(3)}deg`); heroPhoto.style.setProperty('--ry', `${cx.toFixed(3)}deg`);
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > .01 ? requestAnimationFrame(loop) : 0;
    };
    const hero = $('.hero');
    hero.addEventListener('pointermove', e => {
      const r = heroPhoto.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - .5) * 7; ty = (.5 - (e.clientY - r.top) / r.height) * 7;
      if (!raf) raf = requestAnimationFrame(loop);
    });
    hero.addEventListener('pointerleave', () => { tx = ty = 0; if (!raf) raf = requestAnimationFrame(loop); });
  }

  const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();
})();
