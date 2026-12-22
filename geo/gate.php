<?php
// California-only access gate. Replaces the IP2Location WordPress plugin.
// Every HTML page is routed here by .htaccess; static assets are served directly.

require __DIR__ . '/lib/Database.php';

const DB_FILE        = __DIR__ . '/data/IP2LOCATION-LITE-DB3.BIN';
const ALLOWED_COUNTRY = 'US';
const ALLOWED_REGION  = 'California';
// Extra IPs that always get in (e.g. the office), one per entry.
const ALLOW_IPS = [];

$root = dirname(__DIR__);
$page = $_GET['page'] ?? 'index.html';
$page = ltrim($page, '/');
if ($page === '') $page = 'index.html';
$path = realpath($root . '/' . $page);

// Only serve real .html files inside the site root.
if ($path === false || strpos($path, $root . DIRECTORY_SEPARATOR) !== 0 || substr($path, -5) !== '.html') {
  http_response_code(404);
  readfile($root . '/404.html');
  exit;
}

function allowed(string $ip): bool {
  if (in_array($ip, ALLOW_IPS, true)) return true;
  // Local and private addresses are for testing.
  if (!filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) return true;
  if (!is_readable(DB_FILE)) return false;
  try {
    $db = new \IP2Location\Database(DB_FILE, \IP2Location\Database::FILE_IO);
    $r = $db->lookup($ip, \IP2Location\Database::ALL);
  } catch (\Throwable $e) {
    return false;
  }
  return is_array($r) && ($r['countryCode'] ?? '') === ALLOWED_COUNTRY && ($r['regionName'] ?? '') === ALLOWED_REGION;
}

header('Vary: X-Forwarded-For');
header('Cache-Control: private, no-store');
if (!allowed($_SERVER['REMOTE_ADDR'] ?? '')) {
  http_response_code(403);
  readfile($root . '/blocked.html');
  exit;
}
header('Content-Type: text/html; charset=utf-8');
readfile($path);
