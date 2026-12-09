<?php
// Yönetim API'si (#/yonetim sayfası kullanır). Yalnızca POST + JSON. Anahtar her istekte X-Admin-Key başlığıyla gelir.
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('X-Frame-Options: DENY');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");

function out(int $code, array $data): never
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') out(405, ['error' => 'Yalnızca POST.']);
// Yalnızca yerel test sunucusunda (php -S) HTTP'ye izin verilebilir; gerçek sunucuda HTTPS zorunlu.
$localTest = PHP_SAPI === 'cli-server' && getenv('KU_ALLOW_HTTP') === '1';
if (!$localTest && (empty($_SERVER['HTTPS']) || $_SERVER['HTTPS'] === 'off') && ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') !== 'https' && (string) ($_SERVER['SERVER_PORT'] ?? '') !== '443') {
    // Not: X-Forwarded-Proto, sunucunun önünde bir vekil (CDN) varsa onun bildirdiği şemadır. Sahte gönderen biri yalnızca kendi bağlantısını açığa çıkarır.
    out(400, ['error' => 'Yönetim yalnızca HTTPS üzerinden kullanılabilir.']);
}
$web = dirname(__DIR__);
$lib = null;
foreach ([dirname($web) . '/kup-guncelleyici/lib.php', $web . '/kup-guncelleyici/lib.php'] as $c) {
    if (is_file($c)) { $lib = $c; break; }
}
if (!$lib) out(503, ['error' => 'Güncelleyici klasörü (kup-guncelleyici) bulunamadı.']);
require $lib;

// Başka sitelerden gelen istekleri reddet (CSRF): yalnızca JSON ve aynı köken.
if (!str_starts_with(strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? '')), 'application/json')) out(415, ['error' => 'Geçersiz istek.']);
$origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
if ($origin !== '') {
    $oh = strtolower((string) parse_url($origin, PHP_URL_HOST));
    $op = parse_url($origin, PHP_URL_PORT);
    $host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    if ($oh === '' || ($op ? "$oh:$op" : $oh) !== preg_replace('/:(80|443)$/', '', $host)) out(403, ['error' => 'Geçersiz köken.']);
}
$fetchSite = (string) ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '');
if ($fetchSite !== '' && !in_array($fetchSite, ['same-origin', 'none'], true)) out(403, ['error' => 'Geçersiz köken.']);
$raw = (string) file_get_contents('php://input', false, null, 0, 8192);
$in = json_decode($raw, true);
if (!is_array($in)) out(400, ['error' => 'Geçersiz istek.']);
$action = (string) ($in['action'] ?? '');
$ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '?');

try {
    $u = ku_boot($web);
    if ($action === 'hello') out(200, ['has_key' => $u->hasKey(), 'setup_open' => $u->setupOpen()]);
    if ($action === 'setup') { $u->setupKey((string) ($in['key'] ?? ''), $ip); out(200, ['ok' => true]); }

    $key = (string) ($_SERVER['HTTP_X_ADMIN_KEY'] ?? '');
    if (!$u->hasKey()) out(403, ['error' => 'Önce yönetici anahtarını oluştur.']);
    if ($key === '' || !$u->verifyKey($key, $ip)) out(401, ['error' => 'Anahtar yanlış.']);

    set_time_limit(300);
    switch ($action) {
        case 'status': out(200, $u->status());
        case 'check': $u->check(true); out(200, $u->status());
        case 'update':
            $c = $u->check(true);
            if (empty($c['latest'])) out(409, ['error' => 'GitHub\'da yayınlanmış sürüm yok.']);
            $cur = $u->currentVersion();
            if ($cur !== null && version_compare($c['latest']['version'], $cur, '<=') && empty($in['force'])) out(409, ['error' => 'Zaten en son sürüm kurulu.']);
            $u->install($c['latest']);
            out(200, $u->status());
        case 'rollback': $u->rollback(); out(200, $u->status());
        case 'auto': $u->setAutoInstall((bool) ($in['on'] ?? true)); out(200, $u->status());
        default: out(400, ['error' => 'Bilinmeyen işlem.']);
    }
} catch (UpdateError $e) {
    out(422, ['error' => $e->getMessage()]);
} catch (Throwable $e) {
    error_log('kup-atolyesi admin: ' . $e->getMessage());
    out(500, ['error' => 'Sunucu hatası. Ayrıntı sunucunun hata kaydında.']);
}
