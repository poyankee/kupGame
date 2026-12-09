# Değişiklik günlüğü

## [Yayınlanmadı]

## [0.1.1] - 2026-12-09

### Güvenlik
- Tarayıcı güvenlik başlıkları: içerik güvenlik politikası (CSP), HSTS, çerçeveye gömme yasağı, izin politikası.
- Yönetim API'si yalnızca aynı siteden gelen JSON isteklerini kabul ediyor (CSRF koruması); hata ayrıntıları dışarı sızmıyor.
- Hatalı anahtar sınırına tüm IP'ler için toplam üst sınır eklendi; yeni anahtarlar en az 10 karakter.
- Güncelleyici: dosya adlarında yalnızca güvenli karakterler, indirme ve açılmış boyut sınırları (zip bombasına karşı), dosya izinleri yalnızca hesap sahibine açık, log sahteciliğine karşı temizleme.
- `guncelle/` klasöründe yalnızca iki betik çalışabiliyor; gizli dosyalar ve `.md`, `.zip`, `.log` gibi türler web'den açılmıyor.
- CI iş akışları en az yetkiyle çalışıyor.

## [0.1.0] - 2026-12-08

### Eklendi
- Yayın hattı: `npm run release`, GitHub Actions ile sürüm paketleri ve SHA-256.
- Sunucuda kendini güncelleyen PHP güncelleyici (doğrulama, güvenlik denetimi, atomik kurulum, yedek ve geri alma).
- Yönetim sayfası (`#/yonetim`) ve öğrenciler için "Yeni sürüm hazır" bildirimi.
- Proje altyapısı (Vite + React + TypeScript + Three.js), CI iş akışı.
- Tasarım sistemi: Gece ve Gündüz temaları, sunum modu, tok "oyun" düğmeleri, gömülü Türkçe fontlar, Web Audio ses efektleri.
- Ana sayfa: modül kartları, Günün Yapısı / Kendini Dene / Öğretmen kartları (yakında), kendiliğinden kurulup dağılan küp animasyonu.
- Profil: rumuz, 12 özgün küp avatarı, XP, seviye ve unvanlar, rozetler.
- M1 Küp Atölyesi: Ekle / Sil / Boya / Döndür, geri al–yinele, yerçekimi, hayalet küp, 6 hazır görünüm + izometrik (ortografik geçiş), yapıyı döndürme, canlı görünüm panelleri (silüet / renkli / sayılı), "görünümleri gizle" kartları, 12 örnek yapı, kaydet, paylaş linki, fotoğraf modu, klavye desteği, ilk açılış ipuçları.

### Tasarım
- Yeni tasarım dili "Color Pop": canlı modül renkleri, çıkartma selamlama, paket ikonları, 12 küp avatarı, 8 altıgen rozet.
- Ana sayfa: solda selamlama ve küp sahnesi, sağda 3×2 modül kartları, altta yardımcı kartlar.
- M1: sol araç rayı, sağda Görünümler ve Kamera kartları, isimli renk paleti, yerçekimi anahtarı sahnede.
- Profil: Avatarlar / Rozetler / Unvanlar sekmeleri. Seviye atlama kutlaması yenilendi.
