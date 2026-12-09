<?php
/**
 * Güncelleyici testleri (PROJE_PLANI §10). Ağ yok: HTTP sahte bir fonksiyonla taklit edilir.
 * Çalıştır:  php server/tests/run.php
 * Her hatalı senaryoda canlı dosyalara HİÇ dokunulmadığı (dosya özetleri aynı) doğrulanır.
 */
declare(strict_types=1);
require __DIR__ . '/../private/lib.php';

$fails = 0;
$count = 0;
function ok(bool $c, string $name): void
{
    global $fails, $count;
    $count++;
    if ($c) echo "  ✓ $name\n";
    else { $fails++; echo "  ✗ $name\n"; }
}
function section(string $s): void { echo "\n$s\n"; }

function tmpdir(): string
{
    $d = sys_get_temp_dir() . '/ku-test-' . bin2hex(random_bytes(4));
    mkdir($d, 0755, true);
    return $d;
}
function rr(string $d): void
{
    if (!is_dir($d)) return;
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($d, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::CHILD_FIRST);
    foreach ($it as $f) $f->isDir() ? rmdir($f->getPathname()) : unlink($f->getPathname());
    rmdir($d);
}
/** Bir klasörün tüm dosyalarının özeti (canlı site değişti mi?). */
function snapshot(string $d): string
{
    $out = [];
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($d, FilesystemIterator::SKIP_DOTS));
    foreach ($it as $f) if ($f->isFile()) $out[substr($f->getPathname(), strlen($d))] = hash_file('sha256', $f->getPathname());
    ksort($out);
    return hash('sha256', json_encode($out));
}

/** Bir sürüm zip'i üretir. $entries: ad => içerik. */
function makeZip(string $path, array $entries): void
{
    $z = new ZipArchive();
    $z->open($path, ZipArchive::CREATE | ZipArchive::OVERWRITE);
    foreach ($entries as $n => $c) $z->addFromString($n, $c);
    $z->close();
}
function appEntries(string $ver, string $asset): array
{
    return [
        'index.html' => "<!doctype html><title>v$ver</title><script src=\"./assets/$asset\"></script>",
        'version.json' => json_encode(['version' => $ver]),
        "assets/$asset" => "console.log('$ver')",
        'favicon.svg' => '<svg/>',
    ];
}

/** Sahte GitHub: releases/latest + indirme dosyaları. */
final class FakeGitHub
{
    public array $files = [];
    public ?array $latest = null;
    public int $apiCalls = 0;
    public function __construct(private string $dir) {}

    public function publish(string $ver, array $entries, ?string $sha = null): void
    {
        $tag = "v$ver";
        $name = "kup-atolyesi-$tag.zip";
        $zip = "{$this->dir}/$name";
        makeZip($zip, $entries);
        $this->files["https://dl.test/$name"] = $zip;
        $this->files["https://dl.test/$name.sha256"] = ($sha ?? hash_file('sha256', $zip)) . "  $name\n";
        $this->latest = ['tag_name' => $tag, 'assets' => [
            ['name' => $name, 'browser_download_url' => "https://dl.test/$name"],
            ['name' => "$name.sha256", 'browser_download_url' => "https://dl.test/$name.sha256"],
        ]];
    }

    public function http(): callable
    {
        return function (string $url, ?string $saveTo) {
            if (str_starts_with($url, 'https://api.github.com/')) {
                $this->apiCalls++;
                return $this->latest ? [200, json_encode($this->latest)] : [404, '{}'];
            }
            if (!isset($this->files[$url])) return [404, ''];
            $v = $this->files[$url];
            if ($saveTo !== null) { copy($v, $saveTo); return [200, '']; }
            return [200, $v];
        };
    }
}

function env(?int $now = null): array
{
    $root = tmpdir();
    mkdir("$root/web/guncelle", 0755, true);
    mkdir("$root/priv", 0755, true);
    file_put_contents("$root/web/guncelle/ping.php", '<?php // elle yüklenen');
    file_put_contents("$root/web/.htaccess", 'Options -Indexes');
    mkdir("$root/gh");
    $gh = new FakeGitHub("$root/gh");
    $cfg = ['repo' => 'test/test', 'auto_install' => true, 'token' => '', 'asset_prefix' => 'kup-atolyesi'];
    $mk = fn (?int $t = null) => new Updater($cfg, "$root/priv", "$root/web", $gh->http(), $t ?? $now);
    return [$root, $gh, $mk];
}

function expectFail(callable $fn): ?string
{
    try { $fn(); return null; } catch (UpdateError $e) { return $e->getMessage(); }
}

$T0 = 1_800_000_000;

// ---------------------------------------------------------------
section('Zip girdi denetimi');
foreach (['index.html', 'assets/a-1234abcd.js', 'assets/x.woff2', 'assets/sub/'] as $n) ok(Updater::badEntry($n) === null, "kabul: $n");
foreach (['../evil.js', 'assets/../../x.js', '/etc/passwd.txt', 'C:/x.js', 'a\\b.js', 'x.php', 'a/b.phtml', '.htaccess', 'assets/.htaccess', 'shell.php.js', 'noext', 'guncelle/ping.js', 'a//b.js',
    'kup-guncelleyici/lib.js', 'assets/a b.js', "assets/a\nb.js", 'assets/ş.js', 'assets/%2e%2e.js', str_repeat('a', 210) . '.js', 'x.PHP', 'x.phar', 'y.pl.css'] as $n) {
    ok(Updater::badEntry($n) !== null, 'red: ' . json_encode($n, JSON_UNESCAPED_UNICODE) . ' (' . (Updater::badEntry($n) ?? '-') . ')');
}

// ---------------------------------------------------------------
section('Başarılı kurulum, ikinci sürüm, önbellek');
[$root, $gh, $mk] = env($T0);
$u = $mk();
$gh->publish('1.0.0', appEntries('1.0.0', 'index-AAAAAAAA.js'));
ok($u->tick() === 'kuruldu', 'ilk sürüm kendiliğinden kuruldu');
ok($u->currentVersion() === '1.0.0', 'version.json = 1.0.0');
ok(is_file("$root/web/assets/index-AAAAAAAA.js"), 'asset yerinde');
ok(file_get_contents("$root/web/guncelle/ping.php") === '<?php // elle yüklenen', 'guncelle/ klasörüne dokunulmadı');
ok(file_get_contents("$root/web/.htaccess") === 'Options -Indexes', '.htaccess dokunulmadı');
ok(!is_file("$root/priv/update.lock"), 'kilit bırakıldı');
$calls = $gh->apiCalls;
$gh->publish('1.1.0', appEntries('1.1.0', 'index-BBBBBBBB.js'));
ok($mk($T0 + 60)->tick() === 'güncel', '15 dk dolmadan GitHub\'a sorulmadı (önbellek)');
ok($gh->apiCalls === $calls, 'API çağrısı yapılmadı');
ok($mk($T0 + 1000)->tick() === 'kuruldu', '15 dk sonra yeni sürüm kuruldu');
ok($u->currentVersion() === '1.1.0', 'version.json = 1.1.0');
ok(is_file("$root/web/assets/index-AAAAAAAA.js"), 'eski asset korunuyor (açık sekmeler bozulmaz)');
ok(is_file("$root/priv/backups/1.0.0/index.html"), '1.0.0 yedeklendi');

// ---------------------------------------------------------------
section('Hatalı senaryolarda canlı dosyalar değişmez');
$cases = [
    'bozuk SHA-256' => fn () => $gh->publish('2.0.0', appEntries('2.0.0', 'index-CCCCCCCC.js'), str_repeat('0', 64)),
    '.. içeren girdi' => fn () => $gh->publish('2.0.0', appEntries('2.0.0', 'index-CCCCCCCC.js') + ['../kacak.js' => 'x']),
    '.php içeren zip' => fn () => $gh->publish('2.0.0', appEntries('2.0.0', 'index-CCCCCCCC.js') + ['assets/arka-kapi.php' => '<?php']),
    '.htaccess içeren zip' => fn () => $gh->publish('2.0.0', appEntries('2.0.0', 'index-CCCCCCCC.js') + ['.htaccess' => 'x']),
    'eksik index.html' => fn () => $gh->publish('2.0.0', array_diff_key(appEntries('2.0.0', 'index-CCCCCCCC.js'), ['index.html' => 1])),
    'sürüm uyuşmazlığı' => fn () => $gh->publish('2.0.0', appEntries('1.9.9', 'index-CCCCCCCC.js')),
];
$many = appEntries('2.0.0', 'index-CCCCCCCC.js');
for ($i = 0; $i < 3001; $i++) $many["assets/x$i.txt"] = 'x';
$cases['3000\'den fazla dosya'] = fn () => $gh->publish('2.0.0', $many);
$cases['izinsiz karakterli ad'] = fn () => $gh->publish('2.0.0', appEntries('2.0.0', 'index-CCCCCCCC.js') + ['assets/a b.js' => 'x']);
$t = $T0 + 5000;
foreach ($cases as $name => $prep) {
    $prep();
    $before = snapshot("$root/web");
    $t += 1000;
    $r = $mk($t)->tick();
    ok($r === 'hata' && snapshot("$root/web") === $before && $u->currentVersion() === '1.1.0', "$name → iptal, site aynı");
    ok(!is_file("$root/kacak.js") && !is_file("$root/priv/kacak.js"), "$name → dışarıya dosya yazılmadı");
    ok(!glob("$root/priv/staging/*") && !glob("$root/priv/tmp/*"), "$name → geçici dosyalar temizlendi");
}
$gh->publish('2.0.0', appEntries('2.0.0', 'index-CCCCCCCC.js'));
touch("$root/priv/update.lock");
$before = snapshot("$root/web");
$t += 1000;
ok($mk($t)->tick() === 'hata' && snapshot("$root/web") === $before, 'kilit varken ikinci kurulum yapılmadı');
unlink("$root/priv/update.lock");
ok(str_contains(implode("\n", $u->logTail(50)), 'SHA-256 uyuşmuyor'), 'hatalar log.txt\'ye yazıldı');

// ---------------------------------------------------------------
section('Geri alma');
$t += 1000;
ok($mk($t)->tick() === 'kuruldu' && $u->currentVersion() === '2.0.0', '2.0.0 kuruldu');
$back = $mk($t + 10)->rollback();
ok($back === '1.1.0' && $u->currentVersion() === '1.1.0', 'önceki sürüme (1.1.0) dönüldü');
ok(str_contains((string) file_get_contents("$root/web/index.html"), 'v1.1.0'), 'index.html 1.1.0');
ok($mk($t + 2000)->tick() === 'atlandı' && $u->currentVersion() === '1.1.0', 'geri alınan 2.0.0 kendiliğinden tekrar kurulmadı');
$gh->publish('2.0.1', appEntries('2.0.1', 'index-DDDDDDDD.js'));
ok($mk($t + 4000)->tick() === 'kuruldu' && $u->currentVersion() === '2.0.1', 'daha yeni 2.0.1 kuruldu');
ok(count($u->backups()) <= 3, 'en fazla 3 yedek tutuluyor');

// ---------------------------------------------------------------
section('Temizlik');
touch("$root/web/assets/index-AAAAAAAA.js", $T0 - 30 * 86400);
$gh->publish('2.0.2', appEntries('2.0.2', 'index-EEEEEEEE.js'));
$gh->publish('2.0.3', appEntries('2.0.3', 'index-FFFFFFFF.js'));
$mk($t + 6000)->check(true);
$gh->publish('2.0.2', appEntries('2.0.2', 'index-EEEEEEEE.js'));
ok($mk($t + 7000)->tick() === 'kuruldu', '2.0.2 kuruldu');
$gh->publish('2.0.3', appEntries('2.0.3', 'index-FFFFFFFF.js'));
ok($mk($t + 8000)->tick() === 'kuruldu', '2.0.3 kuruldu');
ok(!is_file("$root/web/assets/index-AAAAAAAA.js"), 'hiçbir yedeğin kullanmadığı 30 günlük asset silindi');
ok(is_file("$root/web/assets/index-FFFFFFFF.js") && is_file("$root/web/assets/index-EEEEEEEE.js"), 'güncel ve önceki sürümün asset\'leri duruyor');
rr($root);

// ---------------------------------------------------------------
section('Otomatik kurulum kapalı');
[$root, $gh, $mk] = env($T0);
$u = $mk();
$u->setAutoInstall(false);
$gh->publish('1.0.0', appEntries('1.0.0', 'index-AAAAAAAA.js'));
ok($u->tick() === 'bekliyor' && $u->currentVersion() === null, 'kurulmadı, yalnızca "bekliyor"');
ok($u->status()['latest'] === '1.0.0', 'yönetim sayfası yeni sürümü görüyor');
rr($root);

// ---------------------------------------------------------------
section('Yönetici anahtarı');
[$root, $gh, $mk] = env($T0);
$u = $mk();
ok(!$u->hasKey() && $u->setupOpen(), 'başta anahtar yok, kurulum açık');
ok(expectFail(fn () => $u->setupKey('kisa')) !== null, 'kısa anahtar reddedildi');
ok(expectFail(fn () => $u->setupKey('123456789')) !== null, '9 karakter reddedildi (en az 10)');
$u->setupKey('dogru-anahtar-123');
ok($u->hasKey() && !$u->setupOpen(), 'anahtar oluştu, kurulum kalıcı kilitlendi');
ok(expectFail(fn () => $u->setupKey('baska-anahtar-999')) !== null, 'ikinci kurulum reddedildi');
ok(!str_contains((string) file_get_contents("$root/priv/data/admin.json"), 'dogru-anahtar'), 'anahtar düz metin saklanmıyor');
ok($u->verifyKey('dogru-anahtar-123', '1.1.1.1'), 'doğru anahtar kabul');
for ($i = 0; $i < 5; $i++) $u->verifyKey('yanlis', '2.2.2.2');
ok(expectFail(fn () => $u->verifyKey('dogru-anahtar-123', '2.2.2.2')) !== null, '5 hatalı denemeden sonra kilit');
ok($u->verifyKey('dogru-anahtar-123', '1.1.1.1'), 'başka IP etkilenmedi');
ok($mk($T0 + 901)->verifyKey('dogru-anahtar-123', '2.2.2.2'), '15 dakika sonra kilit kalktı');
$v = $mk($T0 + 2000);
for ($i = 0; $i < 30; $i++) $v->verifyKey('yanlis', "10.0.0.$i");
ok(expectFail(fn () => $v->verifyKey('dogru-anahtar-123', '9.9.9.9')) !== null, 'farklı IP\'lerden toplam 30 hata → herkese geçici kilit');
ok($mk($T0 + 4000)->verifyKey(str_repeat('x', 5000), '8.8.8.8') === false, 'çok uzun anahtar reddedilir, hata vermez');
clearstatcache();
ok((fileperms("$root/priv/data/admin.json") & 0777) === 0600, 'admin.json yalnızca sahibine açık (0600)');
ok((fileperms("$root/priv/data") & 0777) === 0700, 'data/ klasörü yalnızca sahibine açık (0700)');
$u->log("sahte\n2026-01-01 00:00:00  Kuruldu: v9.9.9");
ok(!str_contains(implode("\n", $u->logTail(3)), "\n2026-01-01"), 'log satırı sahteciliği engellendi');
rr($root);
[$root, $gh, $mk] = env($T0);
$mk();
ok(!$mk($T0 + 86401)->setupOpen(), 'kurulum 24 saat sonra kendiliğinden kapanır');
rr($root);

echo "\n" . ($fails ? "$fails / $count test BAŞARISIZ\n" : "$count test geçti\n");
exit($fails ? 1 : 0);
