<?php
// Tip & Sip CRM — JSON API used by the admin panel.
declare(strict_types=1);
require dirname(__DIR__) . '/app/lib.php';

header('X-Robots-Tag: noindex, nofollow');
start_session();
$a = (string)($_GET['a'] ?? '');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$isJson = str_contains((string)($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json');
$in = $isJson ? (json_decode((string)file_get_contents('php://input'), true) ?: []) : $_POST;

/* ---------- Public: session state & login ---------- */
if ($a === 'me') {
    json_out(['ok' => true, 'admin' => is_admin(), 'csrf' => csrf_token(), 'siteUrl' => (string)cfg('site_url'), 'email' => is_admin() ? cfg('admin_email') : null]);
}
if ($a === 'login' && $method === 'POST') {
    if (!rate_ok('login', 8, 900)) json_out(['ok' => false, 'error' => 'Too many attempts. Please wait 15 minutes and try again.'], 429);
    $email = strtolower(trim((string)($in['email'] ?? '')));
    $pass = (string)($in['password'] ?? '');
    $hash = admin_hash();
    if ($hash === '' || $email !== strtolower((string)cfg('admin_email')) || !password_verify($pass, $hash)) {
        usleep(400000);
        json_out(['ok' => false, 'error' => 'That email and password don’t match.'], 401);
    }
    session_regenerate_id(true);
    $_SESSION['admin'] = true;
    $_SESSION['exp'] = time() + 60 * 60 * 12;
    json_out(['ok' => true, 'csrf' => csrf_token()]);
}

/* ---------- Everything below needs a signed-in admin ---------- */
if (!is_admin()) json_out(['ok' => false, 'error' => 'Please sign in again.'], 401);
if ($method === 'POST' && !hash_equals(csrf_token(), (string)($_SERVER['HTTP_X_CSRF'] ?? ''))) json_out(['ok' => false, 'error' => 'Session expired. Reload the page.'], 403);
$_SESSION['exp'] = time() + 60 * 60 * 12;

switch ($a) {
    case 'logout':
        $_SESSION = [];
        session_destroy();
        json_out(['ok' => true]);

    case 'content':
        $s = db()->query("SELECT updated_at FROM kv WHERE k = 'content'")->fetchColumn();
        json_out(['ok' => true, 'content' => content(), 'updated' => $s ?: null, 'fonts' => font_options(), 'siteUrl' => (string)cfg('site_url'), 'today' => date('Y-m-d')]);

    case 'save':
        $c = $in['content'] ?? null;
        if (!is_array($c) || empty($c['business']) || !isset($c['services'])) json_out(['ok' => false, 'error' => 'Nothing to save.'], 422);
        $json = json_encode($c, JSON_UNESCAPED_UNICODE);
        if (strlen($json) > 3_000_000) json_out(['ok' => false, 'error' => 'Content is too large.'], 413);
        // Clean up page/post slugs so every URL is valid and unique.
        $reserved = ['services', 'pricing', 'gallery', 'reviews', 'faq', 'book', 'journal', 'admin', 'api', 'img', 'uploads', 'app', 'data', 'index', 'sitemap', 'robots'];
        foreach (['pages', 'posts'] as $type) {
            $seen = [];
            foreach ($c[$type] as $i => $p) {
                $slug = slugify((string)($p['slug'] ?: $p['title'] ?? 'page'));
                while (($type === 'pages' && in_array($slug, $reserved, true)) || isset($seen[$slug])) $slug .= '-2';
                $seen[$slug] = true;
                $c[$type][$i]['slug'] = $slug;
            }
        }
        $c['booked'] = array_values(array_unique(array_filter($c['booked'] ?? [], fn($d) => preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)$d))));
        sort($c['booked']);
        save_content($c, (string)($in['note'] ?? ''));
        json_out(['ok' => true, 'content' => $c, 'updated' => date('c')]);

    case 'upload':
        if (empty($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) json_out(['ok' => false, 'error' => 'Upload failed. Try a smaller image.'], 400);
        $f = $_FILES['file'];
        if ($f['size'] > 10 * 1024 * 1024) json_out(['ok' => false, 'error' => 'Image is larger than 10 MB.'], 413);
        $info = @getimagesize($f['tmp_name']);
        $types = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp', IMAGETYPE_GIF => 'gif'];
        if (!$info || !isset($types[$info[2]])) json_out(['ok' => false, 'error' => 'Please upload a JPG, PNG, WebP or GIF image.'], 415);
        $dir = '/uploads/' . date('Y/m');
        $abs = TS_ROOT . $dir;
        if (!is_dir($abs) && !mkdir($abs, 0755, true)) json_out(['ok' => false, 'error' => 'Could not create the uploads folder.'], 500);
        $base = slugify(pathinfo((string)$f['name'], PATHINFO_FILENAME));
        $name = substr($base, 0, 40) . '-' . bin2hex(random_bytes(4)) . '.' . $types[$info[2]];
        if (!move_uploaded_file($f['tmp_name'], "$abs/$name")) json_out(['ok' => false, 'error' => 'Could not save the image.'], 500);
        @chmod("$abs/$name", 0644);
        json_out(['ok' => true, 'url' => "$dir/$name", 'width' => $info[0], 'height' => $info[1]]);

    case 'leads':
        $rows = db()->query('SELECT id, created_at, name, email, phone, event_date, event_type, guests, venue, services, message, status, notes FROM leads ORDER BY id DESC LIMIT 2000')->fetchAll();
        json_out(['ok' => true, 'leads' => $rows]);

    case 'lead':
        $id = (int)($in['id'] ?? 0);
        if (!empty($in['delete'])) {
            db()->prepare('DELETE FROM leads WHERE id = ?')->execute([$id]);
            json_out(['ok' => true]);
        }
        $status = in_array($in['status'] ?? '', ['new', 'contacted', 'quoted', 'booked', 'lost'], true) ? $in['status'] : 'new';
        db()->prepare('UPDATE leads SET status = ?, notes = ? WHERE id = ?')->execute([$status, mb_substr((string)($in['notes'] ?? ''), 0, 5000), $id]);
        json_out(['ok' => true]);

    case 'leads_csv':
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="quote-requests-' . date('Y-m-d') . '.csv"');
        $out = fopen('php://output', 'w');
        fwrite($out, "\xEF\xBB\xBF");
        fputcsv($out, ['Received', 'Name', 'Email', 'Phone', 'Event date', 'Event type', 'Guests', 'Venue', 'Services', 'Message', 'Status', 'Notes']);
        foreach (db()->query('SELECT created_at, name, email, phone, event_date, event_type, guests, venue, services, message, status, notes FROM leads ORDER BY id DESC') as $r) {
            fputcsv($out, array_map(fn($v) => preg_match('/^[=+\-@]/', (string)$v) ? "'" . $v : $v, array_values($r)));
        }
        exit;

    case 'password':
        $cur = (string)($in['current'] ?? '');
        $new = (string)($in['new'] ?? '');
        if (!password_verify($cur, admin_hash())) json_out(['ok' => false, 'error' => 'Your current password is not correct.'], 401);
        if (strlen($new) < 10) json_out(['ok' => false, 'error' => 'Use at least 10 characters.'], 422);
        kv_set('admin_hash', password_hash($new, PASSWORD_DEFAULT));
        kv_set('admin_hash_base', (string)cfg('admin_password_hash'));
        json_out(['ok' => true]);

    case 'backup':
        // One zip with the complete website: code, content database and uploaded photos.
        @set_time_limit(300);
        $c = content();
        $stamp = date('Y-m-d');
        if (!class_exists('ZipArchive')) {
            header('Content-Type: application/json; charset=utf-8');
            header('Content-Disposition: attachment; filename="tipandsip-content-' . $stamp . '.json"');
            $leads = db()->query('SELECT * FROM leads ORDER BY id DESC')->fetchAll();
            echo json_encode(['content' => $c, 'leads' => $leads], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            exit;
        }
        db()->exec('PRAGMA wal_checkpoint(TRUNCATE)');
        $tmp = tempnam(sys_get_temp_dir(), 'tsb');
        $zip = new ZipArchive();
        if ($zip->open($tmp, ZipArchive::OVERWRITE) !== true) json_out(['ok' => false, 'error' => 'Could not create the backup file.'], 500);
        $root = realpath(TS_ROOT);
        $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::LEAVES_ONLY);
        foreach ($it as $file) {
            $path = $file->getPathname();
            $rel = ltrim(str_replace('\\', '/', substr($path, strlen($root))), '/');
            if ($rel === 'app/config.php' || preg_match('~(^|/)(cgi-bin|\.well-known)/|\.zip$|-(wal|shm)$~', $rel)) continue;
            $zip->addFile($path, 'tipandsip-website/' . $rel);
        }
        $zip->addFromString('tipandsip-website/content-backup.json', json_encode($c, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
        $zip->addFromString('tipandsip-website/README-BACKUP.txt', "Complete backup of the Tip & Sip website, made $stamp.\n\n"
            . "- Everything you edit in the CRM (text, prices, pages, posts, settings) and every quote request is in data/site.db\n"
            . "- Uploaded photos are in uploads/\n- content-backup.json is a readable copy of the website content\n\n"
            . "To put this website on any cPanel hosting: upload the contents of this folder into public_html, set PHP 8.1+,\n"
            . "then copy app/config.sample.php to app/config.php and add a password hash (see INSTALL.txt).\n");
        $zip->close();
        header('Content-Type: application/zip');
        header('Content-Disposition: attachment; filename="tipandsip-full-backup-' . $stamp . '.zip"');
        header('Content-Length: ' . filesize($tmp));
        readfile($tmp);
        @unlink($tmp);
        exit;

    case 'revisions':
        json_out(['ok' => true, 'revisions' => db()->query('SELECT id, created_at, note FROM revisions ORDER BY id DESC LIMIT 40')->fetchAll()]);

    case 'restore':
        $s = db()->prepare('SELECT content FROM revisions WHERE id = ?');
        $s->execute([(int)($in['id'] ?? 0)]);
        $old = $s->fetchColumn();
        if (!$old) json_out(['ok' => false, 'error' => 'That version no longer exists.'], 404);
        save_content(json_decode($old, true), 'Before restoring an earlier version');
        json_out(['ok' => true, 'content' => content()]);

    case 'test_email':
        $c = content();
        $c['notify']['enabled'] = true;
        $c['notify']['emails'] = (string)($in['emails'] ?? $c['notify']['emails']);
        $ok = send_lead_email(['name' => 'Test from your CRM', 'email' => (string)cfg('admin_email'), 'phone' => '', 'event_date' => date('Y-m-d'), 'event_type' => 'Test', 'guests' => '', 'venue' => '', 'services' => '', 'message' => 'This is a test notification. If you can read this, new quote requests will reach you.'], $c);
        json_out(['ok' => $ok, 'error' => $ok ? null : 'The hosting could not send the email. Check the address, or ask your host whether PHP mail is enabled.']);

    default:
        json_out(['ok' => false, 'error' => 'Unknown action'], 404);
}
