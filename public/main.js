(() => {
  const EMAIL = 'Tipandsipbarservices@outlook.com';
  const T = 'Beer, wine & champagne pour service';
  const O = ['Menu guidance & alcohol ordering guide', 'General & liquor liability insurance'];
  const B = ['Photo booth', 'Set up & tear down'];
  const R = 'Photos received by email & text';
  const S = 'Saturday: 3 hr minimum · Sun–Fri: 2 hr minimum';

  const G = [
    { l: 'Trailer bar', c: '--amber', t: 'Vintage trailer bar',
      d: 'Our show-stopping vintage trailer brings charm, character and cocktails to any celebration, fully staffed by licensed bartenders.',
      m: 'Minimum 4 hours of service. Up to 125 guests included, then $2 per guest per service hour.',
      n: 'Host provides the alcohol. Add-ons and additional hours available on request.',
      p: [
        ['Package one', 'Pour service', '$1,250', '4 hr service minimum', ['2 hr setup & 1 hr breakdown', ...O, '2 licensed bartenders', T, '2 tap keg system', 'Bottled water', '9, 12 & 16 oz compostable drinkware', 'Ice for chilling & serving', 'Festive lighting', 'Décor']],
        ['Package two', 'Beer, wine & signature cocktails', '$1,475', '4 hr service minimum', ['2 hr setup & 1 hr breakdown', ...O, '2 licensed bartenders', 'Bar supplies', 'Beer & wine pour service', '2 signature cocktails', 'Fresh squeezed juices for signature cocktails', 'Mixers for signature cocktails', '1 specialty mocktail (if desired)', '2 tap keg system', 'Bottled water', 'Fresh & dehydrated garnishes', '9, 12 & 16 oz compostable drinkware', 'Cocktail straws', 'Napkins', 'Ice for chilling & serving', 'Festive lighting', 'Décor'], 'Most popular']
      ] },
    { l: 'Stand-alone bar', c: '--wine', t: 'Stand-alone bar',
      d: 'Sleek, stylish and customizable bars designed to elevate your event space. A fully staffed bar, with setup and polish handled by us.',
      m: 'Saturday: 4 hr minimum. Sunday–Friday: 3 hr minimum. Up to 125 guests included, then $2 per guest per service hour.',
      n: 'Client provides all alcohol. Add-ons and additional hours available on request.',
      p: [
        ['Package one', 'Pour service', '$110/hr', 'Hourly, with service minimums', ['Choice of black or white bar', 'Bar area setup & cleanup', ...O, '1 or 2 certified bartenders', T, 'Water dispenser', 'Custom menu', 'Décor']],
        ['Package two', 'Pour service + cocktails', '$900', 'Flat rate', ['Choice of black or white bar', 'Bar area setup & cleanup', ...O, '2 certified bartenders', 'Beer, wine & champagne service', '2 signature cocktails', 'Mixers & homemade syrups for signature cocktails', 'Fresh & dehydrated garnishes', 'Water dispenser', '9 & 16 oz compostable drinkware', 'Cocktail straws', 'Ice for chilling & serving', 'Custom menu', 'Décor']]
      ] },
    { l: 'Photo booth', c: '--pink', t: 'Luxury photo booth',
      d: 'A modern booth with elegant backdrops and instant sharing, customizable down to the Tap to Start screen. Guests get photos by text or email, ready to share.',
      m: 'Add the photo booth to any bar package and take $10 off.',
      n: 'We have one booth, so reserve your date early. The host receives a link to the full gallery after the event.',
      p: [
        ['Silver', 'Simple & digital', '$500', '2 hour rental', [...B, 'Black backdrop curtain', 'Digital photos', R]],
        ['Gold', 'Backdrop, props & boomerangs', '$800', S, [...B, 'Backdrop & props', 'Custom Tap to Start screen', 'Custom photo template', 'Additional lighting', 'Digital photos & boomerangs', 'Choose 1–2 photo filters', R], 'Most popular'],
        ['Platinum', 'Everything, every format', '$1,100', S, [...B, 'Backdrop & props', 'Custom Tap to Start screen', 'Custom photo template', 'Additional lighting', 'Digital photos, videos, GIFs & boomerangs', 'Pose tips & face effects', R]]
      ] },
    { l: 'Audio guestbook', c: '--lime', t: 'Audio guestbook',
      d: 'A unique way to capture heartfelt messages and voices you’ll cherish forever.',
      m: 'Pricing on request. Pairs beautifully with any bar or photo booth package.',
      n: '', p: [] }
  ];

  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const tabs = document.querySelector('.tabs');
  const panels = document.getElementById('panels');
  const SHOW = 7;

  tabs.innerHTML = G.map((g, i) => `<button role="tab" id="tab${i}" aria-controls="panel${i}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${g.l}</button>`).join('');
  panels.innerHTML = G.map((g, i) => `
    <div class="panel" role="tabpanel" id="panel${i}" aria-labelledby="tab${i}" style="--c:var(${g.c})"${i ? ' hidden' : ''}>
      <div class="panel-head"><h3>${g.t}</h3><div><p>${esc(g.d)}</p><p class="terms">${esc(g.m)}</p></div></div>
      ${g.p.length ? `<div class="cards">${g.p.map(p => `
        <article class="card${p[5] ? ' pop' : ''}">
          ${p[5] ? `<span class="tag">${p[5]}</span>` : ''}
          <small>${p[0]}</small><h4>${esc(p[1])}</h4>
          <div class="price"><span>from</span><b>${p[2]}</b></div>
          <p class="meta">${esc(p[3])}</p>
          <ul>${p[4].map((x, k) => `<li${k >= SHOW ? ' class="more"' : ''}>${esc(x)}</li>`).join('')}</ul>
          ${p[4].length > SHOW ? `<button type="button" class="toggle" aria-expanded="false">Show all ${p[4].length} inclusions</button>` : ''}
          <a class="btn${p[5] ? '' : ' btn-ghost'}" href="#contact" data-pick="${esc(g.l)}|${esc(p[0])}">Book this package</a>
        </article>`).join('')}</div>`
      : `<div class="solo"><ul><li>Guests leave heartfelt voice messages</li><li>A keepsake you’ll replay for years</li><li>Pairs perfectly with a bar or photo booth package</li></ul><a class="btn" href="#contact" data-pick="Audio guestbook|">Ask about availability</a></div>`}
      ${g.n ? `<p class="note">${esc(g.n)}</p>` : ''}
    </div>`).join('');

  const tabBtns = [...tabs.children], panelEls = [...panels.children];
  const select = i => {
    tabBtns.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
    panelEls.forEach((p, k) => p.hidden = k !== i);
  };
  tabBtns.forEach((b, i) => b.addEventListener('click', () => select(i)));
  tabs.addEventListener('keydown', e => {
    const i = tabBtns.indexOf(document.activeElement);
    if (i < 0) return;
    const n = e.key === 'ArrowRight' ? (i + 1) % G.length : e.key === 'ArrowLeft' ? (i - 1 + G.length) % G.length : -1;
    if (n >= 0) { select(n); tabBtns[n].focus(); e.preventDefault(); }
  });
  document.querySelectorAll('[data-tab]').forEach(a => a.addEventListener('click', () => select(+a.dataset.tab)));
  panels.addEventListener('click', e => {
    const t = e.target.closest('.toggle');
    if (!t) return;
    const c = t.closest('.card'), open = c.classList.toggle('open');
    t.setAttribute('aria-expanded', open);
    t.textContent = open ? 'Show fewer' : `Show all ${c.querySelectorAll('li').length} inclusions`;
  });

  // Form
  const f = document.getElementById('quote');
  const svcMap = { 'Trailer bar': 'Vintage trailer bar', 'Stand-alone bar': 'Stand-alone bar', 'Photo booth': 'Photo booth', 'Audio guestbook': 'Audio guestbook' };
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-pick]');
    if (!a) return;
    const [svc, pkg] = a.dataset.pick.split('|');
    const box = f.querySelector(`input[value="${svcMap[svc]}"]`);
    if (box) box.checked = true;
    if (pkg && !f.msg.value.includes(pkg)) f.msg.value = `I’m interested in the ${svc} – ${pkg} package.\n` + f.msg.value;
  });
  const dt = f.date; dt.min = new Date().toISOString().slice(0, 10);
  const err = f.querySelector('.err');
  f.addEventListener('submit', e => {
    e.preventDefault();
    const bad = [];
    [['name', v => v.trim()], ['email', v => /^\S+@\S+\.\S+$/.test(v)], ['date', v => v]].forEach(([k, ok]) => {
      const valid = !!ok(f[k].value); f[k].setAttribute('aria-invalid', !valid); if (!valid) bad.push(f[k]);
    });
    if (bad.length) { err.textContent = 'Please add your name, a valid email and your event date.'; err.hidden = false; bad[0].focus(); return; }
    err.hidden = true;
    const v = k => f[k].value.trim();
    const svcs = [...f.querySelectorAll('input[name=svc]:checked')].map(x => x.value).join(', ') || 'Not sure yet';
    const date = new Date(v('date') + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    const body = `Hi Tip & Sip,\n\nI'd like a quote for my event.\n\nName: ${v('name')}\nEmail: ${v('email')}\nPhone: ${v('phone') || '-'}\nEvent date: ${date}\nEvent type: ${v('type')}\nGuests: ${v('guests') || '-'}\nVenue / city: ${v('venue') || '-'}\nInterested in: ${svcs}\n\n${v('msg')}\n\nThank you!`;
    const url = `mailto:${EMAIL}?subject=${encodeURIComponent(`Quote request: ${v('type')} on ${date}`)}&body=${encodeURIComponent(body)}`;
    window.location.href = url;
    let s = f.querySelector('.sent');
    if (!s) { s = document.createElement('p'); s.className = 'sent'; s.setAttribute('role', 'status'); f.appendChild(s); }
    s.innerHTML = `Your email app should open with your details filled in. If it didn’t, email us at <a href="mailto:${EMAIL}">${EMAIL}</a>.`;
  });

  // Gallery lightbox
  const lb = document.querySelector('.lb');
  if (lb && lb.showModal) {
    const lbImg = lb.querySelector('img');
    document.querySelectorAll('.gi').forEach(b => b.addEventListener('click', () => {
      lbImg.src = b.dataset.full; lbImg.alt = b.querySelector('img').alt; lb.showModal();
    }));
    lb.addEventListener('click', e => { if (e.target !== lbImg) lb.close(); });
  }

  // Copy email
  document.querySelectorAll('.copy').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied!'; } catch { b.textContent = 'Press Ctrl+C'; }
    setTimeout(() => b.textContent = 'Copy', 1800);
  }));

  // Mobile nav
  const burger = document.querySelector('.burger'), nav = document.getElementById('nav');
  const setNav = o => { nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? 'Close menu' : 'Open menu'); };
  burger.addEventListener('click', () => setNav(!nav.classList.contains('open')));
  nav.addEventListener('click', e => e.target.closest('a') && setNav(false));
  addEventListener('keydown', e => e.key === 'Escape' && setNav(false));

  // Scroll: progress, header hide, mobile CTA
  const bar = document.querySelector('.progress'), hdr = document.querySelector('.hdr'), mcta = document.querySelector('.mcta'), contact = document.getElementById('contact');
  let ly = 0;
  const onScroll = () => {
    const y = scrollY, m = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${m > 0 ? y / m : 0})`;
    if (!nav.classList.contains('open')) hdr.classList.toggle('hide', y > ly && y > 400);
    const r = contact.getBoundingClientRect();
    mcta.classList.toggle('away', y < 500 || (r.top < innerHeight && r.bottom > 0));
    ly = y;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Reveal
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
    document.querySelectorAll('.sec-head,.svc,.why-list li,.why-copy,.steps li,.rev,.faq,.gi,.soc a,.c-info,.form,.dry').forEach((el, i) => {
      el.dataset.r = ''; el.style.transitionDelay = `${(i % 4) * 70}ms`; io.observe(el);
    });
  }
  document.getElementById('yr').textContent = new Date().getFullYear();
})();
