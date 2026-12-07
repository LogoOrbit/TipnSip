<?php
// Tip & Sip — public site router. All page URLs land here (see .htaccess).
declare(strict_types=1);
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/views.php';

$path = '/' . trim(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/', '/');
$path = preg_replace('~\.html$~', '', $path);
if ($path === '/index') $path = '/';
$c = content();

/* ---------- Quote request endpoint ---------- */
if ($path === '/api/quote') {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') json_out(['ok' => false, 'error' => 'Method not allowed'], 405);
    $in = json_decode((string)file_get_contents('php://input'), true) ?: $_POST;
    if (!empty($in['website'])) json_out(['ok' => true]); // honeypot: quietly ignore bots
    if (!rate_ok('quote', 6, 600)) json_out(['ok' => false, 'error' => 'Too many requests. Please call or text us instead.'], 429);
    $f = fn($k, $n = 200) => mb_substr(trim((string)($in[$k] ?? '')), 0, $n);
    $lead = ['name' => $f('name', 120), 'email' => $f('email', 160), 'phone' => $f('phone', 40), 'event_date' => $f('date', 20),
        'event_type' => $f('type', 60), 'guests' => $f('guests', 10), 'venue' => $f('venue', 160), 'services' => $f('services', 300), 'message' => $f('msg', 4000)];
    if ($lead['name'] === '' || !filter_var($lead['email'], FILTER_VALIDATE_EMAIL)) json_out(['ok' => false, 'error' => 'Please add your name and a valid email.'], 422);
    if ($lead['event_date'] !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $lead['event_date'])) $lead['event_date'] = '';
    db()->prepare('INSERT INTO leads (created_at, name, email, phone, event_date, event_type, guests, venue, services, message, ip) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
        ->execute([date('c'), $lead['name'], $lead['email'], $lead['phone'], $lead['event_date'], $lead['event_type'], $lead['guests'], $lead['venue'], $lead['services'], $lead['message'], client_ip()]);
    send_lead_email($lead, $c);
    json_out(['ok' => true]);
}

/* ---------- SEO files ---------- */
$site = rtrim((string)cfg('site_url') ?: ('https://' . ($_SERVER['HTTP_HOST'] ?? 'localhost')), '/');
if ($path === '/robots.txt') {
    header('Content-Type: text/plain');
    echo "User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: $site/sitemap.xml\n";
    exit;
}
if ($path === '/sitemap.xml') {
    header('Content-Type: application/xml; charset=utf-8');
    $urls = ['/', '/services', '/pricing', '/gallery', '/reviews', '/faq', '/book'];
    if (published_posts($c)) $urls[] = '/journal';
    foreach (published_posts($c) as $p) $urls[] = '/journal/' . $p['slug'];
    foreach ($c['pages'] as $p) if (!empty($p['show'])) $urls[] = '/' . $p['slug'];
    echo '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
    foreach ($urls as $u) echo '<url><loc>' . e($site . $u) . '</loc></url>';
    echo '</urlset>';
    exit;
}

/* ---------- Pages ---------- */
$name = $c['business']['name'];
$status = 200;
$extraHead = '';
switch ($path) {
    case '/':
        [$page, $title, $desc, $body] = ['index', "$name | Mobile Bar & Bartenders in East Wenatchee, WA", 'Family-owned mobile bar and licensed bartenders for weddings, corporate events and parties in North Central Washington. Vintage horse trailer bar, portable bars, photo booth and audio guestbook.', page_home($c)];
        break;
    case '/services':
        [$page, $title, $desc, $body] = ['services', 'Services | Mobile Bar, Bartenders, Photo Booth & Audio Guestbook | Tip & Sip', 'Vintage horse trailer bar, two portable bars with licensed bartenders, a luxury photo booth and an audio guestbook for events across North Central Washington.', page_services($c)];
        break;
    case '/pricing':
        [$page, $title, $desc, $body] = ['pricing', 'Pricing & Packages | Mobile Bar & Photo Booth | Tip & Sip', 'Mobile bar, portable bar and photo booth packages with clear starting prices. Dry hire bartending with licensed bartenders in North Central Washington.', page_pricing($c)];
        break;
    case '/gallery':
        [$page, $title, $desc, $body] = ['gallery', 'Gallery | Mobile Bar Weddings & Events | Tip & Sip', 'Photos of the Tip & Sip horse trailer bar, portable bars, signature cocktails and photo booth at weddings and events across North Central Washington.', page_gallery($c)];
        break;
    case '/reviews':
        [$page, $title, $desc, $body] = ['reviews', 'Reviews | 5-Star Mobile Bar & Bartenders | Tip & Sip', 'Read 5-star Google reviews from couples and hosts who booked Tip & Sip for weddings, birthdays and corporate events.', page_reviews($c)];
        break;
    case '/faq':
        [$page, $title, $desc, $body] = ['faq', 'FAQ | Mobile Bar Rental Questions | Tip & Sip', 'Answers about dry hire bartending, travel fees, booking deposits, venue requirements, cancellations, insurance and the photo booth.', page_faq($c)];
        break;
    case '/book':
        [$page, $title, $desc, $body] = ['book', 'Book Your Event | Free Mobile Bar Quote | Tip & Sip', 'Check availability and get a free quote for a mobile bar, bartenders, photo booth or audio guestbook.', page_book($c)];
        break;
    case '/journal':
        [$page, $title, $desc, $body] = ['journal', 'Journal | Tip & Sip', 'Event recaps, cocktail ideas and planning tips from Tip & Sip.', page_journal($c)];
        break;
    default:
        $found = null;
        if (preg_match('~^/journal/([a-z0-9-]+)$~', $path, $m)) {
            foreach (published_posts($c) as $p) if ($p['slug'] === $m[1]) $found = $p;
            if ($found) [$page, $title, $desc, $body] = ['post', $found['title'] . ' | Tip & Sip', $found['excerpt'] ?: $found['title'], page_post($c, $found)];
        } elseif (preg_match('~^/([a-z0-9-]+)$~', $path, $m)) {
            foreach ($c['pages'] as $p) if ($p['slug'] === $m[1] && !empty($p['show'])) $found = $p;
            if ($found) [$page, $title, $desc, $body] = ['page', $found['title'] . ' | Tip & Sip', $found['intro'] ?: $found['title'], page_custom($c, $found)];
        }
        if (!$found) {
            $status = 404;
            [$page, $title, $desc, $body] = ['404', 'Page not found | Tip & Sip', 'This page could not be found.', page_404()];
        }
}
http_response_code($status);
header('Content-Type: text/html; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
$html = layout($c, $page, $title, $desc, $body, $path);
if ($page === 'faq') $html = str_replace('</head>', faq_schema($c) . "\n</head>", $html);
echo $html;
