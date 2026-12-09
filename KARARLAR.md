# Kararlar

Planda (PROJE_PLANI.md) olmayan ya da plandan sapan kararlar. Her satır bir karar.

## Faz 1

- **GitHub deposu:** Yeni `kup-atolyesi` deposu açılmadı; bu oturuma bağlı mevcut `poyankee/kupGame` deposu kullanıldı (kullanıcı adı: `poyankee`). Paket ve sürüm dosyalarının adı yine `kup-atolyesi`. Geliştirme `claude/new-session-4pbepx` dalında.
- **Başlık fontu Rubik ExtraBold (800):** Lilita One'da `ğ Ğ ş Ş İ` glifleri yok (fontsource'un latin-ext dosyasında yalnızca 11 glif var), bu harfler başka bir fonta düşüyordu. Rubik latin + latin-ext ile tüm Türkçe harfleri kapsıyor. Metin fontu Nunito (600/800). Yalnızca latin ve latin-ext alt kümeleri `src/theme/fonts.css` içinde `unicode-range` ile gömülü.
- **Yerçekimi açıkken yan yüze dokunmak:** Küp, komşu sütunun en üstüne konur (havada duramayacağı için "düşer"). Alt yüze dokunmak bir şey yapmaz.
- **Yerçekimi tekrar açılınca** havadaki küpler animasyonla aşağı iner; bu bir adım olarak geri alınabilir.
- **Yan görünüm panellerinin yüksekliği:** `max(4, yapının yüksekliği + 1)` satır, en fazla 8. Böylece paneller boşuna uzun olmaz, yapı büyüdükçe genişler.
- **Havada kısmı olan örnek yapılar** (Köprü, Kemer) yerçekimi kapalı yüklenir. Paylaşılan linkteki yapı yerçekimine uymuyorsa o da yerçekimi kapalı açılır.
- **Kamera geçişi:** Hazır görünüme geçerken perspektif kamera 600 ms'de hedef yöne döner ve görüş açısı daralır (dolly zoom), bitince gerçek ortografik kameraya geçilir. Ortografik görünümdeyken sürükleyince ya da yakınlaştırınca perspektife geri dönülür.
- **Küp kenar çizgileri** geometri yerine dokuyla çiziliyor (InstancedMesh ile uyumlu, tek çizim çağrısı). Gece temasında kenarlar `emissiveMap` ile hafifçe parlıyor.
- **Ses efektleri varsayılan açık**, müzik yok (Faz 1'de müzik eklenmedi). Sessiz düğmesi üst çubukta her ekranda.
- **Sunum modu** temayı otomatik Gündüz'e alır; kullanıcı temayı elle seçtiyse seçimi korunur.
- **XP eşikleri:** n. seviye için toplam `25·(n−1)·n` XP (0, 50, 150, 300…). Unvanlar: 1–2 Çırak, 3–4 Kalfa, 5–7 Usta, 8–10 Mimar, 11–14 Baş Mimar, 15+ Efsane.
- **M1 ilerlemesi** dört kilometre taşından oluşur (her biri %25): 5+ küplük ilk yapı, hazır görünüme bakmak, yapıyı döndürmek, kaydetmek ya da paylaşmak.
- **`@react-three/drei` şimdilik kurulmadı:** Faz 1'de ihtiyaç olmadı (kamera kontrolü için doğrudan Three.js `OrbitControls`). Gerekirse sonraki fazlarda eklenecek.
- **Playwright testleri** (`e2e/smoke.mjs`, `scripts/screenshots.mjs`) bağımlılık olarak eklenmedi; sistemde kurulu Playwright ile çalışır. CI şimdilik birim testleri ve derlemeyi çalıştırır.
- **Paylaşım linki biçimi:** `#/atolye?y=<lz-string>`; kod içinde `{ v: 1, w, d, g: [x, y, z, renk, …] }`. Bozuk link hata vermez, nazik bir uyarı gösterir.
- **8. renk "beyaz":** Okabe–Ito paletindeki siyah, koyu temada görünmediği için beyazla değiştirildi.

## Color Pop tasarımı

- **Tasarım dili "Color Pop / Game Lab" benimsendi** (kaynak: `tasarim/color-pop/`). Paketteki açık/koyu tema bizim Gündüz/Gece temamıza eşlendi; renk ve ölçüler yalnızca `src/theme/tokens.css` içinde. Küp paleti (Okabe–Ito + beyaz) değişmedi.
- **Paket ikonları** `src/components/ui/packIcons.ts` dosyasına gömüldü (49 ikon, `currentColor`). Pakette karşılığı olmayan 7 ikon (tam ekrandan çık, eksi, sola/sağa çevir, göz kapalı, açınım, yıldız) aynı çizgi kalınlığıyla elle çizildi.
- **Rozet sembolleri:** Paketteki 8 rozet aynı altıgen çerçeveyi kullandığından, ayırt edilebilsinler diye ortalarına bir ikon bindirildi (Mimar = küp, Keskin Göz = göz, Ayna Avcısı = çevir, Katlama Ustası = açınım, Kural Kâşifi = ızgara, Litre Ustası = damla, Şimşek = şimşek, Kararlı = takvim). Kazanılmamış rozetler gri gösterilir.
- **M1 yatay düzeni** pakettekine göre üç sütun: solda araç rayı (araçlar, geri al/yinele, çevir, örnek/kaydet/paylaş/fotoğraf, Temizle), ortada sahne, sağda Görünümler ve Kamera kartları. Ekran genişliği 1100 px'in altına inince ray yalnızca ikonlara daralır. Dikey (telefon) düzen sekmeli olarak kaldı.
- **Profil penceresi** Avatarlar / Rozetler / Unvanlar sekmelerine bölündü; Unvanlar sekmesi altı unvanı seviye aralıklarıyla ve "Şu an" etiketiyle gösterir.
- **Seviye kutlaması** kupa + altıgen seviye rozeti olarak yeniden çizildi; süre yine 1 saniye ve tıklamayı engellemiyor.

## Faz 2 — yayın hattı

- **Sunucu:** `kup.poyrazdogan.com` (LiteSpeed, PHP 8.4). `kontrol.php` tüm gereksinimleri yeşil gösterdi; B planı (FTP) gerekmedi. Web kökü `~/kup.poyrazdogan.com`, güncelleyici `~/kup-guncelleyici`.
- **Etiketler çalışma dalından:** Sürüm etiketleri `claude/new-session-4pbepx` dalındaki commit'lerden atılır (plan `main` diyordu). Canlıya yine yalnızca etiketli sürümler gider.
- **Yönetici anahtarının ilk kurulumu:** Kullanıcı tabletten dosya düzenlemesin diye `config.php` gerekmez; anahtar `#/yonetim`'deki tek kullanımlık formla oluşturulur ve `kup-guncelleyici/data/admin.json` içine `password_hash` ile yazılır. Form, güncelleyicinin sunucuda ilk çalıştığı andan itibaren **24 saat** açıktır ve anahtar oluşunca kalıcı olarak kilitlenir. Sıfırlamak için `data/` klasörü silinir.
- **Anahtar oturumda değil, her istekte** `X-Admin-Key` başlığıyla gönderilir (HTTPS zorunlu); tarayıcıda yalnızca sekme oturumunda (`sessionStorage`) tutulur. Hatalı deneme sınırı IP başına 15 dakikada 5.
- **Geri alınan sürüm** daha yeni bir sürüm çıkana kadar otomatik olarak tekrar kurulmaz (aksi hâlde ping hemen geri kurardı).
- **Çift uzantılar da reddedilir** (`x.php.js` gibi); `guncelle/` klasörüne zip'ten dosya yazılamaz.
- **`.woff` yedek fontları kaldırıldı:** Güncelleyicinin izin listesinde yalnızca `woff2` var ve tüm hedef tarayıcılar `woff2` destekliyor. CI'da `scripts/check-dist.mjs` dist'te izinsiz dosya kalmadığını denetler.
- **Önbellek kuralı** `<If>` yerine Vite'ın hash'li dosya adlarına uyan `FilesMatch` ile yazıldı (LiteSpeed uyumu).
- **Uçtan uca güncelleme testi** ağsız yapılır (sahte GitHub); gerçek GitHub ile deneme canlı sunucuda yapılır.

## Güvenlik denetimi (v0.1.1)

- **Güven modeli:** Siteye ne kurulacağına GitHub deposu karar verir; SHA-256 dosyası aynı sürümden geldiği için bütünlüğü (bozulma) korur, kimliği HTTPS (GitHub) ve depo erişimi korur. Bu yüzden GitHub hesabında 2FA önerildi.
- **CSP `style-src 'self'`** ('unsafe-inline' olmadan): Uygulama satır içi `<style>` kullanmıyor; React stilleri CSSOM ile verdiği için engellenmiyor. Tarayıcıda denendi, ihlal yok.
- **Yönetim API'si** `Content-Type: application/json` ister; `Origin` ve `Sec-Fetch-Site` başlıkları varsa aynı köken olmalı. Böylece başka bir sitenin formu ya da betiği istek gönderemez (ilk kurulum dahil).
- **Yeni anahtarlar en az 10 karakter.** Daha önce oluşturulmuş anahtarlar geçerli kalır.
- **Hatalı deneme sınırı** IP başına 15 dakikada 5'e ek olarak tüm IP'ler için toplam 30. Dağıtık denemeye karşı; bedeli, saldırı sırasında yöneticinin de 15 dakika beklemesi.
- **Dosya izinleri:** `kup-guncelleyici/` ve `data/` 0700, durum dosyaları 0600 (paylaşımlı sunucuda diğer hesaplar okuyamasın).
- **İndirme sınırı 50 MB, açılmış toplam 200 MB, en fazla 3000 dosya;** her girdinin yazılan boyutu başlıktaki boyutla aynı olmalı.
- **Zip dosya adları** yalnızca `A–Z a–z 0–9 . _ - /` karakterlerinden oluşabilir.
- **X-Forwarded-Proto'ya güvenilir:** Sunucunun önünde vekil olabileceği için; sahte gönderen yalnızca kendi bağlantısını açığa çıkarır.
- **GitHub Actions** sabit sürüm etiketleriyle (`@v4`, `@v2`) kullanılıyor; commit SHA'sına sabitlemek bu oturumdan başka depolara erişilemediği için yapılmadı.
- **Etiket gönderimi bu ortamda kapalı:** `npm run release -- patch --etiketsiz` sürüm commit'ini gönderir; sürüm GitHub sayfasından oluşturulur, `release.yml` bunu da paketler.
