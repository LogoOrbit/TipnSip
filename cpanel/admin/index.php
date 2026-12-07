<?php
declare(strict_types=1);
require dirname(__DIR__) . '/app/lib.php';
start_session();
header('X-Robots-Tag: noindex, nofollow');
header('X-Frame-Options: DENY');
header("Content-Security-Policy: default-src 'self'; img-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; connect-src 'self'; frame-ancestors 'none'");
$v = (string)@filemtime(__DIR__ . '/admin.js') . (string)@filemtime(__DIR__ . '/admin.css');
?><!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Tip &amp; Sip · CRM</title>
<link rel="icon" type="image/png" href="favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="admin.css?v=<?= htmlspecialchars($v) ?>">
</head>
<body>
<div id="app" class="booting"><div class="boot">Loading your CRM…</div></div>
<script src="admin.js?v=<?= htmlspecialchars($v) ?>"></script>
</body>
</html>
