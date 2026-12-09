# Küp Atölyesi — sunucuya ilk kurulum (bir kerelik)

Bu kurulumu **bir kez** yaparsın. Sonra site, GitHub'da yeni sürüm yayınlandıkça kendini günceller.
Her şey tabletten, hosting panelinin **Dosya Yöneticisi** ile yapılabilir.

## Ne gerekiyor?
- Alt alan adı (ör. `kup.siten.com`) ve HTTPS (AutoSSL / Let's Encrypt) açık olmalı.
- PHP 8+, ZipArchive, cURL. `kontrol.php` sayfası bunları denetler; hepsi yeşilse devam.

## Klasör düzeni

```
/home/KULLANICI/
├── kup-guncelleyici/        ← güncelleyici (web kökünün DIŞINDA, tarayıcıdan açılamaz)
│   ├── lib.php
│   └── config.example.php
└── kup.siten.com/           ← alt alan adının klasörü (web kökü)
    ├── index.html, version.json, assets/ …   ← uygulama
    ├── .htaccess
    └── guncelle/ping.php, guncelle/admin.php
```

## Adımlar

1. **Paketi indir.** Sana verilen `kurulum-*.zip` dosyasını tablete indir.
   (Genel kurulumda: GitHub Releases'ten `kup-atolyesi-vX.Y.Z.zip` ve `sunucu-dosyalari-vX.Y.Z.zip`.)
2. **Panelde Dosya Yöneticisi'ni aç** ve en üst klasöre, yani ev klasörüne git (`/home/KULLANICI`).
   İçinde alt alan adının klasörünü (`kup.siten.com`) görmelisin.
3. **Yükle (Upload)** ile zip'i bu ev klasörüne yükle.
4. Zip'e dokun, **Ayıkla / Extract** de, hedef klasör olarak ev klasörünü (`/home/KULLANICI`) bırak.
   Zip içinde `kup.siten.com/` ve `kup-guncelleyici/` klasörleri var; ikisi de doğru yere açılır.
   "Dosyaların üzerine yazılsın mı?" diye sorarsa **evet** de.
5. Yüklediğin zip'i ve alt alan adı klasöründeki **`kontrol.php`'yi sil**.
6. Tarayıcıda **`https://kup.siten.com/#/yonetim`** adresini aç.
   - **Yönetici anahtarını oluştur:** en az 10 karakter, tahmin edilmesi zor. Bir yere not et.
   - Bu ekran kurulumdan sonraki **24 saat** içinde ve **yalnızca bir kez** açıktır; anahtar oluşunca kalıcı olarak kilitlenir.
7. Anahtarla giriş yap. **Sunucu gereksinimleri** listesinin tamamı yeşil olmalı.

Bitti. Öğrenciler yalnızca `https://kup.siten.com` adresini kullanır; yönetim sayfasının bağlantısı arayüzde yoktur.

## Güncelleme nasıl çalışır?
- Biri siteyi açtığında site arka planda `guncelle/ping.php`'yi çağırır (en fazla 15 dakikada bir GitHub'a sorar).
- Yeni sürüm varsa indirir, SHA-256 ile doğrular, güvenlik denetiminden geçirir ve kurar. Hata olursa site eski hâliyle çalışmaya devam eder.
- Açık sekmelerde "Yeni sürüm hazır, yenile" bildirimi çıkar; öğrencinin ilerlemesi kaybolmaz.
- `#/yonetim` sayfasında: **Şimdi kontrol et · Güncelle · Önceki sürüme dön**, otomatik kurulumu aç/kapat, son kayıtlar.
- Geri aldığın sürüm, daha yenisi çıkana kadar kendiliğinden tekrar kurulmaz.

## İsteğe bağlı: saatlik cron
Site hiç açılmasa da güncellensin istersen panelde **Cron Jobs** bölümüne saatte bir şunu ekle:

```
php /home/KULLANICI/kup.siten.com/guncelle/ping.php
```

## Sunucu dosyalarını güncellemek (nadiren)
Güncelleyici güvenlik gereği `.php` ve `.htaccess` dosyalarını kendisi değiştiremez. Bunlar değiştiğinde sürüm notunda yazar
ve sana `sunucu-guncelleme-*.zip` verilir: ilk kurulumdaki gibi ev klasörüne yükleyip ayıkla (üzerine yaz). Uygulama dosyalarına dokunmaz.

## Güvenlik notları
- Siteyi kim güncelleyebilir? GitHub deposuna sürüm yayınlayabilen herkes. **GitHub hesabında iki adımlı doğrulamayı (2FA) aç.**
- Yönetici anahtarı sunucuda yalnızca hash olarak durur; 15 dakikada IP başına 5, toplamda 30 hatalı denemeden sonra giriş geçici olarak kapanır.
- Yönetim sayfası yalnızca HTTPS'te ve yalnızca aynı siteden gelen isteklerle çalışır.

## Sorun çıkarsa
- **Anahtarı unuttum / kurulum süresi doldu:** Dosya Yöneticisi'nde `kup-guncelleyici/data` klasörünü sil, `#/yonetim`'i yeniden aç (24 saatlik kurulum penceresi yeniden başlar).
- **Kayıtlar:** `kup-guncelleyici/log.txt`.
- **Takılı kurulum:** `kup-guncelleyici/update.lock` 10 dakikadan eskiyse kendiliğinden silinir; acil durumda elle silebilirsin.
- **Güncelleyici dosyaları (`.php`, `.htaccess`) kendini güncellemez.** Bunlar değiştiğinde sürüm notunda yazar; `sunucu-dosyalari-vX.Y.Z.zip`'ten elle yüklenir.
