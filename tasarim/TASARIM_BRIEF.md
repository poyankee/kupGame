# Küp Atölyesi — Tasarım Dili Brifi

> Bu belgeyi ve ekteki ekran görüntülerini (`ekranlar/`) olduğu gibi bir tasarım yapay zekâsına verin.
> Amaç: **tek seferde, eksiksiz bir tasarım dili** almak. Bu tasarım dili sonra koda birebir aktarılacak; bu yüzden §9'daki "Teslim biçimi"ne mutlaka uyulmalı.

---

## 1. Ürün ne?

**Küp Atölyesi**, Türkiye'de 7. sınıf (13 yaş) matematik dersinin **Geometrik Cisimler** ünitesi için etkileşimli bir web uygulaması. Öğrenci renkli birim küplerle 3B yapılar kurar, onları farklı yönlerden (önden, sağdan, üstten…) görür, prizmaları açıp katlar, hacmi küpleri sayarak keşfeder.

- **Kullanıldığı yerler:** okulda **akıllı tahta** (projeksiyon / dokunmatik ekran, 1920×1080), öğrencinin **tableti** ve **telefonu**, bilgisayar. Dokunmatik kullanım birinci öncelik.
- **Dil:** yalnızca Türkçe.
- **Kişilik:** "ödev" değil "oyun". Ama ekrandaki matematik (ızgaralar, sayılar, formüller) her zaman net okunmalı.
- **Ekteki ekran görüntüleri** mevcut, çalışan sürümün tamamıdır (ana sayfa, M1 Küp Atölyesi ve tüm pencereleri). İşlevler ve yerleşim mantığı doğru; **görsel dil yeniden tasarlanacak**. Yerleşimi iyileştirmek serbest, ama bir ekrandaki işlevleri kaybetmeyin.

## 2. Hedef kitle ve ilke

**Bebeksi değil, havalı.** 13 yaşındakiler kendilerini küçük çocuk gibi hissettiren arayüzden hemen soğur. Sevdikleri mobil/konsol oyunlarındaki **cesur, tok ve anında tepki veren** hissi beklerler.

- **İstiyoruz:** oyun menüsü hissi, kalın ve tok düğmeler (basınca aşağı çöken 3B efekt), büyük net ikonlar, cesur renk blokları, kısa ve tatmin edici animasyonlar, özgün küp temalı görsel kimlik.
- **İstemiyoruz:** pastel bebek renkleri, çizgi film hayvanları, **maskot** (en fazla küçük bir küp ikonu), Comic Sans türü fontlar, her tıklamada araya giren pencereler, yavaş/uzun animasyonlar, bilinen oyunların/markaların (ör. Minecraft) karakterlerini, dokularını, logolarını andıran şeyler. **Her şey özgün olmalı.**

## 3. Değiştirilemez kısıtlar

1. **İki tema:**
   - **Gece** (kişisel cihazlarda varsayılan): koyu lacivert–mor zemin, neon vurgular (camgöbeği, pembe, limon yeşili), hafif parıltı.
   - **Gündüz** (akıllı tahtada varsayılan): açık zemin, doygun canlı renkler. Projeksiyonda koyu tema soluk görüneceği için bu tema **projeksiyonda okunaklı** olmalı (yüksek kontrast, ince çizgilere dayanmayan).
2. **Sunum modu** (akıllı tahta): aynı ekranlar, daha büyük düğmeler (en az 56–60 px), daha büyük yazı, daha sade.
3. **Dokunma hedefleri:** normalde en az 44×44 px, sunum modunda en az 56×56 px.
4. **Erişilebilirlik:** metin/zemin kontrastı en az WCAG AA. Renk tek başına bilgi taşımasın (ikon/etiket de olsun).
5. **Küp paleti sabit — 8 renk, renk körü dostu (Okabe–Ito tabanlı), her birinin Türkçe adı var.** Tonlarda küçük ayar önerebilirsiniz ama renk körü dostluğu ve birbirinden ayırt edilebilirlik korunmalı:

   | # | Ad | Şu anki değer |
   |---|---|---|
   | 0 | turuncu | `#E69F00` |
   | 1 | açık mavi | `#56B4E9` |
   | 2 | yeşil | `#009E73` |
   | 3 | sarı | `#F0E442` |
   | 4 | mavi | `#0072B2` |
   | 5 | kırmızı | `#D55E00` |
   | 6 | pembe | `#CC79A7` |
   | 7 | beyaz | `#F2F2F2` |

   Küpler her iki temada da bu renklerle görünür; küplerin üzerinde **ince koyu kenar çizgisi** olmalı (öğrenci küpleri tek tek sayabilsin).
6. **Fontlar:**
   - Ücretsiz ve gömülebilir olmalı (SIL OFL vb.), **internetten yüklenmeyecek** (okul ağları CDN'leri engelliyor), dosya olarak pakete konacak.
   - **Türkçe karakterleri eksiksiz desteklemeli: ğ Ğ ü Ü ş Ş ı İ ö Ö ç Ç.** (Not: *Lilita One* bu yüzden elendi; ğ/ş/İ yok.) Önerdiğiniz her font için bu harflerin varlığını belirtin.
   - İki font: karakterli/kalın bir **başlık fontu**, yuvarlak ve okunaklı bir **metin fontu**. Sayılar için tablo (eşit genişlikli) rakam desteği tercih edilir.
   - Şu an: başlık **Rubik ExtraBold (800)**, metin **Nunito (600/800)**.
7. **Sayı biçimi Türkçe:** ondalık virgül, binlik nokta (`1.000.000`, `2,5`). Büyük harfe çevirmede `i → İ`, `ı → I`.
8. **3B sahne** (Three.js) koddan çizilir: tasarım burada renk, ışık, zemin, ızgara, gölge ve kenar çizgisi kararlarını verir (resim değil). Mümkünse bunları da değişken olarak verin (§9).
9. **Performans:** gölge/bulanıklık/parıltı efektleri orta seviye tablette akıcı kalmalı. Ağır `backdrop-filter`, çok katmanlı büyük gölgeler ve dev arka plan görselleri yerine CSS ile yapılabilen çözümler tercih edilmeli.

## 4. Ses ve dil tonu

Samimi, kısa, "sen" diliyle; esprili ama küçümsemeyen. Örnekler: "Tam isabet!", "Keskin göz!", "Neredeyse, bir küp kaçmış.", "Bu yapı seni zorlamadı bile.", "Sağ ile solu karıştırdın, herkesin başına gelir. Bir daha bak." Kaçınılacak: "Aferin yavrum", "Bravo minik mimar", bebek dili, üst üste ünlemler. Tasarımdaki örnek metinler bu tonda olsun.

## 5. Ekran envanteri

### 5.1 Var olan ekranlar (görüntüleri ekte)

| Ekran | İçerik |
|---|---|
| **Ana sayfa** | Selamlama ("Selam, KüpCanavarı!"), oyun seviye seçim ekranı gibi **6 modül kartı** (numara, ikon, başlık, kısa açıklama, kazanım etiketi ör. `MAT.7.4.1`, 0–3 yıldız, ilerleme yüzdesi; açılmamışlar "Yakında"), **Günün Yapısı**, **Kendini Dene**, **Öğretmen** kartları. Arka planda kendiliğinden kurulup dağılan küp yapısı animasyonu. |
| **Üst çubuk** (her ekranda) | Ana sayfa · Profil hapı (avatar, rumuz, seviye rozeti, XP çubuğu, unvan) · Tema (Gece/Gündüz) · Ses aç/kapa · Tam ekran · Yardım (?) · Sunum modu. |
| **Profil penceresi** | Avatar + rumuz + seviye/XP, rumuz alanı ("Gerçek adını değil, bir takma ad yaz." uyarısı), 12 avatar seçimi, 8 rozet (kazanılmış/kazanılmamış). |
| **M1 Küp Atölyesi** | Araç çubuğu (Ekle / Sil / Boya / Döndür; Geri al / Yinele; Yapıyı sola/sağa çevir; Örnek yapılar, Kaydet, Paylaş, Fotoğraf, Temizle) · 3B sahne (küp sayacı, Yerçekimi düğmesi, kamera düğmeleri: Önden, Arkadan, Sağdan, Soldan, Üstten, Alttan, İzometrik; alt kısımda 8 renklik palet; zeminde "ÖN" oku) · **Görünüm panelleri** (Önden, Sağdan, Soldan, Üstten; isteğe bağlı Arkadan, Alttan) · Ayarlar (görünümleri gizle, renkli görünüm, sayılı üstten görünüm, arkadan/alttan, ızgara boyutu). |
| M1 durumları | Hayalet küp (yeni küpün geleceği yer), silme vurgusu, ortografik "Önden"/"Üstten" bakış, **görünümleri gizle** (kartlar ters döner, "?" ve "Tahmin et, sonra dokun", dokununca dönerek açılır), renkli görünüm, sayılı üstten görünüm (hücrede rakam). |
| Pencereler | Örnek yapılar (12 yapı küçük resimleriyle + kayıtlı yapılarım listesi), Kaydet, Paylaş (link + kopyala), Temizle onayı, Fotoğraf modu (arka plan: Tema/Gün batımı/Nane/Uzay/Şeffaf; ışık: Yumuşak/Stüdyo/Dramatik). |
| Telefon düzeni | Sahne üstte, altta sekmeler (Görünümler · Kamera · Ayarlar); görünüm panelleri yan yana küçük kartlar. |
| Geri bildirimler | İlk açılışta 3 adımlı **ipucu balonu**, alt-orta **bildirim (toast)**, sağ üstte **+XP** ve **Yeni rozet!** hapları, ekran ortasında 1 saniyelik **Seviye atladın!** kutlaması. |
| Diğer | WebGL desteklenmiyor uyarısı, sayfa bulunamadı. |

### 5.2 Henüz yapılmamış ama tasarım dilinin kapsaması gereken ekranlar

Tasarım dili şimdiden bunlara da yetmeli; her biri için en az **bir ana ekran taslağı** (tablet yatay) istiyoruz:

1. **M2 Görünüm Dedektifi (oyun):** (a) *Görünümü Çiz:* 3B yapı + boş kareli ızgara, öğrenci hücreleri boyar; "Kontrol et" → doğru hücreler yeşil, yanlışlar kırmızı. (b) *Yapıyı Kur:* üç görünüm verilir, öğrenci 3B'de kurar; uymayan panel kırmızı yanıp söner. (c) *Hangi Yapı?:* 4 aday 3B mini sahne arasından seçim. Kolay/Orta/Zor seviye seçimi, 60 sn **hız modu** sayacı.
2. **M3 Açınım Laboratuvarı:** a, b, c kaydırıcıları; prizma açılır/katlanır (%0–100 kaydırıcı + Oynat); karşılıklı yüzler aynı renkte (3 renk çifti); yüzlerde `4 × 3 = 12 br²` etiketleri; yan panelde adım adım yüzey alanı toplamı `12 + 12 + 8 + 8 + 6 + 6 = 52 br²`. Oyunlar: "Açınım mı, değil mi?" (Evet/Hayır), "Açınım Tasarla" (kareli zeminde yüzleri sürükle), "Karşı Yüz". **Yazdırılabilir açınım sayfası** (yapıştırma paylı, siyah-beyaz yazıcıda da net).
3. **M4 Doldur ve Karşılaştır:** 2–3 şeffaf kutu, dolgu nesnesi seçimi (birim küp, 1×1×2 tuğla, 2×2×2 küp), sayaçlar ve yargı cümlesi; "24 Küp Görevi" bulunanlar listesi.
4. **M5 Birim Küp ve Hacim:** sayma stratejisi düğmeleri (tek tek / sıra sıra / katman katman / tabanı değiştir), patlatılmış görünüm, **keşif tablosu** (`a | b | c | taban alanı | küp sayısı`), kural seçimi.
5. **M6 Hacim Birimleri ve Sıvılar:** yakınlaştırma merdiveni (m³ → dm³ → cm³ → mm³), **akvaryum / su laboratuvarı** (musluk, su seviyesi, cm³ ve L göstergesi, ölçü kapları), **basamak tablosu** (`m³ | dm³ | cm³ | mm³`, `L | dL | cL | mL`), "<, >, =" sürükle-bırak karşılaştırma, sayı giriş alanı ve "Türkçede ondalık sayılarda virgül kullanılır: 2,5" nazik uyarısı.
6. **M7 Kendini Dene:** test ayarları (kazanım seçimi, zorluk, soru sayısı), soru ekranı (çoktan seçmeli, ızgara boyama, sayısal giriş), ipucu düğmesi, **seri çarpanı** (x2, x3), **sonuç ekranı** (kazanım bazında başarı çubukları, "Tekrar çalış" linkleri, yıldızlar, XP).
7. **M8 Öğretmen Modu:** görev/test oluşturma, **büyük QR kod + link** ekranı (tahtaya yansıtılır), **sınıf düellosu** (iki takım adı, büyük skor tablosu, süre sayacı, akıllı tahtada uzaktan okunur), **yazdırılabilir çalışma kâğıdı** (izometrik çizimler + boş kareli ızgaralar, A4, siyah-beyaz).
8. **Günün Yapısı** kartı/ekranı (bugünün meydan okuması, seri günleri).
9. **Yönetim sayfası** (yalnızca site sahibi, sade ve işlevsel): mevcut sürüm, son sürüm, log satırları, "Şimdi kontrol et / Güncelle / Önceki sürüme dön" düğmeleri, gereksinim kontrol listesi (yeşil/kırmızı).
10. **"Yeni sürüm hazır, yenile"** küçük bildirimi.

## 6. Bileşen envanteri (her biri için tasarım ve durumlar)

Her bileşen için **durumlar**: varsayılan, üzerine gelme (fare), basılı, odak (klavye), seçili/aktif, devre dışı; gerekiyorsa hata/başarı.

- **Düğmeler:** birincil, ikincil, vurgu (pembe), başarı (limon), tehlike (kırmızı), hayalet; yalnız ikon; küçük/normal/sunum boyutu; **basınca çöken 3B efekt** (alt kenarda koyu şerit).
- **Segment kontrol** (araç seçimi: Ekle/Sil/Boya/Döndür), **sekmeler**, **anahtar (switch)**, **kaydırıcı (slider)** — kaydırıcı M3/M5/M6'da çok kullanılacak, büyük ve dokunmaya uygun olmalı.
- **Renk paleti** (8 renk; seçili renk belirgin).
- **Görünüm paneli (2B kareli ızgara)** — ürünün kalbi:
  - Gece temasında **mimari plan (blueprint) kâğıdı**, Gündüz temasında **kareli defter kâğıdı**.
  - Dolu hücre (silüet), renkli hücre, rakamlı hücre (sayılı), zemin çizgisi, başlık ("Önden") ve küçük açıklama ("önü solda").
  - Oyun durumları: boyanabilir boş hücre, doğru (yeşil), yanlış (kırmızı), eksik (kesik çizgili), vurgulanan (aktif kamera yönü).
  - **Ters dönmüş kart** ("?", "Tahmin et, sonra dokun") ve dönüş animasyonu.
- **Modül kartı** (açık / kilitli "Yakında" / tamamlanmış 3 yıldız), **yıldızlar** (0–3), **ilerleme çubuğu**, **XP/seviye çubuğu**, **kazanım etiketi** (`MAT.7.4.1`).
- **Pencere (modal)**, **yan panel**, **ipucu balonu** (3 adım, nokta göstergesi), **bildirim (toast)** (bilgi/başarı/hata), **onay penceresi**.
- **Sayaç rozeti** (ör. "30 küp"), **skor tablosu** (düello), **süre sayacı** (60 sn), **seri göstergesi** (x2, x3).
- **Sayı giriş alanı** (Türkçe virgül), **"<, >, =" sürüklenebilir kartlar**, **seçenek kartları** (çoktan seçmeli; doğru/yanlış durumları).
- **Tablo** (keşif tablosu, basamak tablosu — basamak kaydırma animasyonuna uygun).
- **QR kod çerçevesi**, **yazdırma sayfası** stili.

## 7. Görsel varlıklar (özgün, SVG)

1. **İkon seti** (~45 ikon, aynı çizgi kalınlığında, 24×24 ızgarada): ana sayfa, güneş, ay, ses açık, ses kapalı, tam ekran, tam ekrandan çık, yardım, sunum, artı (ekle), eksi (sil), fırça (boya), döndür (kamera), geri al, yinele, çöp kutusu, yapıyı sola çevir, yapıyı sağa çevir, kaydet, paylaş, kamera (fotoğraf), ayarlar, göz, göz kapalı, kapat, onay, kilit, klasör, küp, yıldız (dolu/boş), hedef, katmanlar, damla, kutu, açınım (artı şekli), büyüteç, şimşek, öğretmen (kep), takvim, yerçekimi (aşağı ok), oynat, duraklat, ipucu (ampul), QR, yazıcı, kupa, saat/süre, musluk.
2. **12 avatar:** küp temalı, özgün, **maskot/yüz değil** (izometrik küp + sembol tarzı da olur; şu anki taslaklar ekranlarda). Hepsi aynı ailede ama ayırt edilebilir.
3. **8 rozet:** Mimar (ilk yapı), Keskin Göz (10 doğru görünüm), Ayna Avcısı (sağ–sol tuzağına düşmeden 5 görünüm), Katlama Ustası (5 açınım tasarımı), Kural Kâşifi (hacim kuralı), Litre Ustası (birim görevleri), Şimşek (hız modu rekoru), Kararlı (5 gün üst üste Günün Yapısı). Kazanılmış ve kilitli hâlleri.
4. **6 unvan rozeti / seviye çerçevesi:** Çırak → Kalfa → Usta → Mimar → Baş Mimar → Efsane (giderek gösterişli).
5. **Modül ikonları (6) ve kart görselleri:** M1 Küp Atölyesi, M2 Görünüm Dedektifi, M3 Açınım Laboratuvarı, M4 Doldur ve Karşılaştır, M5 Birim Küp ve Hacim, M6 Hacim Birimleri ve Sıvılar; ayrıca Günün Yapısı, Kendini Dene, Öğretmen.
6. **Uygulama logosu / favicon** ("Küp Atölyesi").
7. **Küp kaplamaları (8, kozmetik, açılabilir):** Klasik, Neon, Ahşap, Şeker, Galaksi, Lav, Buz, Altın. Her biri için: kısa tarif + kodda yapılabilecek malzeme önerisi (renk çarpanı, parlaklık, kenar çizgisi rengi/parıltısı, basit desen). Ağır doku görseli istemiyoruz; kaplama yine de palet rengini belli etmeli.
8. **Sahne arka planları** (kozmetik, 4–6 adet): renk/geçiş tanımı.

## 8. Hareket (animasyon) kuralları

- Küp konunca hafif zıplayarak oturur (~240 ms), silinince küçülerek kaybolur (~160 ms), yerçekimiyle düşer (~220 ms).
- Kamera geçişleri yumuşak (ease-in-out, ~600 ms).
- Kart dönmesi ~450 ms. Düğmelerde yaylanma.
- **Kutlama animasyonları 1 saniyeyi geçmez ve işi hiçbir zaman bölmez.** Konfeti, titreşim, seviye atlama.
- "Animasyonları azalt" ayarı ve `prefers-reduced-motion` için sade alternatif.
- İstenen: her animasyon için süre + yumuşatma eğrisi (ör. `cubic-bezier(...)`).

## 9. Teslim biçimi (ÇOK ÖNEMLİ)

Lütfen şunları **tek seferde** teslim edin:

### 9.1 Tasarım değişkenleri (tokens)
Aşağıdaki **değişken adlarını aynen kullanarak**, her tema için değer verin (CSS formatında ya da JSON). Yeni değişken eklemek serbest; eklediklerinizi ayrı bir listede açıklayın.

```css
/* Ortak */
--font-display; --font-body;
--radius-s; --radius-m; --radius-l; --radius-pill;
--space-1 … --space-7;
--btn-h; --btn-depth; --icon-btn;
--text-s; --text-m; --text-l; --text-xl; --text-xxl;   /* + satır yüksekliği ve harf aralığı önerisi */
--topbar-h;
--ease-spring; --ease-out; --dur-fast; --dur-m;

/* Her tema için (Gece ve Gündüz) */
--bg; --bg-grad-1; --bg-grad-2;
--surface; --surface-2; --surface-3; --border;
--text; --text-dim; --text-strong;
--accent; --accent-dark; --accent-ink;        /* birincil */
--accent-2; --accent-2-dark;                  /* pembe vurgu */
--accent-3; --accent-3-dark;                  /* limon / başarı vurgusu */
--warn; --danger; --danger-dark; --success;
--btn-bg; --btn-bg-dark; --btn-text;
--glow; --glow-2; --shadow-card; --shadow-pop;

/* Görünüm panelleri */
--panel-paper; --panel-line; --panel-line-strong;
--panel-fill; --panel-fill-stroke; --panel-text; --panel-back;
/* + oyun durumları için öneri: doğru, yanlış, eksik, boyanabilir hücre */

/* 3B sahne */
--scene-bg; --scene-ground; --scene-grid; --scene-grid-strong;
--scene-front;              /* zemindeki "ÖN" okunun rengi */
--scene-edge-glow; --scene-edge-glow-strength;   /* küp kenarı parıltısı (0 = yok) */
--scene-ambient; --scene-sun;                    /* ışık şiddetleri (sayı) */
/* + küp kenar çizgisi rengi ve kalınlığı önerisi */

/* Sunum modu: yalnızca değişen boyut değişkenleri */
```

### 9.2 Tipografi
Font adları (+ Türkçe glif teyidi ve lisansı), ağırlıklar, ölçek tablosu (her `--text-*` için boyut / satır yüksekliği / kullanım yeri), sayı stili.

### 9.3 Bileşen şartnamesi
§6'daki her bileşen için: ölçüler, iç boşluk, köşe, renk değişkenleri, tüm durumlar. Kısa ve tablo hâlinde.

### 9.4 Ekran taslakları
- §5.1'deki ana ekranlar: **Ana sayfa** ve **M1 Küp Atölyesi**, her biri **Gece ve Gündüz**, **tablet yatay (1180×820)** ve **telefon (390×844)**; M1 ayrıca **akıllı tahta sunum modu (1920×1080)**.
- §5.2'deki her modül için en az bir ana ekran (tablet yatay, tek tema yeterli).
- Tüm metinler Türkçe ve §4'teki tonda.

### 9.5 Varlıklar
§7'deki ikon, avatar, rozet, unvan, modül ikonu ve logo **SVG** olarak (metin değil yol olarak; tek renkli ikonlar `currentColor` kullansın). Dosya adları İngilizce ve küçük harf (ör. `icon-undo.svg`, `badge-sharp-eye.svg`, `avatar-01.svg`).

### 9.6 Hareket tablosu
§8'deki her animasyon için süre, eğri, kısa tarif.

---

## 10. Kontrol listesi (teslimden önce)

- [ ] İki tema da var, Gündüz projeksiyonda okunaklı.
- [ ] Fontlar gömülebilir lisanslı ve ğ Ğ ş Ş ı İ ö Ö ü Ü ç Ç tam.
- [ ] Küp paleti 8 renk, renk körü dostu, adlarıyla.
- [ ] Görünüm paneli: blueprint (Gece) ve kareli defter (Gündüz), tüm durumlarıyla.
- [ ] Dokunma hedefleri ≥ 44 px (sunumda ≥ 56 px), kontrast ≥ AA.
- [ ] Maskot, çizgi film hayvanı, marka/oyun kopyası yok; her şey özgün.
- [ ] Değişken adları §9.1 ile aynı.
- [ ] Tüm varlıklar SVG.
