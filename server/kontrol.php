<?php
/**
 * Küp Atölyesi — sunucu gereksinim kontrolü (BİR KERELİK).
 * Alt alan adının klasörüne yükle, tarayıcıda aç, ekranın fotoğrafını gönder, sonra bu dosyayı SİL.
 * Hiçbir şeyi değiştirmez; yalnızca okur ve geçici bir deneme dosyası yazıp siler.
 */
header('Content-Type: text/html; charset=utf-8');
header('X-Robots-Tag: noindex');

$rows = [];
$add = function (string $name, bool $ok, string $detail = '') use (&$rows) {
    $rows[] = [$name, $ok, $detail];
};

$add('PHP sürümü 8.0 veya üstü', version_compare(PHP_VERSION, '8.0.0', '>='), PHP_VERSION);
$add('ZipArchive (zip açma)', class_exists('ZipArchive'));
$add('cURL', function_exists('curl_init'));
$add('hash / SHA-256', in_array('sha256', hash_algos(), true));
$add('password_hash', function_exists('password_hash'));

// Dışarıya HTTPS: GitHub API
$gh = false; $ghDetail = '';
if (function_exists('curl_init')) {
    $ch = curl_init('https://api.github.com/repos/poyankee/kupGame');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 10,
        CURLOPT_USERAGENT => 'kup-atolyesi-kontrol',
        CURLOPT_FOLLOWLOCATION => true,
    ]);
    $body = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    $gh = $code === 200;
    $ghDetail = $gh ? 'HTTP 200' : ('HTTP ' . $code . ($err ? ' — ' . $err : ''));
}
$add('GitHub\'a bağlanabiliyor (api.github.com)', $gh, $ghDetail);

// Release dosyalarının indirildiği adres
$dl = false; $dlDetail = '';
if (function_exists('curl_init')) {
    $ch = curl_init('https://objects.githubusercontent.com/');
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10, CURLOPT_NOBODY => true, CURLOPT_USERAGENT => 'kup-atolyesi-kontrol']);
    curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    $dl = $code > 0;
    $dlDetail = $dl ? 'ulaşılıyor (HTTP ' . $code . ')' : $err;
}
$add('GitHub dosya sunucusuna ulaşıyor', $dl, $dlDetail);

// Yazma izinleri
$here = __DIR__;
$t = $here . '/.kontrol-yazma-' . bin2hex(random_bytes(4));
$w = @file_put_contents($t, 'x') !== false;
if ($w) @unlink($t);
$add('Bu klasöre yazabiliyor', $w, $here);

$home = getenv('HOME') ?: (function_exists('posix_getpwuid') ? (posix_getpwuid(posix_geteuid())['dir'] ?? '') : '');
$outside = false; $outsideDetail = $home ?: 'ev klasörü bulunamadı';
if ($home && is_dir($home) && strpos(realpath($here), realpath($home)) === 0 && realpath($here) !== realpath($home)) {
    $t2 = rtrim($home, '/') . '/.kontrol-yazma-' . bin2hex(random_bytes(4));
    $outside = @file_put_contents($t2, 'x') !== false;
    if ($outside) @unlink($t2);
}
$add('Web kökünün dışına (ev klasörüne) yazabiliyor', $outside, $outsideDetail);

$add('rename (atomik değiştirme)', function_exists('rename'));
$disabled = array_filter(array_map('trim', explode(',', (string) ini_get('disable_functions'))));
$add('Kritik fonksiyonlar kapalı değil', !array_intersect($disabled, ['curl_exec', 'rename', 'file_put_contents', 'unlink', 'mkdir']), $disabled ? implode(', ', $disabled) : 'hiçbiri kapalı değil');
$add('HTTPS ile açıldı', (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'));

$allOk = !in_array(false, array_column($rows, 1), true);
?>
<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Küp Atölyesi — sunucu kontrolü</title>
<style>
body{font-family:system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#1b1a3a}
h1{font-size:24px}table{width:100%;border-collapse:collapse}td{padding:10px 8px;border-bottom:1px solid #ddd;vertical-align:top}
.ok{color:#0a7a3b;font-weight:800}.no{color:#c4142d;font-weight:800}.d{color:#666;font-size:13px;word-break:break-all}
.box{padding:12px 16px;border-radius:12px;margin:16px 0;font-weight:700}.g{background:#e3f8ec}.r{background:#fde7ea}
</style></head><body>
<h1>Küp Atölyesi — sunucu kontrolü</h1>
<div class="box <?= $allOk ? 'g' : 'r' ?>"><?= $allOk ? 'Her şey hazır: otomatik güncelleme bu sunucuda çalışabilir.' : 'Bazı maddeler eksik. Bu ekranın fotoğrafını gönder, birlikte çözelim.' ?></div>
<table>
<?php foreach ($rows as [$n, $ok, $d]): ?>
<tr><td><?= htmlspecialchars($n) ?><?php if ($d !== ''): ?><div class="d"><?= htmlspecialchars($d) ?></div><?php endif; ?></td>
<td class="<?= $ok ? 'ok' : 'no' ?>"><?= $ok ? '✓ Tamam' : '✗ Yok' ?></td></tr>
<?php endforeach; ?>
</table>
<p class="d">Sunucu: <?= htmlspecialchars(PHP_OS_FAMILY . ' · ' . ($_SERVER['SERVER_SOFTWARE'] ?? '?')) ?></p>
<p><b>Fotoğrafını aldıktan sonra bu dosyayı (kontrol.php) sunucudan sil.</b></p>
</body></html>
