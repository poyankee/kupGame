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

Koordinatlar: **x** sağa, **y** yukarı, **z** öne (izleyiciye doğru). Yapının önü = +z.

## Yayınlama

Sunucuya kurulum ve otomatik güncelleme Faz 2'de eklenecek (bkz. plan §11).
