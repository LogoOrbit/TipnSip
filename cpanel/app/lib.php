<?php
// Tip & Sip — shared helpers: config, database, content, security, formatting.
declare(strict_types=1);

const TS_ROOT = __DIR__ . '/..';
date_default_timezone_set('America/Los_Angeles');

function cfg(?string $key = null)
{
    static $c = null;
    if ($c === null) {
        $file = __DIR__ . '/config.php';
        $c = is_file($file) ? (require $file) : [];
        $c += ['site_url' => '', 'admin_email' => '', 'admin_password_hash' => '', 'data_dir' => TS_ROOT . '/data', 'mail_from' => ''];
    }
    return $key === null ? $c : ($c[$key] ?? null);
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo) return $pdo;
    $dir = cfg('data_dir');
    if (!is_dir($dir)) mkdir($dir, 0750, true);
    $pdo = new PDO('sqlite:' . $dir . '/site.db', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $pdo->exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000;');
    $pdo->exec("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL, updated_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS revisions (id INTEGER PRIMARY KEY AUTOINCREMENT, content TEXT NOT NULL, created_at TEXT NOT NULL, note TEXT DEFAULT '');
        CREATE TABLE IF NOT EXISTS leads (id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL, name TEXT, email TEXT, phone TEXT,
            event_date TEXT, event_type TEXT, guests TEXT, venue TEXT, services TEXT, message TEXT, status TEXT DEFAULT 'new', notes TEXT DEFAULT '', ip TEXT DEFAULT '');
        CREATE TABLE IF NOT EXISTS attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT, ip TEXT, at INTEGER);");
    return $pdo;
}

function kv_get(string $k): ?string
{
    $s = db()->prepare('SELECT v FROM kv WHERE k = ?');
    $s->execute([$k]);
    $v = $s->fetchColumn();
    return $v === false ? null : $v;
}

function kv_set(string $k, string $v): void
{
    db()->prepare('INSERT INTO kv (k, v, updated_at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at')
        ->execute([$k, $v, date('c')]);
}

function default_content(): array
{
    return json_decode((string)file_get_contents(__DIR__ . '/content-default.json'), true) ?: [];
}

/** Current site content. Missing top-level keys (and missing keys inside objects) fall back to the defaults. */
function content(): array
{
    static $c = null;
    if ($c !== null) return $c;
    $def = default_content();
    $saved = json_decode(kv_get('content') ?? 'null', true);
    $c = is_array($saved) ? $saved : $def;
    foreach ($def as $k => $v) {
        if (!array_key_exists($k, $c)) $c[$k] = $v;
        elseif (is_array($v) && !array_is_list($v) && is_array($c[$k])) $c[$k] += $v;
    }
    return $c;
}

function save_content(array $c, string $note = ''): void
{
    $json = json_encode($c, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $prev = kv_get('content');
    if ($prev !== null && $prev !== $json) {
        db()->prepare('INSERT INTO revisions (content, created_at, note) VALUES (?, ?, ?)')->execute([$prev, date('c'), $note]);
        db()->exec('DELETE FROM revisions WHERE id NOT IN (SELECT id FROM revisions ORDER BY id DESC LIMIT 40)');
    }
    kv_set('content', $json);
}

/* ---------------- Security ---------------- */

function client_ip(): string
{
    return substr((string)($_SERVER['REMOTE_ADDR'] ?? ''), 0, 64);
}

/** Simple fixed-window rate limit stored in SQLite. Returns false when the limit is exceeded. */
function rate_ok(string $kind, int $max, int $window): bool
{
    $now = time();
    db()->prepare('DELETE FROM attempts WHERE at < ?')->execute([$now - 86400]);
    $s = db()->prepare('SELECT COUNT(*) FROM attempts WHERE kind = ? AND ip = ? AND at > ?');
    $s->execute([$kind, client_ip(), $now - $window]);
    if ((int)$s->fetchColumn() >= $max) return false;
    db()->prepare('INSERT INTO attempts (kind, ip, at) VALUES (?, ?, ?)')->execute([$kind, client_ip(), $now]);
    return true;
}

function start_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_name('ts_admin');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
    session_start();
}

/** Password set inside the CRM wins, until someone puts a new hash in config.php (which resets it). */
function admin_hash(): string
{
    $cfgHash = (string)cfg('admin_password_hash');
    $saved = kv_get('admin_hash');
    return ($saved !== null && kv_get('admin_hash_base') === $cfgHash) ? $saved : $cfgHash;
}

function is_admin(): bool
{
    start_session();
    return !empty($_SESSION['admin']) && ($_SESSION['exp'] ?? 0) > time();
}

function csrf_token(): string
{
    start_session();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(24));
    return $_SESSION['csrf'];
}

/* ---------------- Formatting ---------------- */

function e($s): string
{
    return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** Escape, then turn *word* into an accent-coloured word. */
function accent(string $s): string
{
    return preg_replace('/\*([^*]+)\*/u', '<em>$1</em>', e($s));
}

function inline_md(string $s): string
{
    $s = e($s);
    $s = preg_replace('/\*\*(.+?)\*\*/u', '<b>$1</b>', $s);
    $s = preg_replace('/(?<![*\w])\*(?!\s)(.+?)(?<!\s)\*(?![*\w])/u', '<em>$1</em>', $s);
    $s = preg_replace_callback('/\[([^\]]+)\]\(([^)\s]+)\)/u', function ($m) {
        $url = html_entity_decode($m[2], ENT_QUOTES);
        if (!preg_match('~^(https?://|/|mailto:|tel:|sms:|#)~i', $url)) return $m[1];
        $ext = preg_match('~^https?://~i', $url) ? ' target="_blank" rel="noopener"' : '';
        return '<a class="tlink" href="' . e($url) . '"' . $ext . '>' . $m[1] . '</a>';
    }, $s);
    return $s;
}

/** Small, safe Markdown subset: ## headings, - lists, 1. lists, > quotes, ![alt](img), paragraphs, **bold**, links. */
function md(?string $src): string
{
    $src = str_replace("\r\n", "\n", trim((string)$src));
    if ($src === '') return '';
    $out = [];
    foreach (preg_split("/\n{2,}/", $src) as $block) {
        $lines = explode("\n", $block);
        if (preg_match('/^(#{2,3})\s+(.*)$/', $lines[0], $m) && count($lines) === 1) {
            $tag = strlen($m[1]) === 2 ? 'h2' : 'h3';
            $out[] = "<$tag>" . inline_md($m[2]) . "</$tag>";
        } elseif (preg_match('/^!\[([^\]]*)\]\(([^)\s]+)\)$/', trim($block), $m)) {
            $out[] = '<figure class="md-img"><img src="' . e($m[2]) . '" alt="' . e($m[1]) . '" loading="lazy">' . ($m[1] !== '' ? '<figcaption>' . e($m[1]) . '</figcaption>' : '') . '</figure>';
        } elseif (preg_match('/^\s*[-*]\s+/', $lines[0])) {
            $out[] = '<ul>' . implode('', array_map(fn($l) => '<li>' . inline_md(preg_replace('/^\s*[-*]\s+/', '', $l)) . '</li>', array_filter($lines, 'trim'))) . '</ul>';
        } elseif (preg_match('/^\s*\d+[.)]\s+/', $lines[0])) {
            $out[] = '<ol>' . implode('', array_map(fn($l) => '<li>' . inline_md(preg_replace('/^\s*\d+[.)]\s+/', '', $l)) . '</li>', array_filter($lines, 'trim'))) . '</ol>';
        } elseif (str_starts_with($lines[0], '>')) {
            $out[] = '<blockquote>' . inline_md(implode(' ', array_map(fn($l) => ltrim($l, '> '), $lines))) . '</blockquote>';
        } else {
            $out[] = '<p>' . implode('<br>', array_map('inline_md', $lines)) . '</p>';
        }
    }
    return implode("\n", $out);
}

function slugify(string $s): string
{
    $s = strtolower(trim(preg_replace('/[^A-Za-z0-9]+/', '-', iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $s) ?: $s), '-'));
    return $s !== '' ? substr($s, 0, 80) : 'page';
}

function fmt_date(?string $d): string
{
    $t = $d ? strtotime($d) : false;
    return $t ? date('F j, Y', $t) : (string)$d;
}

function mix_hex(string $hex, string $with, float $amt): string
{
    $p = fn($h) => array_map('hexdec', str_split(ltrim(strlen(ltrim($h, '#')) === 3 ? preg_replace('/(.)/', '$1$1', ltrim($h, '#')) : $h, '#'), 2));
    [$a, $b] = [$p($hex), $p($with)];
    return sprintf('#%02x%02x%02x', ...array_map(fn($i) => (int)round($a[$i] + ($b[$i] - $a[$i]) * $amt), [0, 1, 2]));
}

function valid_hex(?string $h, string $fallback): string
{
    return preg_match('/^#[0-9a-fA-F]{6}$/', (string)$h) ? $h : $fallback;
}

/** Fonts the client can choose from (all on Google Fonts). */
function font_options(): array
{
    return [
        'heading' => ['Cormorant Garamond' => '300;400;500;600', 'Playfair Display' => '400;500;600', 'Libre Baskerville' => '400;700', 'Lora' => '400;500;600', 'DM Serif Display' => '400', 'Bodoni Moda' => '400;500;600', 'Marcellus' => '400', 'Italiana' => '400'],
        'body' => ['Jost' => '300;400;500', 'Inter' => '300;400;500', 'Lato' => '300;400;700', 'Montserrat' => '300;400;500', 'Nunito Sans' => '300;400;600', 'Work Sans' => '300;400;500', 'Raleway' => '300;400;500'],
    ];
}

function promo_active(array $p): bool
{
    if (empty($p['enabled']) || trim((string)($p['text'] ?? '')) === '') return false;
    $today = date('Y-m-d');
    if (!empty($p['start']) && $today < $p['start']) return false;
    if (!empty($p['end']) && $today > $p['end']) return false;
    return true;
}

function booking_url(array $c): string
{
    $u = trim((string)($c['booking']['url'] ?? ''));
    return $u !== '' && preg_match('~^https?://~i', $u) ? $u : '/book';
}

function is_external(string $u): bool
{
    return (bool)preg_match('~^https?://~i', $u);
}

function json_out($data, int $code = 200): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/** Notify the client of a new quote request using the hosting's built-in mail. */
function send_lead_email(array $lead, array $c): bool
{
    if (empty($c['notify']['enabled'])) return false;
    $to = array_filter(array_map('trim', preg_split('/[,;\s]+/', (string)($c['notify']['emails'] ?? ''))), fn($x) => filter_var($x, FILTER_VALIDATE_EMAIL));
    if (!$to) return false;
    $host = preg_replace('/^www\./', '', strtolower((string)($_SERVER['HTTP_HOST'] ?? 'localhost')));
    $host = preg_replace('/[^a-z0-9.\-]/', '', explode(':', $host)[0]);
    $from = cfg('mail_from') ?: ('no-reply@' . $host);
    $subject = 'New quote request: ' . ($lead['event_type'] ?: 'Event') . ' on ' . ($lead['event_date'] ?: 'date TBC');
    $body = "You have a new quote request from your website.\n\n"
        . "Name: {$lead['name']}\nEmail: {$lead['email']}\nPhone: " . ($lead['phone'] ?: '-') . "\n"
        . "Event date: " . ($lead['event_date'] ?: '-') . "\nEvent type: " . ($lead['event_type'] ?: '-') . "\n"
        . "Guests: " . ($lead['guests'] ?: '-') . "\nVenue / city: " . ($lead['venue'] ?: '-') . "\n"
        . "Interested in: " . ($lead['services'] ?: '-') . "\n\nMessage:\n" . ($lead['message'] ?: '-') . "\n\n"
        . "Reply directly to this email to answer them, or open your CRM to manage the request.\n";
    $headers = ['From: Tip & Sip Website <' . $from . '>', 'Content-Type: text/plain; charset=UTF-8'];
    if (filter_var($lead['email'], FILTER_VALIDATE_EMAIL)) $headers[] = 'Reply-To: ' . $lead['email'];
    $ok = true;
    foreach ($to as $addr) $ok = @mail($addr, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, implode("\r\n", $headers)) && $ok;
    return $ok;
}
