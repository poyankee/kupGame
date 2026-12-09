<?php
// Uygulama açıldığında arka planda çağrılır: hemen yanıt verir, sonra GitHub'a bakar (15 dk'da bir) ve gerekirse kurar.
// Cron ile de çalışır:  php ~/ALT-ALAN-ADI-KLASORU/guncelle/ping.php
declare(strict_types=1);
$web = dirname(__DIR__);
$lib = null;
foreach ([dirname($web) . '/kup-guncelleyici/lib.php', $web . '/kup-guncelleyici/lib.php'] as $c) {
    if (is_file($c)) { $lib = $c; break; }
}
if (PHP_SAPI !== 'cli') {
    header('Cache-Control: no-store');
    header('Content-Type: text/plain; charset=utf-8');
    header('X-Robots-Tag: noindex');
    http_response_code($lib ? 204 : 503);
    ignore_user_abort(true);
    if (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
    elseif (function_exists('litespeed_finish_request')) litespeed_finish_request();
    else { header('Connection: close'); header('Content-Length: 0'); @ob_end_flush(); flush(); }
}
if (!$lib) exit;
require $lib;
set_time_limit(300);
try {
    $r = ku_boot($web)->tick();
    if (PHP_SAPI === 'cli') echo $r, PHP_EOL;
} catch (Throwable $e) {
    if (PHP_SAPI === 'cli') { fwrite(STDERR, $e->getMessage() . PHP_EOL); exit(1); }
}
