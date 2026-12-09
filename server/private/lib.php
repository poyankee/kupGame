<?php
/**
 * Küp Atölyesi — sunucu tarafı güncelleyici (PHP 8+, ZipArchive, cURL).
 *
 * Bu dosya web kökünün DIŞINDA durur (~/kup-guncelleyici/). Tarayıcıdan doğrudan açılamaz.
 * guncelle/ping.php ve guncelle/admin.php bu dosyayı yükler.
 *
 * Güvenlik ilkeleri (PROJE_PLANI §11.4):
 *  - Zip'in SHA-256'sı Release'teki .sha256 dosyasıyla doğrulanır.
 *  - Zip girdileri yazılmadan önce TAMAMEN denetlenir: `..`, mutlak yol, ters bölü, gizli dosya,
 *    izinsiz uzantı (php, phtml, htaccess…) varsa hiçbir şey yazılmaz.
 *  - Canlı site en son adımda, `rename` ile atomik olarak değiştirilir. Her hatada eski hâli çalışır.
 *  - Güncelleyici yalnızca web kökündeki uygulama dosyalarına dokunur; kendini ve guncelle/ klasörünü güncelleyemez.
 */

declare(strict_types=1);

const KU_ALLOWED_EXT = ['html', 'js', 'css', 'json', 'svg', 'png', 'webp', 'jpg', 'ico', 'woff2', 'mp3', 'ogg', 'webmanifest', 'txt'];
const KU_CHECK_INTERVAL = 900;        // GitHub'a en fazla 15 dakikada bir sorulur
const KU_LOCK_STALE = 600;            // 10 dakikadan eski kilit "takılmış" sayılır
const KU_ASSET_MAX_AGE = 7 * 86400;   // kullanılmayan asset'ler 7 gün sonra silinir
const KU_KEEP_BACKUPS = 3;
const KU_MAX_FAILS = 5;               // 15 dakikada en fazla 5 hatalı anahtar denemesi
const KU_FAIL_WINDOW = 900;
const KU_SETUP_WINDOW = 86400;        // ilk anahtar, kurulumdan sonraki 24 saat içinde belirlenebilir
const KU_MAX_FAILS_ALL = 30;          // tüm IP'ler toplamı: 15 dakikada 30 hatalı denemeden sonra herkese kilit
const KU_MAX_DOWNLOAD = 50 * 1024 * 1024;   // indirilen zip en fazla 50 MB
const KU_MAX_UNPACKED = 200 * 1024 * 1024;  // açılmış toplam boyut en fazla 200 MB (zip bombasına karşı)
const KU_MAX_ENTRIES = 3000;
const KU_MIN_KEY = 10;

final class UpdateError extends RuntimeException {}

/** Yapılandırma: config.example.php varsayılanları + (varsa) config.php. Sır değildir; anahtar ayrı dosyada. */
function ku_config(string $priv): array
{
    $cfg = [
        'repo' => 'poyankee/kupGame',
        'auto_install' => true,
        'token' => '',
        'asset_prefix' => 'kup-atolyesi',
    ];
    foreach (['config.example.php', 'config.php'] as $f) {
        $p = $priv . '/' . $f;
        if (is_file($p)) {
            $c = require $p;
            if (is_array($c)) $cfg = array_merge($cfg, $c);
        }
    }
    return $cfg;
}

/** Varsayılan HTTP istemcisi (cURL). Döner: [status, body]. */
function ku_http_curl(?string $token = null): callable
{
    return function (string $url, ?string $saveTo = null) use ($token): array {
        $ch = curl_init($url);
        $headers = ['User-Agent: kup-atolyesi-guncelleyici', 'Accept: application/vnd.github+json'];
        if ($token) $headers[] = 'Authorization: Bearer ' . $token;
        $fh = null;
        $opts = [
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_MAXREDIRS => 5,
            CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_TIMEOUT => 120,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
            CURLOPT_REDIR_PROTOCOLS => CURLPROTO_HTTPS,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_SSL_VERIFYHOST => 2,
            CURLOPT_MAXFILESIZE => KU_MAX_DOWNLOAD,
        ];
        if ($saveTo !== null) {
            $fh = fopen($saveTo, 'wb');
            if (!$fh) throw new UpdateError('Geçici dosya açılamadı.');
            $opts[CURLOPT_FILE] = $fh;
        } else {
            $opts[CURLOPT_RETURNTRANSFER] = true;
        }
        curl_setopt_array($ch, $opts);
        $body = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        if ($fh) fclose($fh);
        if ($body === false) throw new UpdateError('Bağlantı hatası: ' . $err);
        return [$status, $saveTo === null ? (string) $body : ''];
    };
}

final class Updater
{
    /** @var callable */
    private $http;

    public function __construct(
        private array $cfg,
        private string $priv,
        private string $web,
        ?callable $http = null,
        private ?int $now = null,
    ) {
        $this->http = $http ?? ku_http_curl($cfg['token'] ?: null);
        foreach (['tmp', 'staging', 'backups', 'data'] as $d) {
            if (!is_dir("$priv/$d")) @mkdir("$priv/$d", 0700, true);
        }
        // Paylaşımlı sunucuda diğer hesaplar okuyamasın: güncelleyici klasörü yalnızca bu hesaba açık.
        @chmod($priv, 0700);
        @chmod("$priv/data", 0700);
        foreach (glob("$priv/data/*") ?: [] as $f) @chmod($f, 0600);
        $this->protectDir($priv);
        if (!is_file("$priv/data/installed_at")) @file_put_contents("$priv/data/installed_at", (string) $this->time());
    }

    private function time(): int { return $this->now ?? time(); }

    /** Klasör web kökündeyse (B planı) tarayıcı erişimini kapatan .htaccess. */
    private function protectDir(string $dir): void
    {
        $h = "$dir/.htaccess";
        if (!is_file($h)) @file_put_contents($h, "Require all denied\nDeny from all\n");
    }

    // ---------------- durum dosyaları ----------------

    private function readJson(string $file, array $def = []): array
    {
        $p = "{$this->priv}/$file";
        if (!is_file($p)) return $def;
        $j = json_decode((string) file_get_contents($p), true);
        return is_array($j) ? $j : $def;
    }

    private function writeJson(string $file, array $data): void
    {
        $p = "{$this->priv}/$file";
        $tmp = $p . '.tmp' . bin2hex(random_bytes(3));
        file_put_contents($tmp, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
        @chmod($tmp, 0600);
        rename($tmp, $p);
    }

    public function log(string $msg): void
    {
        $msg = (string) preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $msg); // satır sahteciliğine karşı
        $line = date('Y-m-d H:i:s', $this->time()) . '  ' . mb_substr($msg, 0, 500) . "\n";
        @file_put_contents("{$this->priv}/log.txt", $line, FILE_APPEND | LOCK_EX);
        // log 200 KB'ı geçerse son yarısı kalır
        $p = "{$this->priv}/log.txt";
        if (@filesize($p) > 200_000) {
            $all = (string) file_get_contents($p);
            file_put_contents($p, substr($all, -100_000));
        }
    }

    public function logTail(int $n = 20): array
    {
        $p = "{$this->priv}/log.txt";
        if (!is_file($p)) return [];
        $lines = preg_split('/\r?\n/', trim((string) file_get_contents($p))) ?: [];
        return array_slice($lines, -$n);
    }

    public function state(): array { return $this->readJson('data/state.json'); }
    private function setState(array $patch): void { $this->writeJson('data/state.json', array_merge($this->state(), $patch)); }

    public function autoInstall(): bool
    {
        $s = $this->state();
        return array_key_exists('auto_install', $s) ? (bool) $s['auto_install'] : (bool) $this->cfg['auto_install'];
    }

    public function setAutoInstall(bool $on): void
    {
        $this->setState(['auto_install' => $on]);
        $this->log('Otomatik kurulum ' . ($on ? 'açıldı.' : 'kapatıldı.'));
    }

    public function currentVersion(): ?string
    {
        $p = "{$this->web}/version.json";
        if (!is_file($p)) return null;
        $j = json_decode((string) file_get_contents($p), true);
        return is_array($j) && isset($j['version']) ? (string) $j['version'] : null;
    }

    // ---------------- GitHub kontrolü ----------------

    /** GitHub'daki son sürümü döner (15 dk önbellekli). */
    public function check(bool $force = false): array
    {
        $cache = $this->readJson('cache.json');
        if (!$force && isset($cache['checked_at']) && $this->time() - (int) $cache['checked_at'] < KU_CHECK_INTERVAL) {
            return $cache;
        }
        $url = "https://api.github.com/repos/{$this->cfg['repo']}/releases/latest";
        try {
            [$status, $body] = ($this->http)($url, null);
            if ($status === 404) {
                $cache = ['checked_at' => $this->time(), 'latest' => null, 'error' => null];
            } elseif ($status !== 200) {
                throw new UpdateError("GitHub yanıtı: HTTP $status");
            } else {
                $rel = json_decode($body, true);
                if (!is_array($rel) || empty($rel['tag_name'])) throw new UpdateError('GitHub yanıtı okunamadı.');
                $tag = (string) $rel['tag_name'];
                $zipName = "{$this->cfg['asset_prefix']}-$tag.zip";
                $zipUrl = $shaUrl = null;
                foreach ($rel['assets'] ?? [] as $a) {
                    if (($a['name'] ?? '') === $zipName) $zipUrl = $a['browser_download_url'] ?? null;
                    if (($a['name'] ?? '') === "$zipName.sha256") $shaUrl = $a['browser_download_url'] ?? null;
                }
                $cache = [
                    'checked_at' => $this->time(),
                    'latest' => ['tag' => $tag, 'version' => ltrim($tag, 'v'), 'zip' => $zipUrl, 'sha' => $shaUrl, 'name' => $zipName],
                    'error' => null,
                ];
            }
        } catch (Throwable $e) {
            $cache = ['checked_at' => $this->time(), 'latest' => $cache['latest'] ?? null, 'error' => $e->getMessage()];
            $this->log('Kontrol hatası: ' . $e->getMessage());
        }
        $this->writeJson('cache.json', $cache);
        return $cache;
    }

    /** Ziyaretle tetiklenen iş: kontrol et, gerekiyorsa kur. */
    public function tick(): string
    {
        $c = $this->check(false);
        $latest = $c['latest'] ?? null;
        if (!$latest) return 'yok';
        $cur = $this->currentVersion();
        if ($cur !== null && version_compare($latest['version'], $cur, '<=')) return 'güncel';
        if (!$this->autoInstall()) return 'bekliyor';
        // Geri alınan sürüm, daha yenisi çıkana kadar kendiliğinden tekrar kurulmaz.
        if (($this->state()['skip_version'] ?? null) === $latest['version']) return 'atlandı';
        try {
            $this->install($latest);
            return 'kuruldu';
        } catch (UpdateError $e) {
            return 'hata';
        }
    }

    // ---------------- kilit ----------------

    private function lock(): void
    {
        $p = "{$this->priv}/update.lock";
        if (is_file($p) && $this->time() - (int) @filemtime($p) > KU_LOCK_STALE && ($this->now === null)) {
            @unlink($p);
        }
        $fh = @fopen($p, 'x');
        if (!$fh) throw new UpdateError('Başka bir kurulum sürüyor (update.lock).');
        fwrite($fh, (string) getmypid());
        fclose($fh);
    }

    private function unlock(): void { @unlink("{$this->priv}/update.lock"); }

    // ---------------- zip denetimi ----------------

    /** Zip girdi adını denetler; geçersizse sebebi döner, geçerliyse null. */
    public static function badEntry(string $name): ?string
    {
        if ($name === '' || str_contains($name, "\0")) return 'boş ad';
        if (str_contains($name, '\\')) return 'ters bölü';
        if ($name[0] === '/' || preg_match('/^[A-Za-z]:/', $name)) return 'mutlak yol';
        if (strlen($name) > 200) return 'çok uzun ad';
        if (!preg_match('#^[A-Za-z0-9._/-]+$#', $name)) return 'izinsiz karakter';
        if (str_starts_with($name, 'guncelle/') || str_starts_with($name, 'kup-guncelleyici/')) return 'korunan klasör';
        if (str_ends_with($name, '/')) return null; // klasör
        $parts = explode('/', $name);
        foreach ($parts as $p) {
            if ($p === '..' || $p === '.' || $p === '') return 'geçersiz yol (..)';
            if ($p[0] === '.') return 'gizli dosya';
        }
        $file = end($parts);
        $dot = strrpos($file, '.');
        if ($dot === false) return 'uzantısız dosya';
        // "x.php.js" gibi çift uzantıları da reddet (bazı sunucular php olarak çalıştırır)
        foreach (array_slice(explode('.', strtolower($file)), 1, -1) as $mid) {
            if (preg_match('/^(php\d?|phtml|phar|cgi|pl|py|sh|htaccess|htpasswd|shtml)$/', $mid)) return 'tehlikeli çift uzantı';
        }
        $ext = strtolower(substr($file, $dot + 1));
        if (!in_array($ext, KU_ALLOWED_EXT, true)) return "izinsiz uzantı (.$ext)";
        return null;
    }

    // ---------------- kurulum ----------------

    /** @param array{tag:string,version:string,zip:?string,sha:?string,name:string} $rel */
    public function install(array $rel): void
    {
        $this->lock();
        $tmpZip = "{$this->priv}/tmp/" . basename($rel['name']);
        $stage = "{$this->priv}/staging/" . preg_replace('/[^0-9A-Za-z.\-]/', '', $rel['tag']);
        try {
            $this->log("Kurulum başladı: {$rel['tag']}");
            if (empty($rel['zip']) || empty($rel['sha'])) throw new UpdateError('Release dosyaları eksik (zip veya sha256).');

            // 1) indir + SHA-256
            [$st] = ($this->http)($rel['zip'], $tmpZip);
            if ($st !== 200 || !is_file($tmpZip)) throw new UpdateError("Zip indirilemedi (HTTP $st).");
            if (filesize($tmpZip) > KU_MAX_DOWNLOAD) throw new UpdateError('Zip çok büyük.');
            [$st2, $shaBody] = ($this->http)($rel['sha'], null);
            if ($st2 !== 200) throw new UpdateError("SHA-256 dosyası indirilemedi (HTTP $st2).");
            if (!preg_match('/\b([a-f0-9]{64})\b/i', $shaBody, $m)) throw new UpdateError('SHA-256 dosyası okunamadı.');
            $actual = hash_file('sha256', $tmpZip);
            if (!hash_equals(strtolower($m[1]), (string) $actual)) throw new UpdateError('SHA-256 uyuşmuyor; dosya bozuk ya da değiştirilmiş.');

            // 2) girdileri tamamen denetle (hiçbir şey yazmadan)
            $zip = new ZipArchive();
            if ($zip->open($tmpZip) !== true) throw new UpdateError('Zip açılamadı.');
            $files = [];
            if ($zip->numFiles > KU_MAX_ENTRIES) { $zip->close(); throw new UpdateError('Zip çok fazla dosya içeriyor.'); }
            $total = 0;
            for ($i = 0; $i < $zip->numFiles; $i++) {
                $stat = $zip->statIndex($i);
                $total += (int) ($stat['size'] ?? 0);
                if ($total > KU_MAX_UNPACKED) { $zip->close(); throw new UpdateError('Zip açıldığında çok büyük.'); }
                $name = (string) $zip->getNameIndex($i);
                if ($bad = self::badEntry($name)) {
                    $zip->close();
                    throw new UpdateError("Zip reddedildi: \"$name\" ($bad).");
                }
                if (!str_ends_with($name, '/')) $files[] = $name;
            }
            if (!in_array('index.html', $files, true) || !in_array('version.json', $files, true)) {
                $zip->close();
                throw new UpdateError('Zip içinde index.html veya version.json yok.');
            }
            $vj = json_decode((string) $zip->getFromName('version.json'), true);
            $zv = is_array($vj) ? (string) ($vj['version'] ?? '') : '';
            if ($zv !== $rel['version']) {
                $zip->close();
                throw new UpdateError("Sürüm uyuşmuyor: zip $zv, etiket {$rel['version']}.");
            }

            // 3) staging'e aç (girdi girdi; extractTo kullanılmaz)
            $this->rrmdir($stage);
            mkdir($stage, 0755, true);
            foreach ($files as $name) {
                $dest = "$stage/$name";
                if (!is_dir(dirname($dest))) mkdir(dirname($dest), 0755, true);
                $in = $zip->getStream($name);
                if (!$in) { $zip->close(); throw new UpdateError("Girdi okunamadı: $name"); }
                $out = fopen($dest, 'wb');
                // Başlıktaki boyut yalan söylese bile fazlası yazılmaz
                $limit = (int) ($zip->statName($name)['size'] ?? 0);
                $n = stream_copy_to_stream($in, $out, $limit + 1);
                if ($n !== $limit) { fclose($in); fclose($out); $zip->close(); throw new UpdateError("Girdi boyutu tutarsız: $name"); }
                fclose($in);
                fclose($out);
            }
            $zip->close();

            // 4) mevcut sürümü yedekle
            $old = $this->currentVersion();
            if ($old !== null) $this->backup($old);

            // 5) yeni dosyaları ekle (index.html ve version.json hariç); hash'li adlar çakışmaz
            foreach ($files as $name) {
                if ($name === 'index.html' || $name === 'version.json') continue;
                $dest = "{$this->web}/$name";
                if (!is_dir(dirname($dest))) mkdir(dirname($dest), 0755, true);
                if (!copy("$stage/$name", "$dest.ku-new")) throw new UpdateError("Dosya yazılamadı: $name");
                rename("$dest.ku-new", $dest);
            }

            // 6) en son: index.html ve version.json atomik değişim
            $this->swapEntry("$stage/index.html", "$stage/version.json");
            $this->writeJson('data/manifest-current.json', ['version' => $rel['version'], 'files' => $files]);

            // 7) temizlik
            $this->rrmdir($stage);
            @unlink($tmpZip);
            $this->setState(['skip_version' => null]);
            $this->cleanup();
            $this->log("Kuruldu: {$rel['tag']}" . ($old ? " (önceki: v$old)" : ''));
        } catch (Throwable $e) {
            $this->rrmdir($stage);
            @unlink($tmpZip);
            $this->log('Kurulum iptal: ' . $e->getMessage());
            throw $e instanceof UpdateError ? $e : new UpdateError($e->getMessage(), 0, $e);
        } finally {
            $this->unlock();
        }
    }

    /** index.html ve version.json'ı geçici dosya + rename ile değiştirir. */
    private function swapEntry(string $indexSrc, string $versionSrc): void
    {
        $tmpI = "{$this->web}/.index.html.ku-new";
        $tmpV = "{$this->web}/.version.json.ku-new";
        if (!copy($indexSrc, $tmpI) || !copy($versionSrc, $tmpV)) {
            @unlink($tmpI); @unlink($tmpV);
            throw new UpdateError('Giriş dosyaları yazılamadı.');
        }
        // Önce index.html: yeni index eski version.json ile bir an yan yana olabilir; tersi istemcide gereksiz "yeni sürüm" uyarısı verirdi.
        rename($tmpI, "{$this->web}/index.html");
        rename($tmpV, "{$this->web}/version.json");
    }

    private function backup(string $ver): void
    {
        $dir = "{$this->priv}/backups/" . preg_replace('/[^0-9A-Za-z.\-]/', '', $ver);
        if (!is_dir($dir)) mkdir($dir, 0755, true);
        @copy("{$this->web}/index.html", "$dir/index.html");
        @copy("{$this->web}/version.json", "$dir/version.json");
        $man = $this->readJson('data/manifest-current.json');
        if (($man['version'] ?? null) !== $ver) $man = ['version' => $ver, 'files' => $this->scanWeb()];
        file_put_contents("$dir/manifest.json", json_encode($man, JSON_UNESCAPED_SLASHES));
        touch($dir, $this->time());
    }

    /** Web kökündeki uygulama dosyaları (manifest yoksa: ilk elle kurulum). */
    private function scanWeb(): array
    {
        $out = ['index.html', 'version.json'];
        $base = "{$this->web}/assets";
        if (!is_dir($base)) return $out;
        $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($base, FilesystemIterator::SKIP_DOTS));
        foreach ($it as $f) {
            if ($f->isFile()) $out[] = 'assets/' . str_replace('\\', '/', substr($f->getPathname(), strlen($base) + 1));
        }
        return $out;
    }

    /** Yedekler, yeniden eskiye. */
    public function backups(): array
    {
        $list = [];
        foreach (glob("{$this->priv}/backups/*", GLOB_ONLYDIR) ?: [] as $d) {
            if (is_file("$d/index.html") && is_file("$d/version.json")) $list[] = ['version' => basename($d), 'time' => filemtime($d)];
        }
        usort($list, fn ($a, $b) => $b['time'] <=> $a['time'] ?: version_compare($b['version'], $a['version']));
        return $list;
    }

    /** Bir önceki sürüme döner. Geri alınan sürüm, daha yenisi çıkana kadar otomatik kurulmaz. */
    public function rollback(): string
    {
        $this->lock();
        try {
            $cur = $this->currentVersion();
            $target = null;
            foreach ($this->backups() as $b) {
                if ($b['version'] !== $cur) { $target = $b['version']; break; }
            }
            if ($target === null) throw new UpdateError('Dönülecek yedek yok.');
            $dir = "{$this->priv}/backups/$target";
            $man = json_decode((string) @file_get_contents("$dir/manifest.json"), true);
            $files = is_array($man) ? ($man['files'] ?? []) : [];
            foreach ($files as $f) {
                if ($f === 'index.html' || $f === 'version.json') continue;
                if (self::badEntry($f) || !is_file("{$this->web}/$f")) throw new UpdateError("v$target için gereken dosya yok: $f");
            }
            if ($cur !== null) $this->backup($cur);
            $this->swapEntry("$dir/index.html", "$dir/version.json");
            $this->writeJson('data/manifest-current.json', ['version' => $target, 'files' => $files]);
            if ($cur !== null) $this->setState(['skip_version' => $cur]);
            touch($dir, $this->time() + 1);
            $this->log("Geri alındı: v$cur → v$target");
            return $target;
        } catch (Throwable $e) {
            $this->log('Geri alma iptal: ' . $e->getMessage());
            throw $e instanceof UpdateError ? $e : new UpdateError($e->getMessage(), 0, $e);
        } finally {
            $this->unlock();
        }
    }

    /** Eski yedekleri ve hiçbir yedeğin kullanmadığı 7 günden eski asset'leri siler. */
    private function cleanup(): void
    {
        $b = $this->backups();
        foreach (array_slice($b, KU_KEEP_BACKUPS) as $old) $this->rrmdir("{$this->priv}/backups/{$old['version']}");
        $keep = [];
        $cur = $this->readJson('data/manifest-current.json');
        foreach ($cur['files'] ?? [] as $f) $keep[$f] = true;
        foreach (array_slice($b, 0, KU_KEEP_BACKUPS) as $bk) {
            $m = json_decode((string) @file_get_contents("{$this->priv}/backups/{$bk['version']}/manifest.json"), true);
            foreach (($m['files'] ?? []) as $f) $keep[$f] = true;
        }
        foreach ($this->scanWeb() as $f) {
            if (!str_starts_with($f, 'assets/') || isset($keep[$f])) continue;
            $p = "{$this->web}/$f";
            if ($this->time() - (int) filemtime($p) > KU_ASSET_MAX_AGE) @unlink($p);
        }
    }

    private function rrmdir(string $dir): void
    {
        if (!is_dir($dir)) return;
        $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::CHILD_FIRST);
        foreach ($it as $f) $f->isDir() ? rmdir($f->getPathname()) : unlink($f->getPathname());
        rmdir($dir);
    }

    // ---------------- yönetici anahtarı ----------------

    public function hasKey(): bool { return is_file("{$this->priv}/data/admin.json"); }

    public function setupOpen(): bool
    {
        if ($this->hasKey()) return false;
        $at = (int) @file_get_contents("{$this->priv}/data/installed_at");
        return $this->time() - $at < KU_SETUP_WINDOW;
    }

    public function setupKey(string $key, string $ip = '?'): void
    {
        if (!$this->setupOpen()) throw new UpdateError('Kurulum kapalı.');
        $len = function_exists('mb_strlen') ? mb_strlen($key) : strlen($key);
        if ($len < KU_MIN_KEY) throw new UpdateError('Anahtar en az ' . KU_MIN_KEY . ' karakter olmalı.');
        if (strlen($key) > 200) throw new UpdateError('Anahtar çok uzun.');
        $p = "{$this->priv}/data/admin.json";
        $fh = @fopen($p, 'x'); // aynı anda iki kurulum olmasın
        if (!$fh) throw new UpdateError('Kurulum kapalı.');
        fwrite($fh, json_encode(['hash' => password_hash($key, PASSWORD_DEFAULT), 'created' => $this->time()]));
        fclose($fh);
        @chmod($p, 0600);
        $this->log("Yönetici anahtarı oluşturuldu ($ip); kurulum kalıcı olarak kilitlendi.");
    }

    /** Anahtarı doğrular; IP başına 15 dakikada 5, toplamda 30 hatalı denemeden sonra kilitler. */
    public function verifyKey(string $key, string $ip): bool
    {
        $p = "{$this->priv}/data/fails.json";
        $fh = fopen($p, 'c+');
        if (!$fh || !flock($fh, LOCK_EX)) throw new UpdateError('Deneme kaydı açılamadı.');
        try {
            @chmod($p, 0600);
            $fails = json_decode((string) stream_get_contents($fh), true);
            if (!is_array($fails)) $fails = [];
            $t = $this->time();
            foreach ($fails as $k => $v) {
                $fails[$k] = array_values(array_filter((array) $v, fn ($x) => $t - (int) $x < KU_FAIL_WINDOW));
                if (!$fails[$k]) unset($fails[$k]);
            }
            $mine = $fails[$ip] ?? [];
            $all = array_sum(array_map('count', $fails));
            if (count($mine) >= KU_MAX_FAILS || $all >= KU_MAX_FAILS_ALL) {
                throw new UpdateError('Çok fazla hatalı deneme. 15 dakika sonra tekrar dene.');
            }
            $a = $this->readJson('data/admin.json');
            $ok = $key !== '' && strlen($key) <= 200 && isset($a['hash']) && password_verify($key, (string) $a['hash']);
            if (!$ok) {
                $mine[] = $t;
                $fails[$ip] = $mine;
                if (count($mine) === KU_MAX_FAILS) $this->log("Hatalı anahtar sınırı aşıldı: $ip");
            }
            ftruncate($fh, 0);
            rewind($fh);
            fwrite($fh, json_encode($fails));
            return $ok;
        } finally {
            flock($fh, LOCK_UN);
            fclose($fh);
        }
    }

    // ---------------- gereksinimler ----------------

    public function requirements(): array
    {
        $w = fn (string $d) => is_dir($d) && is_writable($d);
        return [
            ['name' => 'PHP 8.0 veya üstü', 'ok' => version_compare(PHP_VERSION, '8.0.0', '>='), 'info' => PHP_VERSION],
            ['name' => 'ZipArchive', 'ok' => class_exists('ZipArchive'), 'info' => ''],
            ['name' => 'cURL', 'ok' => function_exists('curl_init'), 'info' => ''],
            ['name' => 'Site klasörüne yazma', 'ok' => $w($this->web), 'info' => ''],
            ['name' => 'Güncelleyici klasörüne yazma', 'ok' => $w($this->priv), 'info' => ''],
            ['name' => 'Güncelleyici web kökünün dışında', 'ok' => !str_starts_with(realpath($this->priv) ?: $this->priv, (realpath($this->web) ?: $this->web) . '/'), 'info' => ''],
        ];
    }

    public function status(): array
    {
        $c = $this->readJson('cache.json');
        return [
            'current' => $this->currentVersion(),
            'latest' => $c['latest']['version'] ?? null,
            'checked_at' => $c['checked_at'] ?? null,
            'check_error' => $c['error'] ?? null,
            'auto_install' => $this->autoInstall(),
            'skip_version' => $this->state()['skip_version'] ?? null,
            'locked' => is_file("{$this->priv}/update.lock"),
            'backups' => array_column($this->backups(), 'version'),
            'log' => $this->logTail(20),
            'requirements' => $this->requirements(),
            'repo' => $this->cfg['repo'],
        ];
    }
}

/** Güncelleyici klasörünü bulur: önce web kökünün yanındaki ~/kup-guncelleyici, sonra web kökünün içi (B planı). */
function ku_boot(string $web): Updater
{
    $priv = __DIR__;
    return new Updater(ku_config($priv), $priv, $web);
}
