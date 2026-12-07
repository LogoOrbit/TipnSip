<?php
// Tip & Sip — public page templates. Every editable value comes from content().
declare(strict_types=1);

function star_svg(): string
{
    return '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L10 15l-5.3 2.8 1.1-5.9L1.4 7.8l6-.8z"/></svg>';
}

function avatar_html(array $r, string $cls = 'av'): string
{
    if (!empty($r['avatar'])) return '<img class="' . $cls . '" src="' . e($r['avatar']) . '" alt="" width="48" height="48" loading="lazy">';
    $ini = implode('', array_map(fn($w) => mb_substr($w, 0, 1), array_slice(preg_split('/\s+/', trim((string)$r['name'])), 0, 2)));
    return '<span class="' . $cls . ' av-txt" aria-hidden="true">' . e($ini) . '</span>';
}

function shown(array $list): array
{
    return array_values(array_filter($list, fn($x) => !isset($x['show']) || $x['show']));
}

function cta_button(array $c, string $cls = 'btn btn-solid', ?string $text = null): string
{
    $u = booking_url($c);
    $ext = is_external($u) ? ' target="_blank" rel="noopener"' : '';
    return '<a class="' . $cls . '" href="' . e($u) . '"' . $ext . '><span>' . e($text ?? $c['booking']['buttonText']) . '</span></a>';
}

function page_hero(string $num, string $label, string $h1, string $lead, string $img = '', string $alt = ''): string
{
    $fig = $img ? '<figure class="ph-img"><img src="' . e($img) . '" alt="' . e($alt) . '" fetchpriority="high"></figure>' : '';
    return '<section class="ph"><div class="wrap ph-in"><p class="label"><span>' . e($num) . '</span>' . e($label) . '</p>'
        . '<h1 data-split>' . accent($h1) . '</h1><p class="ph-lead">' . $lead . '</p></div>' . $fig . '</section>';
}

/** Data handed to main.js for the pricing tabs and the booking form. */
function ts_data(array $c): string
{
    $G = [];
    foreach (shown($c['services']) as $s) {
        $G[] = ['id' => $s['id'], 'l' => $s['tabName'] ?: $s['name'], 'from' => $s['from'], 'img' => $s['image'], 'art' => $s['art'] ?: $s['image'],
            't' => $s['title'] ?: $s['name'], 'd' => $s['description'], 'm' => $s['terms'], 'n' => $s['note'],
            'p' => array_map(fn($p) => [$p['label'], $p['title'], $p['price'], $p['per'] ?? '', $p['meta'] ?? '', array_values($p['items'] ?? []), $p['tag'] ?? ''], $s['packages'] ?? [])];
    }
    $data = ['G' => $G, 'booked' => array_values($c['booked'] ?? []), 'email' => $c['business']['email'], 'phone' => $c['business']['phone'], 'phoneDisplay' => $c['business']['phoneDisplay']];
    return '<script>window.TS_DATA=' . json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) . ';</script>';
}

function theme_head(array $c): string
{
    $t = $c['theme'];
    $fonts = font_options();
    $hf = isset($fonts['heading'][$t['headingFont'] ?? '']) ? $t['headingFont'] : 'Cormorant Garamond';
    $bf = isset($fonts['body'][$t['bodyFont'] ?? '']) ? $t['bodyFont'] : 'Jost';
    $q = 'family=' . str_replace(' ', '+', $hf) . ':wght@' . $fonts['heading'][$hf] . '&family=' . str_replace(' ', '+', $bf) . ':wght@' . $fonts['body'][$bf];
    $paper = valid_hex($t['paper'] ?? '', '#f5f1e8');
    $ink = valid_hex($t['ink'] ?? '', '#121b2d');
    $acc = valid_hex($t['accent'] ?? '', '#94763f');
    $night = valid_hex($t['night'] ?? '', '#0d1525');
    $css = ":root{--paper:$paper;--paper-2:" . mix_hex($paper, $ink, .05) . ";--paper-3:" . mix_hex($paper, $ink, .09) . ";--ink:$ink;--ink-2:" . mix_hex($ink, $paper, .15)
        . ";--brass:$acc;--brass-2:" . mix_hex($acc, '#ffffff', .2) . ";--brass-3:" . mix_hex($acc, '#ffffff', .5) . ";--night:$night;--night-2:" . mix_hex($night, '#ffffff', .04)
        . ";--serif:'$hf','Times New Roman',serif;--sans:'$bf','Helvetica Neue',Arial,sans-serif}"
        . "[data-theme=dark]{--paper:$night;--paper-2:" . mix_hex($night, '#ffffff', .03) . ";--paper-3:" . mix_hex($night, '#ffffff', .07) . ";--brass:" . mix_hex($acc, '#ffffff', .3) . ";--brass-2:" . mix_hex($acc, '#ffffff', .3) . ";--brass-3:" . mix_hex($acc, '#ffffff', .55) . "}";
    return '<link href="https://fonts.googleapis.com/css2?' . e($q) . '&display=swap" rel="stylesheet"><style>' . $css . '</style>';
}

function layout(array $c, string $page, string $title, string $desc, string $body, string $path = '/'): string
{
    $b = $c['business'];
    $nav = '';
    foreach ($c['nav'] as $n) {
        if (empty($n['show'])) continue;
        $cur = rtrim($n['url'], '/') === rtrim($path, '/') && $path !== '/' ? ' aria-current="page"' : '';
        $ext = is_external($n['url']) ? ' target="_blank" rel="noopener"' : '';
        $nav .= '<a href="' . e($n['url']) . '"' . $cur . $ext . '>' . e($n['label']) . '</a>';
    }
    $mnav = '<a href="/"><small>01</small>Home</a>';
    $i = 2;
    foreach ($c['nav'] as $n) {
        if (empty($n['show'])) continue;
        $mnav .= '<a href="' . e($n['url']) . '"><small>' . sprintf('%02d', $i++) . '</small>' . e($n['label']) . '</a>';
    }
    $bu = booking_url($c);
    $mnav .= '<a href="' . e($bu) . '"><small>' . sprintf('%02d', $i) . '</small>' . e($c['booking']['buttonText']) . '</a>';
    $promo = '';
    if (promo_active($c['promo'])) {
        $p = $c['promo'];
        $link = trim((string)($p['linkText'] ?? '')) !== '' ? ' <a href="' . e($p['linkUrl'] ?: '/book') . '">' . e($p['linkText']) . '</a>' : '';
        $promo = '<div class="promo" role="region" aria-label="Announcement"><p>' . e($p['text']) . $link . '</p><button type="button" class="promo-x" aria-label="Dismiss announcement">×</button></div>';
    }
    $site = rtrim((string)cfg('site_url') ?: ('https://' . ($_SERVER['HTTP_HOST'] ?? 'localhost')), '/');
    $logoL = e($c['logo']['light'] ?: '/img/logo-light-sm.png');
    $logoD = e($c['logo']['dark'] ?: ($c['logo']['light'] ?: '/img/logo-dark-sm.png'));
    $logoF = e($c['logo']['footer'] ?: $c['logo']['dark'] ?: '/img/logo-dark.webp');
    $ftrCta = '';
    if (!empty($c['sections']['footerCta']) && $page !== 'book') {
        $ftrCta = '<div class="ftr-cta"><div class="ftr-art" aria-hidden="true"><img src="/img/art/wine.webp" alt="" loading="lazy"><img src="/img/art/beer.webp" alt="" loading="lazy"><img src="/img/art/margarita.webp" alt="" loading="lazy"><img src="/img/art/booth.webp" alt="" loading="lazy"></div>'
            . '<p class="label">' . e($c['home']['footerLabel']) . '</p><h2 data-split>' . accent($c['home']['footerTitle']) . '</h2>'
            . '<div class="cta-row center-row">' . cta_button($c, 'btn btn-light') . '<a class="btn btn-line-light" href="sms:' . e($b['phone']) . '"><span>Text ' . e($b['phoneDisplay']) . '</span></a></div></div>';
    }
    $social = '';
    foreach (['instagram' => 'Instagram', 'facebook' => 'Facebook', 'tiktok' => 'TikTok'] as $k => $label) {
        if (!empty($b[$k])) $social .= '<li><a href="' . e($b[$k]) . '" target="_blank" rel="noopener">' . $label . '</a></li>';
    }
    $schema = json_encode(['@context' => 'https://schema.org', '@type' => 'LocalBusiness', 'name' => $b['name'], 'url' => $site . '/', 'telephone' => $b['phone'], 'email' => $b['email'],
        'address' => ['@type' => 'PostalAddress', 'addressLocality' => 'East Wenatchee', 'addressRegion' => 'WA', 'addressCountry' => 'US'], 'areaServed' => 'North Central Washington',
        'sameAs' => array_values(array_filter([$b['instagram'] ?? '', $b['facebook'] ?? '', $b['tiktok'] ?? '']))], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG);
    ob_start(); ?>
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?= e($title) ?></title>
<meta name="description" content="<?= e($desc) ?>">
<link rel="canonical" href="<?= e($site . $path) ?>">
<script>document.documentElement.classList.add('js');try{if(localStorage.getItem('theme')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}</script>
<meta name="theme-color" content="<?= e(valid_hex($c['theme']['paper'] ?? '', '#f5f1e8')) ?>">
<meta property="og:type" content="website">
<meta property="og:title" content="<?= e($title) ?>">
<meta property="og:description" content="<?= e($desc) ?>">
<meta property="og:image" content="<?= e($site) ?>/img/og.jpg">
<meta property="og:url" content="<?= e($site . $path) ?>">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/favicon.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="/styles.css?v=<?= e((string)@filemtime(TS_ROOT . '/styles.css')) ?>">
<?= theme_head($c) ?>
<script type="application/ld+json"><?= $schema ?></script>
</head>
<body class="pg-<?= e($page) ?>">
<a class="skip" href="#main">Skip to content</a>
<?= $promo ?>
<header class="hdr">
  <div class="hdr-in">
    <nav class="nav" aria-label="Main"><?= $nav ?></nav>
    <button class="menu-btn" aria-label="Open menu" aria-expanded="false" aria-controls="menu"><span></span><span></span><em>Menu</em></button>
    <a href="/" class="brand" aria-label="<?= e($b['name']) ?>, home">
      <img class="logo-light" src="<?= $logoL ?>" alt="<?= e($b['name']) ?>" height="74">
      <img class="logo-dark" src="<?= $logoD ?>" alt="" height="74">
    </a>
    <div class="hdr-r">
      <a href="tel:<?= e($b['phone']) ?>" class="hdr-phone"><?= e($b['phoneDisplay']) ?></a>
      <button type="button" class="theme" aria-label="Switch to dark mode" title="Light / dark">
        <svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>
        <svg class="i-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
      </button>
      <?= cta_button($c, 'btn btn-sm hdr-cta', $c['booking']['headerButtonText'] ?: 'Reserve') ?>
    </div>
  </div>
</header>
<div class="menu" id="menu" aria-hidden="true">
  <div class="menu-in">
    <nav class="menu-links" aria-label="Mobile"><?= $mnav ?></nav>
    <div class="menu-foot">
      <a href="tel:<?= e($b['phone']) ?>"><?= e($b['phoneDisplay']) ?></a>
      <a href="sms:<?= e($b['phone']) ?>">Text us</a>
      <a href="mailto:<?= e($b['email']) ?>"><?= e($b['email']) ?></a>
    </div>
  </div>
</div>
<main id="main">
<?= $body ?>
</main>
<footer class="ftr">
  <div class="wrap">
    <?= $ftrCta ?>
    <div class="ftr-in">
      <div class="ftr-brand">
        <img class="ftr-logo" src="<?= $logoF ?>" alt="<?= e($b['name']) ?>" loading="lazy">
        <p><?= e($b['footerText']) ?></p>
      </div>
      <div><h4>Explore</h4><ul><?php foreach ($c['nav'] as $n) if (!empty($n['show'])) echo '<li><a href="' . e($n['url']) . '">' . e($n['label']) . '</a></li>'; ?></ul></div>
      <div><h4>Contact</h4><ul>
        <li><a href="tel:<?= e($b['phone']) ?>"><?= e($b['phoneDisplay']) ?></a></li>
        <li><a href="sms:<?= e($b['phone']) ?>">Text us</a></li>
        <li><a href="mailto:<?= e($b['email']) ?>"><?= e($b['email']) ?></a></li>
        <li><?= e($b['city']) ?></li>
      </ul></div>
      <?php if ($social): ?><div><h4>Follow</h4><ul><?= $social ?></ul></div><?php endif; ?>
    </div>
    <div class="ftr-bottom">
      <div>
        <p>© <span id="yr"><?= date('Y') ?></span> <?= e($b['name']) ?>. All rights reserved.</p>
        <p class="credit">Designed by <a href="https://logoorbit.net" target="_blank" rel="noopener" aria-label="LogoOrbit website"><img src="/img/logoorbit.png" alt="" width="96" height="80" loading="lazy">LogoOrbit</a></p>
      </div>
      <p>Service for guests 21 and over. Please drink responsibly.</p>
    </div>
  </div>
</footer>
<nav class="mbar" aria-label="Quick contact">
  <a href="sms:<?= e($b['phone']) ?>">Text us</a>
  <a href="<?= e($bu) ?>" class="mbar-main"><?= e($c['booking']['buttonText']) ?></a>
</nav>
<?= ts_data($c) ?>
<script src="/main.js?v=<?= e((string)@filemtime(TS_ROOT . '/main.js')) ?>" defer></script>
</body>
</html>
<?php
    return (string)ob_get_clean();
}

/* =========================== Pages =========================== */

function review_card(array $r): string
{
    $t = (string)$r['text'];
    if (mb_strlen($t) > 230) $t = mb_substr($t, 0, (int)mb_strrpos(mb_substr($t, 0, 220), ' ')) . '…';
    return '<figure class="rc"><div class="rv-stars" role="img" aria-label="5 out of 5 stars">' . str_repeat(star_svg(), 5) . '</div><blockquote>' . e($t) . '</blockquote>'
        . '<figcaption>' . avatar_html($r) . '<span><b>' . e($r['name']) . '</b><small>' . e($r['kind']) . ' · ' . e($r['date']) . '</small></span><span class="g-badge" title="Google review">G</span></figcaption></figure>';
}

function page_home(array $c): string
{
    $h = $c['home'];
    $sec = $c['sections'];
    $services = shown($c['services']);
    $reviews = shown($c['reviews']);
    $n = 0;
    $num = function () use (&$n) { return sprintf('%02d', ++$n); };
    $out = '<section class="hero"><div class="hero-in"><div class="hero-copy"><p class="label">' . e($h['eyebrow']) . '</p>'
        . '<h1 data-split>' . accent($h['headline']) . '</h1><p class="hero-lead">' . e($h['lead']) . '</p>'
        . '<div class="cta-row">' . cta_button($c) . '<a class="tlink" href="/pricing">View the menu &amp; prices</a></div>';
    if ($reviews) {
        $avs = implode('', array_map(fn($r) => '<img src="' . e($r['avatar']) . '" alt="">', array_slice(array_filter($reviews, fn($r) => !empty($r['avatar'])), 0, 4)));
        $out .= '<a class="proof" href="/reviews"><span class="av-stack" aria-hidden="true">' . $avs . '</span><span><b>5.0 on Google</b> · Read what couples and hosts say</span></a>';
    }
    $out .= '</div><div class="hero-media"><figure class="hero-main"><img src="' . e($h['heroImage']) . '" alt="' . e($c['business']['name']) . '" width="1000" height="750" fetchpriority="high"></figure>'
        . ($h['heroInset'] ? '<figure class="hero-inset"><img src="' . e($h['heroInset']) . '" alt="" width="600" height="600"></figure>' : '')
        . '</div></div><div class="hero-foot wrap"><span>Weddings</span><span>Corporate events</span><span>Birthdays</span><span>Private celebrations</span>'
        . (!empty($sec['logoAnimation']) ? '<a href="#story" class="scroll-cue" aria-label="Scroll to continue"><i></i></a>' : '') . '</div></section>';

    if (!empty($sec['logoAnimation'])) {
        $out .= '<section class="logo-scroll" id="story" aria-label="Tip &amp; Sip"><div class="ls-sticky"><div class="ls-bubbles" aria-hidden="true"></div>'
            . '<p class="ls-kicker" aria-hidden="true"><span data-w="0">Wine.</span> <span data-w="1">Beer.</span> <span data-w="2">Cocktails.</span> <span data-w="3">Photos.</span></p>'
            . '<div class="ls-logo" aria-hidden="true"><img class="ls-item" data-k="wine" src="/img/art/wine.webp" alt=""><img class="ls-item" data-k="beer" src="/img/art/beer.webp" alt=""><img class="ls-item" data-k="booth" src="/img/art/booth.webp" alt=""><img class="ls-item" data-k="margarita" src="/img/art/margarita.webp" alt="">'
            . '<div class="ls-script"><img src="/img/art/logo-script.webp" alt=""></div><img class="ls-tag" src="/img/art/logo-tagline.webp" alt=""></div>'
            . '<p class="ls-caption">One family. One bar. Every detail handled.</p></div></section>';
    }
    if (!empty($sec['statement'])) {
        $out .= '<section class="sec statement"><div class="wrap st-in"><div><p class="label"><span>' . $num() . '</span>The house</p>'
            . '<p class="st-text" data-words>' . e($h['statement']) . '</p><p class="st-sign">Trina &amp; family · <a class="tlink" href="/reviews">5.0 on Google</a></p></div>'
            . ($h['statementImage'] ? '<figure class="st-img"><img src="' . e($h['statementImage']) . '" alt="" loading="lazy"></figure>' : '') . '</div></section>';
    }
    if (!empty($sec['services']) && $services) {
        $tiles = '';
        foreach ($services as $i => $s) {
            $tiles .= '<a class="tile" href="/services#' . e($s['id']) . '"><img src="' . e($s['image']) . '" alt="' . e($s['imageAlt'] ?? $s['name']) . '" loading="lazy"><span class="tile-n">' . sprintf('%02d', $i + 1) . '</span><span class="tile-t"><b>' . e($s['name']) . '</b><small>' . e($s['from']) . '</small></span></a>';
        }
        $words = [1 => 'One way', 2 => 'Two ways', 3 => 'Three ways', 4 => 'Four ways', 5 => 'Five ways', 6 => 'Six ways'][count($services)] ?? 'Ways';
        $out .= '<section class="sec services-index"><div class="wrap"><div class="sec-top split"><div><p class="label"><span>' . $num() . '</span>What we bring</p><h2 data-split>' . $words . ' to celebrate</h2></div>'
            . '<a class="tlink" href="/services">Explore services</a></div><div class="tiles">' . $tiles . '</div></div></section>';
    }
    if (!empty($sec['menu']) && $services) {
        $rows = '';
        foreach ($services as $s) {
            if (empty($s['packages'])) {
                $rows .= '<li><a href="/pricing#' . e($s['id']) . '"><span class="ml-name">' . e($s['name']) . '<small>' . e($s['terms']) . '</small></span><span class="ml-dots"></span><b>On request</b></a></li>';
                continue;
            }
            foreach ($s['packages'] as $p) {
                $rows .= '<li><a href="/pricing#' . e($s['id']) . '"><span class="ml-name">' . e($s['name']) . '<small>' . e($p['label'] . ' · ' . $p['title']) . '</small></span><span class="ml-dots"></span><b>' . e($p['price']) . (!empty($p['per']) ? '<small> ' . e($p['per']) . '</small>' : '') . '</b></a></li>';
            }
        }
        $out .= '<section class="menu-sec"><div class="wrap menu-wrap"><div class="menu-art" aria-hidden="true"><img class="ma-1" src="/img/art/wine.webp" alt=""><img class="ma-3" src="/img/art/beer.webp" alt=""><img class="ma-2" src="/img/art/margarita.webp" alt=""></div>'
            . '<div class="menu-board"><p class="label"><span>' . $num() . '</span>The menu</p><h2 data-split>Starting prices</h2><p class="menu-sub">Every bar package includes two certified bartenders, liquor liability insurance and menu planning.</p>'
            . '<ul class="menu-list">' . $rows . '</ul><a class="btn btn-light" href="/pricing"><span>Compare every package</span></a></div></div></section>';
    }
    if (!empty($sec['details'])) {
        $out .= '<section class="sec feature"><div class="wrap ft-in"><div class="ft-media"><figure class="ft-a"><img src="/img/photos/g03.webp" alt="Couple with drinks at the white portable bar" loading="lazy"></figure><figure class="ft-b"><img src="/img/stock/pour.webp" alt="Cocktails being poured into coupe glasses" loading="lazy"></figure></div>'
            . '<div class="ft-copy"><p class="label"><span>' . $num() . '</span>The details</p><h2 data-split>' . accent($h['detailsTitle']) . '</h2><p>' . e($h['detailsText']) . '</p>'
            . '<ol class="ft-list"><li><b>Certified &amp; insured</b><span>MAST12 certified bartenders, general and liquor liability coverage.</span></li><li><b>A menu made for you</b><span>Signature cocktails built around your tastes and your colours.</span></li><li><b>A considered shopping list</b><span>Exact quantities for your guest count, so nothing runs short.</span></li><li><b>Set, served, cleared</b><span>We arrive early and leave the bar area as we found it.</span></li></ol></div></div></section>';
    }
    if (!empty($sec['team']) && !empty($c['team'])) {
        $out .= '<section class="sec team-sec"><div class="wrap"><div class="sec-top"><p class="label"><span>' . $num() . '</span>The family</p><h2 data-split>Meet the team</h2></div>' . team_grid($c['team']) . '</div></section>';
    }
    if (!empty($sec['reviews']) && $reviews) {
        $half = (int)ceil(count($reviews) / 2);
        $row = fn($list) => '<div class="marquee' . '"><div class="mq-track">' . str_repeat(implode('', array_map('review_card', $list)), 2) . '</div></div>';
        $rows = $row(array_slice($reviews, 0, $half)) . (count($reviews) > 1 ? str_replace('class="marquee"', 'class="marquee rev-dir"', $row(array_slice($reviews, $half))) : '');
        $out .= '<section class="sec testimonials"><div class="wrap"><div class="sec-top split"><div><p class="label"><span>' . $num() . '</span>In their words</p><h2 data-split>Loved by couples &amp; hosts</h2></div><a class="tlink" href="/reviews">Read every review</a></div></div>' . $rows . '</section>';
    }
    if (!empty($sec['gallery']) && count($c['gallery']) >= 5) {
        $g = array_slice($c['gallery'], 0, 5);
        $labels = array_map(fn($x) => $x['caption'], $g);
        $items = '';
        foreach ($g as $i => $x) {
            $items .= '<a href="/gallery" class="jr jr-' . ($i + 1) . '"><figure><img src="' . e($x['src']) . '" alt="' . e($x['caption']) . '" loading="lazy"></figure><span>' . e(mb_strimwidth($labels[$i], 0, 40, '…')) . '</span></a>';
        }
        $out .= '<section class="sec journal"><div class="wrap"><div class="sec-top split"><div><p class="label"><span>' . $num() . '</span>Recent celebrations</p><h2 data-split>From the gallery</h2></div><a class="tlink" href="/gallery">View the full gallery</a></div><div class="jr-grid">' . $items . '</div></div></section>';
    }
    $posts = published_posts($c);
    if (!empty($sec['journal']) && $posts) {
        $out .= '<section class="sec"><div class="wrap"><div class="sec-top split"><div><p class="label"><span>' . $num() . '</span>Journal</p><h2 data-split>Notes from behind the bar</h2></div><a class="tlink" href="/journal">Read the journal</a></div>' . post_grid(array_slice($posts, 0, 3)) . '</div></section>';
    }
    return $out;
}

function team_grid(array $team): string
{
    $o = '<div class="team">';
    foreach ($team as $m) {
        if (isset($m['show']) && !$m['show']) continue;
        $o .= '<article class="tm">' . (!empty($m['photo']) ? '<figure><img src="' . e($m['photo']) . '" alt="' . e($m['name']) . '" loading="lazy"></figure>' : '')
            . '<h3>' . e($m['name']) . '</h3>' . (!empty($m['role']) ? '<p class="tm-role">' . e($m['role']) . '</p>' : '') . (!empty($m['bio']) ? '<p>' . e($m['bio']) . '</p>' : '') . '</article>';
    }
    return $o . '</div>';
}

function published_posts(array $c): array
{
    $p = array_values(array_filter($c['posts'] ?? [], fn($x) => !empty($x['published']) && ($x['date'] ?? '') <= date('Y-m-d')));
    usort($p, fn($a, $b) => strcmp($b['date'] ?? '', $a['date'] ?? ''));
    return $p;
}

function post_grid(array $posts): string
{
    $o = '<div class="posts">';
    foreach ($posts as $p) {
        $o .= '<a class="post-card" href="/journal/' . e($p['slug']) . '">' . (!empty($p['image']) ? '<figure><img src="' . e($p['image']) . '" alt="" loading="lazy"></figure>' : '')
            . '<span class="post-date">' . e(fmt_date($p['date'] ?? '')) . '</span><h3>' . e($p['title']) . '</h3>' . (!empty($p['excerpt']) ? '<p>' . e($p['excerpt']) . '</p>' : '') . '</a>';
    }
    return $o . '</div>';
}

function page_services(array $c): string
{
    $services = shown($c['services']);
    $jump = '';
    $ch = '';
    foreach ($services as $i => $s) {
        $no = sprintf('%02d', $i + 1);
        $jump .= '<a href="#' . e($s['id']) . '"><small>' . $no . '</small>' . e($s['name']) . '</a>';
        $spec = '';
        foreach ($s['specs'] ?? [] as $sp) $spec .= '<li><span>' . e($sp['label']) . '</span>' . e($sp['value']) . '</li>';
        $price = preg_match('/\$[\d,]+/', (string)$s['from'], $m) ? 'From <b>' . e($m[0]) . '</b>' . (str_contains((string)$s['from'], '/hr') ? ' per hour' : '') : e($s['from']);
        $art = $s['art'] ?? '';
        $ch .= '<article id="' . e($s['id']) . '" class="ch"><figure class="ch-media"><img src="' . e($s['image']) . '" alt="' . e($s['imageAlt'] ?? $s['name']) . '" loading="lazy">'
            . ($art && str_contains($art, '/img/art/') ? '<img class="ch-art' . (str_contains($art, 'booth') ? ' ch-art-booth' : '') . '" src="' . e($art) . '" alt="" aria-hidden="true">' : '') . '</figure>'
            . '<div class="ch-copy"><p class="ch-n">' . $no . '</p><h2 data-split>' . e($s['title'] ?: $s['name']) . '</h2><p>' . e($s['description']) . '</p>'
            . ($spec ? '<ul class="spec">' . $spec . '</ul>' : '') . '<p class="ch-price">' . $price . '</p>'
            . '<div class="cta-row">' . (!empty($s['packages']) ? '<a class="btn btn-solid" href="/pricing#' . e($s['id']) . '"><span>View packages</span></a><a class="tlink" href="/book?service=' . rawurlencode($s['tabName'] ?: $s['name']) . '">Check your date</a>' : '<a class="btn btn-solid" href="/book?service=' . rawurlencode($s['tabName'] ?: $s['name']) . '"><span>Enquire</span></a>') . '</div></div></article>';
    }
    return page_hero('02', 'Services', 'The bar, and everything around it', 'A vintage horse trailer, two portable bars, a photo booth and an audio guestbook. Choose one, or let us bring them all.', '/img/stock/pour.webp', 'Cocktails being poured into coupe glasses')
        . '<nav class="jump" aria-label="Services on this page"><div class="wrap jump-in">' . $jump . '</div></nav>'
        . '<section class="sec chapters"><div class="wrap">' . $ch . '</div></section>'
        . '<section class="sec process"><div class="wrap"><div class="sec-top"><p class="label"><span>—</span>How it works</p><h2 data-split>From first message to last call</h2></div><ol class="steps">'
        . '<li><b>01</b><h3>Enquire</h3><p>Share your date, venue and guest count. We confirm availability and suggest the right package.</p></li>'
        . '<li><b>02</b><h3>Reserve</h3><p>Sign the contract and place a 50% non-refundable deposit. The balance is due 30 days before.</p></li>'
        . '<li><b>03</b><h3>Design the menu</h3><p>We compose your menu and signature cocktails, then send a shopping list with quantities.</p></li>'
        . '<li><b>04</b><h3>Celebrate</h3><p>We arrive early, set up, serve your guests and clear the bar. You enjoy every moment.</p></li></ol></div></section>';
}

function page_pricing(array $c): string
{
    $quotes = '';
    foreach (array_slice(shown($c['reviews']), 0, 3) as $r) {
        $t = (string)$r['text'];
        if (mb_strlen($t) > 170) $t = mb_substr($t, 0, (int)mb_strrpos(mb_substr($t, 0, 165), ' ')) . '…';
        $quotes .= '<figure class="rv"><div class="rv-stars" role="img" aria-label="5 out of 5 stars">' . str_repeat(star_svg(), 5) . '</div><blockquote>' . e($t) . '</blockquote><figcaption>' . avatar_html($r) . '<span><b>' . e($r['name']) . '</b><small>' . e($r['kind']) . '</small></span></figcaption></figure>';
    }
    return page_hero('03', 'Pricing', 'Packages & pricing', 'Clear starting prices, two bartenders with every bar package, and nothing left to chance on the day.', '/img/stock/margaritas.webp', 'Two margaritas on a bar with lime garnish')
        . '<section id="packages" class="sec pkg-sec"><div class="wrap"><div class="sec-top"><p class="label"><span>—</span>The packages</p><h2 data-split>Choose a service</h2></div><div class="svc-tabs" role="tablist" aria-label="Services"></div><div id="panels"></div>'
        . '<p class="fine">All prices are starting rates. Travel within 30 miles of East Wenatchee is included; beyond that, $1 per mile round trip, up to three hours away. Additional hours and add-ons on request.</p></div></section>'
        . '<section class="sec how-bar"><div class="wrap"><div class="sec-top split"><div><p class="label"><span>—</span>How our bar works</p><h2 data-split>You choose the drinks. We handle everything else.</h2></div><p class="sec-note">Washington State law doesn’t allow mobile bartenders to sell alcohol, so we work as a dry hire bar. You pay store prices, not bar markups.</p></div>'
        . '<ol class="hb-grid"><li class="hb"><div class="hb-art" aria-hidden="true"><img src="/img/art/wine.webp" alt=""><img src="/img/art/beer.webp" alt=""></div><b>I.</b><h3>You provide the alcohol</h3><p>Beer, wine, champagne and spirits for your menu, bought by you or a third party.</p></li>'
        . '<li class="hb"><div class="hb-art" aria-hidden="true"><svg viewBox="0 0 120 140"><rect x="22" y="12" width="76" height="116"/><path d="M40 40h40M40 60h40M40 80h28M40 100h34"/><path class="hb-tick" d="M29 38l3 3 5-6M29 58l3 3 5-6M29 78l3 3 5-6M29 98l3 3 5-6"/></svg></div><b>II.</b><h3>We send a shopping list</h3><p>Exact quantities for your guest count and menu, so nothing runs short and nothing goes to waste.</p></li>'
        . '<li class="hb"><div class="hb-art" aria-hidden="true"><img src="/img/art/margarita.webp" alt=""></div><b>III.</b><h3>We bring the rest</h3><p>Bar, bartenders, ice, mixers, garnishes, drinkware, lighting and décor, according to your package.</p></li></ol></div></section>'
        . '<section class="sec included-sec"><div class="wrap included"><h2 data-split>Every bar package includes</h2><ul><li><b>Two certified bartenders</b><span>MAST12 certified, warm and quick.</span></li><li><b>Full insurance</b><span>General and liquor liability coverage.</span></li><li><b>Menu planning</b><span>With an alcohol ordering guide.</span></li><li><b>Setup &amp; breakdown</b><span>We arrive early and leave the bar area clean.</span></li></ul></div></section>'
        . '<section class="sec bundle-sec"><div class="wrap bundle"><img class="bundle-art" src="/img/art/booth-navy.webp" alt="" aria-hidden="true"><div><p class="label"><span>—</span>Bundle &amp; save</p><h2 data-split>Add the photo booth to any bar package</h2><p>Take $10 off the photo booth when it joins a bar package. We keep a single booth, so reserve early.</p><div class="cta-row"><a class="btn btn-solid" href="/book?service=Photo%20booth"><span>Bundle my booking</span></a><a class="tlink" href="#booth">See booth packages</a></div></div></div></section>'
        . ($quotes ? '<section class="sec"><div class="wrap"><div class="sec-top center"><p class="label"><span>—</span>Worth every glass</p><h2 data-split>What clients say</h2></div><div class="rv-row">' . $quotes . '</div></div></section>' : '');
}

function page_gallery(array $c): string
{
    $tiles = '';
    $cats = [];
    foreach ($c['gallery'] as $g) {
        foreach (preg_split('/[\s,]+/', trim((string)($g['cats'] ?? ''))) as $k) if ($k !== '') $cats[$k] = true;
        $tiles .= '<button type="button" class="gi" data-cat="' . e($g['cats'] ?? '') . '" data-full="' . e($g['src']) . '"><img src="' . e($g['src']) . '" alt="' . e($g['caption']) . '" loading="lazy"><span class="gi-cap">' . e($g['caption']) . '</span></button>';
    }
    $names = ['trailer' => 'Trailer bar', 'portable' => 'Portable bars', 'booth' => 'Photo booth', 'cocktails' => 'Cocktails', 'wedding' => 'Weddings'];
    $filters = '<button type="button" aria-pressed="true" data-f="all">All</button>';
    foreach (array_keys($cats) as $k) $filters .= '<button type="button" aria-pressed="false" data-f="' . e($k) . '">' . e($names[$k] ?? ucfirst($k)) . '</button>';
    $b = $c['business'];
    $social = '';
    foreach (['instagram' => 'Instagram', 'facebook' => 'Facebook', 'tiktok' => 'TikTok'] as $k => $l) if (!empty($b[$k])) $social .= '<a class="tlink" href="' . e($b[$k]) . '" target="_blank" rel="noopener">' . $l . '</a>';
    return page_hero('04', 'Gallery', 'Recent celebrations', 'Weddings, company parties and gatherings across North Central Washington. Select any photograph to view it in full.')
        . '<section class="sec gal-sec"><div class="wrap">' . (count($cats) > 1 ? '<div class="filters" role="group" aria-label="Filter photos">' . $filters . '</div>' : '')
        . '<div class="gallery">' . $tiles . '</div>' . ($social ? '<div class="social-row"><p class="label"><span>—</span>Follow along</p>' . $social . '</div>' : '') . '</div></section>';
}

function page_reviews(array $c): string
{
    $list = '';
    $avs = '';
    foreach (shown($c['reviews']) as $r) {
        $list .= '<figure class="rv"><div class="rv-stars" role="img" aria-label="5 out of 5 stars">' . str_repeat(star_svg(), 5) . '</div><blockquote>' . e($r['text']) . '</blockquote><figcaption>' . avatar_html($r) . '<span><b>' . e($r['name']) . '</b><small>' . e($r['kind']) . ' · ' . e($r['date']) . '</small></span></figcaption></figure>';
        if (!empty($r['avatar']) && substr_count($avs, '<img') < 6) $avs .= '<img src="' . e($r['avatar']) . '" alt="">';
    }
    return page_hero('05', 'Reviews', 'In their words', 'Every review here comes from Google, written by the couples, hosts and companies we have served.', '/img/stock/friends-toast.webp', 'Friends raising glasses at a wedding')
        . '<section class="sec"><div class="wrap"><div class="rating"><b>5.0</b><div><span class="stars-txt big">★★★★★</span><p>Average Google rating, across every review</p><span class="av-stack" aria-hidden="true">' . $avs . '</span></div></div><div class="rv-list">' . $list . '</div></div></section>';
}

function page_faq(array $c): string
{
    $items = '';
    foreach ($c['faq'] as $f) $items .= '<details><summary>' . e($f['q']) . '</summary><div>' . md($f['a']) . '</div></details>';
    $b = $c['business'];
    return page_hero('06', 'FAQ', 'Questions, answered', 'Everything worth knowing before your celebration. Anything else, call or text <a class="tlink" href="tel:' . e($b['phone']) . '">' . e($b['phoneDisplay']) . '</a>.')
        . '<section class="sec"><div class="wrap faq-wrap"><div class="faq-intro"><img class="faq-art" src="/img/art/wine.webp" alt="" aria-hidden="true"><p>We reply quickly. If your question isn’t here, send us a note and we’ll be in touch.</p>' . cta_button($c, 'btn btn-solid', 'Ask us directly') . '</div>'
        . '<div class="faq">' . $items . '</div></div></section>';
}

function faq_schema(array $c): string
{
    $items = array_map(fn($f) => ['@type' => 'Question', 'name' => $f['q'], 'acceptedAnswer' => ['@type' => 'Answer', 'text' => trim(strip_tags(md($f['a'])))]], $c['faq']);
    return '<script type="application/ld+json">' . json_encode(['@context' => 'https://schema.org', '@type' => 'FAQPage', 'mainEntity' => $items], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) . '</script>';
}

function page_book(array $c): string
{
    $b = $c['business'];
    $chips = '';
    foreach (shown($c['services']) as $s) {
        $v = $s['tabName'] ?: $s['name'];
        $chips .= '<label><input type="checkbox" name="svc" value="' . e($v) . '"><span>' . e($v) . '</span></label>';
    }
    $ext = trim((string)$c['booking']['url']);
    $extBtn = $ext !== '' && is_external($ext) ? '<a class="btn btn-line" href="' . e($ext) . '" target="_blank" rel="noopener"><span>Book online</span></a>' : '';
    $booked = array_values(array_filter($c['booked'] ?? [], fn($d) => $d >= date('Y-m-d')));
    sort($booked);
    $bookedHtml = '';
    if ($booked) {
        $bookedHtml = '<div class="booked"><p class="label"><span>—</span>Already reserved</p><ul>' . implode('', array_map(fn($d) => '<li>' . e(date('D, M j, Y', strtotime($d))) . '</li>', array_slice($booked, 0, 18))) . '</ul></div>';
    }
    return page_hero('07', 'Reservations', 'Let’s make it memorable', 'Share your date and a few details. We’ll reply with availability and a considered quote.')
        . '<section id="contact" class="sec book-sec"><div class="wrap contact"><aside class="c-info"><figure class="c-img"><img src="/img/photos/g13.webp" alt="Floral welcome sign by the trailer bar" loading="lazy"></figure>'
        . '<dl><div><dt>Call or text</dt><dd><a href="tel:' . e($b['phone']) . '">' . e($b['phoneDisplay']) . '</a></dd></div><div><dt>Email</dt><dd><a href="mailto:' . e($b['email']) . '">' . e($b['email']) . '</a> <button type="button" class="copy" data-copy="' . e($b['email']) . '">Copy</button></dd></div>'
        . '<div><dt>Based in</dt><dd>' . e($b['city']) . '</dd></div><div><dt>Service area</dt><dd>' . e($b['area']) . '</dd></div></dl>'
        . '<div class="cta-row"><a class="btn" href="sms:' . e($b['phone']) . '"><span>Text us</span></a>' . $extBtn . '</div>'
        . '<ol class="mini-steps"><li><b>01</b>Send your details</li><li><b>02</b>Receive your quote</li><li><b>03</b>Hold your date with a 50% deposit</li></ol>' . $bookedHtml . '</aside>'
        . '<form class="form" id="quote" novalidate><div class="row2"><label>Your name<input name="name" autocomplete="name" required maxlength="120"></label><label>Email<input name="email" type="email" autocomplete="email" required maxlength="160"></label></div>'
        . '<div class="row2"><label><span>Phone <small>(optional)</small></span><input name="phone" type="tel" autocomplete="tel" maxlength="40"></label><label>Event date<input name="date" type="date" required></label></div>'
        . '<p class="date-note" role="status" hidden></p>'
        . '<div class="row2"><label>Event type<select name="type"><option>Wedding</option><option>Corporate event</option><option>Birthday</option><option>Private celebration</option><option>Other</option></select></label><label>Number of guests<input name="guests" type="number" min="1" inputmode="numeric"></label></div>'
        . '<label>Venue / city<input name="venue" placeholder="e.g. Wenatchee, Leavenworth, Chelan" maxlength="160"></label>'
        . '<fieldset><legend>I’m interested in</legend><div class="chips">' . $chips . '</div></fieldset>'
        . '<label>Tell us about your event<textarea name="msg" rows="4" maxlength="4000" placeholder="Package you’re considering, drink ideas, colors, timeline…"></textarea></label>'
        . '<label class="hp" aria-hidden="true">Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label>'
        . '<p class="err" role="alert" hidden></p><button class="btn btn-solid btn-full" type="submit"><span>Request my quote</span></button><p class="hint">We usually reply within a day.</p></form></div></section>';
}

function page_journal(array $c): string
{
    $posts = published_posts($c);
    return page_hero('—', 'Journal', 'Notes from behind the bar', 'Event recaps, cocktail ideas and planning tips from the Tip &amp; Sip family.')
        . '<section class="sec"><div class="wrap">' . ($posts ? post_grid($posts) : '<p class="empty">New stories are on their way.</p>') . '</div></section>';
}

function page_post(array $c, array $p): string
{
    return '<article class="post"><header class="ph"><div class="wrap ph-in post-head"><p class="label"><span>' . e(fmt_date($p['date'] ?? '')) . '</span>Journal</p><h1 data-split>' . accent($p['title']) . '</h1>'
        . (!empty($p['excerpt']) ? '<p class="ph-lead">' . e($p['excerpt']) . '</p>' : '') . '</div>' . (!empty($p['image']) ? '<figure class="ph-img"><img src="' . e($p['image']) . '" alt="" fetchpriority="high"></figure>' : '') . '</header>'
        . '<section class="sec"><div class="wrap prose">' . md($p['body'] ?? '') . '<p class="post-back"><a class="tlink" href="/journal">Back to the journal</a></p></div></section></article>';
}

function page_custom(array $c, array $p): string
{
    $tpl = $p['template'] ?? 'standard';
    $body = '<div class="prose">' . md($p['body'] ?? '') . '</div>';
    $cta = '<div class="cta-row page-cta">' . cta_button($c) . '<a class="tlink" href="/pricing">View pricing</a></div>';
    if ($tpl === 'feature') {
        return '<section class="pg-feature" style="--hero:url(' . e($p['image'] ?? '') . ')"><div class="wrap"><p class="label">' . e($p['eyebrow'] ?? '') . '</p><h1 data-split>' . accent($p['title']) . '</h1>'
            . (!empty($p['intro']) ? '<p class="ph-lead">' . e($p['intro']) . '</p>' : '') . '</div></section><section class="sec"><div class="wrap">' . $body . $cta . '</div></section>';
    }
    $extra = '';
    if ($tpl === 'packages') {
        $ids = array_filter(array_map('trim', explode(',', (string)($p['services'] ?? ''))));
        $tiles = '';
        foreach (shown($c['services']) as $i => $s) {
            if ($ids && !in_array($s['id'], $ids, true)) continue;
            $tiles .= '<a class="tile" href="/pricing#' . e($s['id']) . '"><img src="' . e($s['image']) . '" alt="" loading="lazy"><span class="tile-n">' . sprintf('%02d', $i + 1) . '</span><span class="tile-t"><b>' . e($s['name']) . '</b><small>' . e($s['from']) . '</small></span></a>';
        }
        $extra = '<div class="tiles page-tiles">' . $tiles . '</div>';
    }
    return page_hero('—', $p['eyebrow'] ?? '', $p['title'], e($p['intro'] ?? ''), $p['image'] ?? '')
        . '<section class="sec"><div class="wrap">' . $body . $extra . $cta . '</div></section>';
}

function page_404(): string
{
    return '<section class="ph"><div class="wrap ph-in"><p class="label"><span>404</span>Not found</p><h1>This page has wandered off.</h1><p class="ph-lead"><a class="tlink" href="/">Return home</a></p></div></section>';
}
