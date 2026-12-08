# Küp Atölyesi

7. sınıf matematik — **Geometrik Cisimler** ünitesi (MAT.7.4.1 – MAT.7.4.5) için etkileşimli web uygulaması.
Öğrenci yapıları ve açınımları zihninde canlandırmak yerine elle deneyerek keşfeder.

Planın tamamı: [`PROJE_PLANI.md`](PROJE_PLANI.md) · Plandan sapan kararlar: [`KARARLAR.md`](KARARLAR.md)

## Geliştirme

```bash
npm ci
npm run dev        # http://localhost:5173
npm test           # birim testleri (Vitest)
npm run build      # tip kontrolü + üretim derlemesi → dist/
npm run e2e        # duman testi (derlemeden sonra; kurulu Playwright gerekir)
npm run screenshots -- ekran-goruntuleri   # iki tema × telefon/akıllı tahta
```

## Yapı

- `src/core/` — saf TypeScript, React'ten bağımsız ve testli: yapı modeli (`voxel.ts`), 6 görünüm (`views.ts`), kamera yönleri (`camera.ts`), paylaşım (`share.ts`), seed'li rastgele (`rng.ts`), Türkçe sayı biçimleme (`units.ts`).
- `src/theme/` — tasarım değişkenleri (`tokens.css`, tek dosya), fontlar, renk paleti.
- `src/data/tr.ts` — **tüm Türkçe arayüz metinleri**.
- `src/data/sample-structures.ts` — örnek yapılar.
- `src/modules/m1-workshop/` — M1 Küp Atölyesi.
- `src/admin/` — `#/yonetim` sayfası. `server/` — PHP güncelleyici, `.htaccess`, testler.

Koordinatlar: **x** sağa, **y** yukarı, **z** öne (izleyiciye doğru). Yapının önü = +z.

## Yayınlama ve otomatik güncelleme

Canlıya yalnızca **etiketli sürümler** gider; dala push etmek siteyi değiştirmez.

```bash
npm run release -- patch     # ya da minor | major | 0.2.0
```

Bu komut `CHANGELOG.md`'deki `[Yayınlanmadı]` bölümünü sürüme çevirir, `package.json` sürümünü artırır,
commit + `vX.Y.Z` etiketi oluşturup gönderir. GitHub Actions (`release.yml`) test eder, derler ve Release'e şunları ekler:

- `kup-atolyesi-vX.Y.Z.zip` + `.sha256` — sunucudaki güncelleyicinin indirdiği uygulama
- `sunucu-dosyalari-vX.Y.Z.zip` — elle kurulum için `public/` (web kökü) ve `private/` (`~/kup-guncelleyici/`)

Sunucudaki güncelleyici (`server/private/lib.php`) en fazla 15 dakikada bir GitHub'a bakar, yeni sürümü doğrulayıp kurar.
Yönetim sayfası: `#/yonetim`. **İlk kurulum rehberi: [`server/KURULUM.md`](server/KURULUM.md).**

```bash
npm run test:php    # güncelleyici testleri (PHP 8, zip uzantısı)
```
