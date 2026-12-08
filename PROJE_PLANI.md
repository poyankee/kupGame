# Geometrik Cisimler Atölyesi — 7. Sınıf Etkileşimli Matematik Uygulaması

> Çalışma adı: **Küp Atölyesi**. Kapsam: MEB 7. sınıf matematik, MAT.7.4.1 – MAT.7.4.5.

---

## 0. Claude Code için çalışma talimatı

- Bu dosya projenin **tek kaynak planıdır**. Önce tamamını oku, sonra **Faz 1**'den başla (bkz. §12).
- Her fazın sonunda:
  1. Tüm testleri çalıştır, `npm run build` hatasız bitsin.
  2. Kısa bir özet yaz: ne yapıldı, ne eksik kaldı.
  3. Tarayıcıda benim denemem gereken 3–6 maddelik bir kontrol listesi ver.
  4. Onayım gelmeden sonraki faza geçme.
- Belirsiz bir noktada §14 "Varsayımlar"ı uygula. Bu dosyada olmayan bir karar verirsen `KARARLAR.md` dosyasına bir satır ekle.
- **Arayüz metinlerinin tamamı Türkçe**; kod, değişken ve dosya adları İngilizce.
- Kod GitHub'da tutulur (§11). Her anlamlı adımda kısa, Türkçe bir commit mesajı yaz; faz sonunda push et. GitHub deposunu `gh` ile oluştur; `gh` yoksa bana adım adım nasıl oluşturacağımı anlat. Yönetici anahtarı, token, FTP bilgisi gibi sırları **asla** commit'leme (`.gitignore`).
- Bu projede tasarım, matematik kadar önemli (§8). Arayüz değiştiren her fazın sonunda iki temada, telefon ve akıllı tahta boyutunda ekran görüntüsü al (Playwright) ve bana göster.
- **Matematiksel doğruluk her şeyden önce gelir.** Görünüm hesaplama, açınım katlama, hacim ve birim dönüşümleri için birim testleri zorunludur (§10).
- Türkçe karakter tuzakları: büyük harfe çevirirken `toLocaleUpperCase('tr-TR')` kullan (i → İ, ı → I). Sayıları `Intl.NumberFormat('tr-TR')` ile göster (1.000.000 ve 2,5).

---

## 1. Amaç ve pedagojik ilke

Öğrencinin bir yapıyı ya da açınımı **zihninde canlandırmasını beklemek yerine**, elle deneyerek keşfetmesini sağlayan bir web uygulaması. Uygulama kendi hostingimde bir **alt alan adında** yayınlanacak. Kod GitHub'da duracak; site yeni sürümleri GitHub'dan **kendisi kontrol edip çekecek** (§11).

Hedef cihazlar: okul **akıllı tahtası**, tablet, telefon, bilgisayar. Dokunmatik kullanım birinci sınıf vatandaş.

Hedef kitle **13 yaş**. Uygulama bir ders aracı gibi değil, sevdikleri bir oyun gibi hissettirmeli (§7, §8). Yalnızca bu ünite için yapılıyor; başka ünite eklenmeyecek.

Her etkinlik şu döngüyü izler:

**Dene → Tahmin et → Kontrol et → Genelle**

Uygulama önce öğrenciye tahmin ettirir, sonra doğruyu animasyonla gösterir. Cevabı hemen vermez.

---

## 2. Kazanım → Modül eşlemesi

| Kazanım | Modül | Öğrencinin yaptığı |
|---|---|---|
| MAT.7.4.1 a | M1 Küp Atölyesi | Renkli küplerle yapı kurar, döndürür, 6 yönden görünümleri canlı görür |
| MAT.7.4.1 a, b | M2 Görünüm Dedektifi | Görünüm çizer, görünümlerden yapı kurar, yapı–görünüm ilişkisini keşfeder |
| MAT.7.4.2 a, b, c | M3 Açınım Laboratuvarı | Prizmayı animasyonla açar/katlar, kendi açınımını tasarlar, yüzey alanını bulur |
| MAT.7.4.3 a, b, c | M4 Doldur ve Karşılaştır | Kutuları eş nesnelerle doldurur, hacimleri karşılaştırır |
| MAT.7.4.4 a, b, c, ç | M5 Birim Küp ve Hacim Bağıntısı | Birim küpleri farklı stratejilerle sayar, V = taban alanı × yükseklik kuralını keşfeder |
| MAT.7.4.5 a, b, c, ç | M6 Hacim Birimleri ve Sıvılar | m³–dm³–cm³–mm³ ve L–dL–cL–mL ilişkilerini görür, karşılaştırır |
| Hepsi | M7 Kendini Dene | Parametrik sorularla kendini test eder |
| Hepsi | M8 Öğretmen Modu | Görev/test linki, QR kod, sunum modu, sınıf düellosu, çalışma kâğıdı |
| — | Yönetim | Sürüm kontrolü ve güncelleme (yalnızca site sahibi, §11) |

---

## 3. Teknik yığın

- **Vite + React + TypeScript**
- **Three.js**, `@react-three/fiber` + `@react-three/drei` ile
- Durum yönetimi: **Zustand**
- Testler: **Vitest** (birim), **Playwright** (birkaç duman testi, opsiyonel)
- Yönlendirme: **HashRouter** (sunucuda ayar gerektirmesin)
- `vite.config.ts` içinde `base: './'` → alt klasörde ve iframe içinde sorunsuz çalışsın
- **Uygulamanın backend'i yok.** Kalıcılık: `localStorage`. Paylaşım: URL hash içinde sıkıştırılmış JSON (`lz-string`). Sunucudaki tek kod, §11'deki küçük PHP güncelleyicidir; öğrenci verisiyle hiç ilgilenmez.
- **Harici CDN yok.** Fontlar dahil her şey pakete gömülü (okul ağları dış kaynakları engelleyebiliyor). Font için `@fontsource/*` kullan, Türkçe karakter desteği olsun.
- Küpler **InstancedMesh** ile çizilsin. Hedef: akıllı tahtada ve orta seviye tablette en az 30 fps. `dpr` en fazla 2.
- Ses efektleri Web Audio ile, kısa ve kapatılabilir.
- QR kod: `qrcode` paketi (yerel, CDN'siz). Konfeti: `canvas-confetti`.
- WebGL desteklenmiyorsa anlaşılır bir Türkçe uyarı ekranı.

---

## 4. Genel arayüz

- **Ana sayfa:** oyun seviye seçim ekranı gibi modül kartları (ikon, kısa açıklama, yıldızlar, ilerleme yüzdesi, küçük kazanım etiketi), "Günün Yapısı" kartı, ayrıca "Kendini Dene" ve "Öğretmen" kartları.
- **Üst çubuk:** Ana sayfa · Profil (avatar, rumuz, seviye çubuğu) · Tema (Gece/Gündüz) · Ses · Tam ekran · Yardım (?) · Sunum modu.
- **Sunum modu (akıllı tahta):** büyük düğmeler (min. 56 px), büyük yazı, sade düzen.
- **Dokunma:** tek parmak döndür, iki parmak yakınlaştır/kaydır. **Fare:** sol tık döndür, tekerlek yakınlaştır. Küp ekleme ile kamera döndürmeyi karıştırmamak için kısa dokunuş = ekle, sürükleme = döndür.
- **Klavye:** ok tuşları ile imleç, Boşluk ile ekle, Delete ile sil, Ctrl+Z / Ctrl+Y.
- Her modülün ilk açılışında 3 adımlık kısa "Nasıl kullanılır?" ipucu balonu.
- **Düzen:** yatay ekranda 3B sahne solda, görünüm panelleri sağda; dikey ekranda (telefon) sahne üstte, paneller altta sekmeli.
- Renk paleti: 8 renk, renk körü dostu (Okabe–Ito tabanlı) ve her rengin Türkçe adı olsun (kırmızı, mavi, sarı…).

---

## 5. Ortak kavramlar ve koordinat sistemi (KRİTİK)

### 5.1 Veri modeli
- Birim küp: 1 × 1 × 1.
- Eksenler: **x** sağa, **y** yukarı, **z** öne (izleyiciye doğru). Sağ el kuralı.
- Yapı: `Voxel = { x, y, z, color }` kümesi. Izgara varsayılan 6×6, ayarlanabilir 4–10; yükseklik en fazla 8.
- Yapının **önü = +z tarafı.** Zeminde her zaman görünen bir **"ÖN" oku/etiketi** olsun; öğrenci önün neresi olduğunu karıştırmasın.

### 5.2 Yerçekimi kuralı
- Varsayılan **AÇIK**: küp yalnızca zemine ya da başka bir küpün **üstüne** konabilir. Bu durumda yapı bir **yükseklik haritasıdır**: `h(x, z)`.
- Ortadan bir küp silinirse üstündekiler animasyonla bir kat aşağı düşer.
- Kapatılabilir (serbest mod: küp herhangi bir yüze yapıştırılabilir, havada durabilir).

### 5.3 Görünüm tanımları (ortografik, silüet)
Her görünüm kareli bir 2B ızgaradır. Bir hücre, o bakış doğrultusunda **en az bir küp varsa** doludur. Satırlar her zaman aşağıdan yukarı y'dir (üstten/alttan hariç).

| Görünüm | Kamera | Izgara sütunu (soldan sağa) | Not |
|---|---|---|---|
| Önden | +z'den −z'ye bakar | x artar | |
| Arkadan | −z'den +z'ye | x azalır | Önden görünümün ayna görüntüsü |
| Sağdan | +x'ten −x'e | z azalır | Yapının önü çizimin **solunda** |
| Soldan | −x'ten +x'e | z artar | Yapının önü çizimin **sağında**; sağdan görünümün aynası |
| Üstten | +y'den aşağı | x artar | Satır: yapının önü çizimin **altında** |
| Alttan | −y'den yukarı | x azalır | Yapının önü yine altta; üstten görünümün sağ–sol aynası |

- **Renkli görünüm** seçeneği: hücre rengi, o doğrultuda bakana **en yakın** küpün rengi (gerçekte gördüğü şey). Varsayılan **silüet** (tek renk, müfredattaki çizimlere uygun); bir anahtarla renkliye geçilir.
- **Sayılı üstten görünüm** (kat planı) seçeneği: üstten görünümdeki her hücreye o sütundaki küp sayısı yazılır.
- 3B sahnede "Önden / Sağdan / …" düğmesine basınca kamera 600 ms'lik animasyonla **ortografik** kameraya geçer ve ekrandaki görüntü 2B panelle **birebir** aynı olur. Bu eşleşme testle doğrulanmalı.

### 5.4 Görünümlerden en az / en çok küp (M2 ve testler için)
Yerçekimi açıkken: önden görünüm `F(x) = max_z h(x,z)`, sağdan görünüm `R(z) = max_x h(x,z)`, üstten görünüm `T = {(x,z) : h > 0}`.

- **En çok küp:** `h_max(x,z) = min(F(x), R(z))`, `(x,z) ∈ T` için. Toplam = Σ h_max.
- **Tutarlılık:** `h_max` yapısının görünümleri verilen görünümlerle aynı değilse, verilen görünümleri sağlayan hiçbir yapı yoktur.
- **En az küp:** `|T| + Σ_v (v − 1) · (|X_v| + |Z_v| − M_v)`. Burada `X_v = {x : F(x) = v}`, `Z_v = {z : R(z) = v}`, `M_v` ise `X_v` ile `Z_v` arasında, `(x,z) ∈ T` kenarlarıyla kurulan iki parçalı grafikteki **en büyük eşleşme**.
- Bu iki fonksiyonu küçük ızgaralarda (≤ 3×3, h ≤ 3) **kaba kuvvet aramasıyla karşılaştıran test zorunludur.**

---

## 6. Modüller

### M1 — Küp Atölyesi (serbest yapım) · MAT.7.4.1.a

**Özellikler**
- Araçlar: **Ekle · Sil · Boya · Döndür (kamera)**; Geri al / Yinele; Temizle (onaylı).
- İmlecin gösterdiği yerde yarı saydam **hayalet küp** önizlemesi.
- Yeni küp, tıklanan yüzün komşusuna eklenir (yerçekimi açıksa yalnızca üst yüze veya zemine).
- Küplerde ince koyu **kenar çizgileri** olsun; böylece küpler tek tek ayırt edilip sayılabilsin.
- Kamera: serbest döndürme + 6 hazır görünüm düğmesi + "İzometrik" düğmesi.
- **Yapıyı döndür** düğmeleri (y ekseni etrafında ±90°): kamera yerine yapının kendisi döner. Öğrenci "yapıyı çevirince sağdan görünüm önden görünüm oluyor" ilişkisini keşfeder.
- **Canlı görünüm panelleri:** Önden, Sağdan, Soldan, Üstten (Arkadan ve Alttan açılır). Yapı değiştikçe anında güncellenir.
- **"Görünümleri gizle"** anahtarı: paneller ters çevrilmiş kart olur; öğrenci önce kâğıda/zihnine tahmin eder, karta dokununca kart dönerek açılır.
- Toplam küp sayacı.
- Hazır örnek yapılar (en az 10): L, T, merdiven, köprü, kale, harf şekilleri…
- **Kaydet** (localStorage, isim vererek) · **Paylaş** (link kopyala) · **Fotoğraf modu** (arka plan ve ışık seç, PNG kaydet).

**Kabul kriterleri**
- 6×6 ızgarada 100 küple akıcı çalışır.
- Görünüm panelleri, kamera aynı yöne getirildiğinde gördüğüyle birebir aynıdır.
- Paylaşılan link açıldığında aynı yapı aynı renklerle yüklenir.
- Telefonda dokunarak küp eklemek ve döndürmek birbirine karışmaz.

### M2 — Görünüm Dedektifi (oyun) · MAT.7.4.1.a, b

Üç oyun türü, her birinde Kolay / Orta / Zor seviye (küp sayısı ve ızgara boyutu artar):

1. **Görünümü Çiz:** 3B yapı verilir (döndürülebilir ya da Zor seviyede sabit). İstenen yön için öğrenci kareli ızgarada hücreleri boyar. "Kontrol et" → doğru hücreler yeşil, yanlışlar kırmızı. Yanlışsa kamera o yöne animasyonla döner: "Bak, buradan böyle görünüyor."
2. **Yapıyı Kur:** Önden, sağdan ve üstten görünümler verilir; öğrenci 3B'de yapıyı kurar. **Görünümleri sağlayan her yapı doğrudur** (tek cevap aranmaz). Eşleşmeyen panel kırmızı yanıp söner.
   - Bonus görevler: "Bu görünümleri **en az** kaç küple yapabilirsin?" / "**En çok** kaç küple?" (§5.4).
3. **Hangi Yapı?:** Görünümler verilir, 4 aday 3B yapı (her biri döndürülebilir mini sahne) arasından doğru olan seçilir. Çeldiriciler: ayna görüntüsü, bir küpü yer değiştirmiş yapı, başka bir yönün görünümüne uyan yapı.

- "Ayna tuzağı" ipucu: sağdan ve soldan görünümler karıştırıldığında kısa bir açıklama ve animasyon gösterilir.

### M3 — Açınım Laboratuvarı · MAT.7.4.2.a, b, c

**Gösterim**
- Kaydırıcılar: uzunluk **a**, genişlik **b**, yükseklik **c** (1–8 tam sayı birim). "Küp" ön ayarı.
- **Karşılıklı eş yüzler aynı renkte** (3 renk çifti) → 2(ab + bc + ac) ilişkisi görsel olarak ortaya çıksın.
- Yüzlerde birim kare çizgileri (aç/kapa) → alanı sayarak bulma.
- **Aç / Katla kaydırıcısı (%0–100) + Oynat düğmesi:** yüzler menteşe kenarları etrafında dönerek açılır. "Sırayla aç" seçeneği (önce yanlar, sonra kapak).
- Açınım tipi seçici: **küp için 11 açınımın tamamı**, dikdörtgenler prizması için en az 6 farklı açınım. (İsteğe bağlı: tüm açınımları yüz komşuluk grafiğinin yayılan ağaçlarından sistematik olarak üreten algoritma; eş şekiller ayıklanır.)
- Açınım açıkken her yüzde boyut ve alan etiketi (ör. `4 × 3 = 12 br²`). Yan panelde yüzey alanı adım adım toplanır: `12 + 12 + 8 + 8 + 6 + 6 = 52 br²` ve gruplanmış hâli `2 · (12 + 8 + 6) = 52 br²`.
- Tamamen açıldığında kamera otomatik olarak üstten bakar.
- **Yazdır, kes, katla:** seçili açınımı gerçek ölçekte (1 birim = 2 cm, ayarlanabilir) **yapıştırma paylarıyla** yazdırılabilir sayfa olarak üret (print CSS). Öğrenci kâğıttan gerçek prizmayı yapabilsin.

**Oyunlar**
1. **Açınım mı, değil mi?** 6 dikdörtgenden oluşan bir şekil gösterilir; öğrenci Evet/Hayır der. Sonra uygulama katlar: geçerliyse kutu kapanır, değilse çakışan yüzler kırmızı yanar ya da açık kalan yer gösterilir.
2. **Açınım Tasarla:** Kareli zeminde öğrenci 6 yüzü sürükleyip yerleştirir (yüz kütüphanesi: a×b, b×c, a×c'den ikişer tane, 90° döndürülebilir). "Katla" → animasyonla katlanır. Doğruysa kutlama; ölçüleri uymayan kenarlar kırmızı vurgulanır.
3. **Karşı Yüz:** Açınımda bir yüz yıldızla işaretli. "Katlanınca hangi yüz bunun karşısına gelir?" Öğrenci seçer, sonra katlanıp görülür.
4. **Gerçek Hayat:** hediye paketi (ne kadar ambalaj kâğıdı?), oda boyama (taban hariç 5 yüz), kapaksız kutu (5 yüz). Yüzey alanını yorumlama.

**Teknik not**
- Açınım = **yüz ağacı**. Her yüz: boyut (w, h), ebeveyn yüz, bağlandığı kenar (K/D/G/B).
- Katlama: her çocuk yüz grubu, ebeveyniyle ortak kenar etrafında `θ · 90°` döner (Three.js iç içe `Group`, pivot kenarda).
- Geçerlilik kontrolü: **"zar yuvarlama" simülasyonu.** Kökten başla; her kenar geçişinde kutuyu o yöne yuvarla, zemine gelen kutu yüzünü ve o yüzün boyutlarının dikdörtgenle uyuştuğunu kontrol et. 6 kutu yüzünün her biri tam bir kez kullanılmalı. Ayrıca açınım düzlemde kendi üstüne binmemeli; komşu yüzler tam bir kenarı paylaşmalı.

### M4 — Doldur ve Karşılaştır (eş nesneler) · MAT.7.4.3.a, b, c

- Yan yana 2–3 şeffaf kutu. Öğrenci dolgu nesnesi seçer: **birim küp**, **1×1×2 tuğla**, **2×2×2 büyük küp** (şeker küpü / kibrit kutusu görünümlü kaplama seçeneği).
- Doldurma yolları: tek tek tıkla · bir sıra doldur · bir kat doldur · hepsini doldur (animasyonlu).
- Sayaç ve yargı: "Kutu A: 24 nesne, Kutu B: 30 nesne → B'nin hacmi daha büyük."
- **Keşif:** aynı kutuyu önce büyük, sonra küçük küplerle doldur → sayı değişir, hacim değişmez → **ortak ölçü birimi ihtiyacı** (M5'e köprü).
- Tam sığmayan nesne durumu (ör. 3×3×3 kutuya 2×2×2 küp): "Tam doldurulamadı, neden?" sorusu.
- **24 Küp Görevi:** "24 birim küpün hepsini kullanarak kaç farklı dikdörtgenler prizması yapabilirsin?" Öğrenci kurdukça bulunanlar listesi dolar (döndürülmüş aynı prizma tekrar sayılmaz). Cevap 6: 1×1×24, 1×2×12, 1×3×8, 1×4×6, 2×2×6, 2×3×4. Sayı ayarlanabilir (12, 24, 36…).

### M5 — Birim Küp ve Hacim Bağıntısı · MAT.7.4.4.a, b, c, ç

- Ayarlanabilir prizma (a, b, c ≤ 10).
- **Sayma stratejisi düğmeleri** (aynı prizma, farklı animasyon):
  1. **Tek tek say:** küpler sırayla yanar, sayaç artar.
  2. **Sıra sıra:** bir sıra = a küp.
  3. **Katman katman:** taban katmanı = a·b küp, c kat üst üste.
  4. **Tabanı değiştir:** prizma yatırılır, başka bir yüz taban olur → sonuç aynı.
- **Gizli küpler:** dolu prizmada yalnızca dış küpler görünür → "Kat kat ayır" (patlatılmış görünüm) düğmesiyle iç küpler ortaya çıkar.
- **Keşif tablosu:** her denemede otomatik satır eklenir: `a | b | c | taban alanı | küp sayısı`. Öğrenci örüntüyü bulup kuralı seçenekler arasından seçer (ör. `a + b + c`, `a × b × c`, `2(ab+bc+ac)`, `taban alanı × yükseklik`). Doğru kurala "Kural Kâşifi" rozeti.
- **Eksik küp bulmacası:** kısmen dolu kutu — "Tam doldurmak için kaç küp daha gerekir?"
- **Ters soru:** "Hacim 36 br³, taban alanı 12 br² → yükseklik kaç?" (3B kutu ile doğrulama).

### M6 — Hacim Birimleri ve Sıvılar · MAT.7.4.5.a, b, c, ç

- **Yakınlaştırma merdiveni:** 1 m³ küp → içinde 10×10×10 = 1000 dm³ (katman katman dolar, sayaç) → bir dm³'e yakınlaş → 1000 cm³ → bir cm³'e yakınlaş → 1000 mm³. Her basamak ×1000, animasyonlu. Soru: "1 m³'e kaç tane 1 cm³ sığar?" → 1.000.000.
- **Litre bağlantısı:** 1 dm³'lük küp kaba su dökülür → "1 L". 1 cm³ = 1 mL. 1 dL = 100 mL, 1 cL = 10 mL. 1 m³ = 1000 L.
- **Su Laboratuvarı:** dikdörtgenler prizması akvaryum (boyutlar cm veya dm ile ayarlanır). Musluk açılır, su seviyesi yükselir; dolan hacim anlık olarak hem cm³ hem L cinsinden gösterilir. Ölçü kaplarıyla (1 L sürahi, 1 dL bardak, 1 cL ölçek, 1 mL damlalık) doldurma görevi: "Akvaryuma tam 12 L su koy."
- **Basamak tablosu dönüştürücüsü:** `m³ | dm³ | cm³ | mm³` sütunları, her biri 3 basamak. Birim değiştirince virgülün 3 basamak kaydığı animasyonla gösterilir. Litre tarafı için ayrı tablo: `L | dL | cL | mL`.
- **Karşılaştır (yargıda bulunma):** "2,5 L ☐ 2400 cm³" → öğrenci <, >, = sürükler; ardından açıklama gösterilir.
- **Hangi birimle ölçülür?** Gerçek nesneler (çay bardağı, su şişesi, süt kutusu, küvet, sınıf, yüzme havuzu) için uygun birimi ve yaklaşık değeri seçme. Değerler `src/data/real-objects.ts` dosyasında "yaklaşık" etiketiyle tutulsun ki ben kontrol edebileyim.
- **Sayı girişi:** ondalık ayıracı **virgül**, binlik ayıracı **nokta**. Öğrenci `2.5` yazarsa nazik bir uyarı: "Türkçede ondalık sayılarda virgül kullanılır: 2,5".

### M7 — Kendini Dene (test)

- Seçimler: kazanım(lar) (çoklu), zorluk (Kolay / Orta / Zor), soru sayısı (5 / 10 / 20).
- Sorular **parametrik üretilir** ve **seed'li rastgele sayı üreteci** kullanılır: aynı seed = aynı test. Böylece öğretmen tüm sınıfa aynı testi verebilir.
- **Soru tipleri:**
  - T1 Görünüm seç (döndürülebilir 3B yapı + 4 görünüm seçeneği; çeldiriciler: ayna görüntüsü, başka yönün görünümü, bir hücresi eksik/fazla)
  - T2 Görünüm çiz (kareli ızgarada boyama)
  - T3 Görünümlerden yapı kur
  - T4 Küp say (gizli küpler dahil, yerçekimi varsayımıyla)
  - T5 Açınım mı? / Bu prizmaya ait açınım hangisi?
  - T6 Yüzey alanı hesapla (açınımdan ya da 3B prizmadan, sayısal giriş)
  - T7 Hacim: birim küp say / bağıntıyla hesapla / eksik boyutu bul
  - T8 Birim dönüştür (sayısal giriş)
  - T9 Karşılaştır (<, >, =)
  - T10 Gerçek hayat problemi (akvaryum, koli, havuz, süt kutusu)
- **Geri bildirim:** yanlış cevapta "Göster" düğmesi ilgili modülün küçük bir sürümünü açar (kamera o yöne döner, açınım katlanır, küpler katman katman dolar). Cevap ezberletilmez, gösterilir.
- İpucu düğmesi (kullanılırsa o sorunun puanı yarıya düşer).
- **Sonuç ekranı:** kazanım bazında başarı çubuğu; zayıf kazanımlar için "Tekrar çalış" linki ilgili modüle götürür.
- Sonuçlar yalnızca öğrencinin kendi cihazında tutulur (geçmiş, kişisel rekor, XP). Sonuçları öğretmene iletme özelliği **bilinçli olarak yok**.

### M8 — Öğretmen Modu

- **Görev oluştur:** öğretmen M1'de yapı tasarlar, görev tipini seçer (görünüm çiz / yapı kur / küp say / en az–en çok küp) → **görev linki + QR kod**. QR kod tahtaya yansıtılır, öğrenciler telefon/tabletle okutur.
- **Test oluştur:** soru tipleri, zorluk, soru sayısı, seed → test linki + QR kod.
- **Sunum modu:** öğretmen yapıyı tahtada döndürür, "Sağdan nasıl görünür?" diye sorar, tek dokunuşla görünüm kartını açar.
- **Sınıf düellosu:** sunum modunda iki takım (adları düzenlenebilir), sırayla soru, büyük skor tablosu, süre sayacı. Sorular M7 üreteçlerinden gelir.
- **Yazdırılabilir çalışma kâğıdı:** seçilen yapıların izometrik görüntüsü + boş kareli ızgaralar; seçilen açınımlar. Tarayıcıdan yazdır / PDF olarak kaydet (print CSS).

---

## 7. Oyunlaştırma

Amaç: öğrencinin "bir tur daha" demesi. Her şey cihazda (localStorage) tutulur; sunucu yok, kişisel veri yok.

- **Profil:** yalnızca rumuz + avatar. Rumuz ekranında uyarı: "Gerçek adını değil, bir takma ad yaz." Avatarlar özgün, küp temalı 12 karakter/ikon.
- **XP ve seviye:** her görev XP kazandırır; üst çubukta seviye çubuğu. Unvanlar: Çırak → Kalfa → Usta → Mimar → Baş Mimar → Efsane. Seviye atlayınca kısa, gösterişli bir animasyon.
- **Yıldızlar:** görev başına 1–3 (doğruluk, ipucusuz çözme, süre).
- **Seri:** üst üste doğrular puan çarpanı verir (x2, x3…); "tık" sesinin perdesi her doğruda biraz yükselir. Seri bozulunca suçlamayan bir mesaj.
- **Rozetler:** Mimar (ilk yapı), Keskin Göz (10 doğru görünüm), Ayna Avcısı (sağ–sol tuzağına düşmeden 5 görünüm), Katlama Ustası (5 açınım tasarımı), Kural Kâşifi (hacim kuralı), Litre Ustası (birim görevleri), Şimşek (hız modunda rekor), Kararlı (5 gün üst üste Günün Yapısı).
- **Açılabilir kaplamalar:** küp temaları (Klasik, Neon, Ahşap, Şeker, Galaksi, Lav, Buz, Altın…) ve sahne arka planları; seviye ve rozetlerle açılır. Tamamen kozmetik, öğrenmeyi etkilemez.
- **Günün Yapısı:** tarihten türetilen seed ile her gün herkese aynı meydan okuma (sunucusuz). Sınıfta "bugünkünü kim çözdü?" sohbeti için.
- **Hız modu:** Görünüm Dedektifi ve birim karşılaştırmada 60 saniyelik turlar; kişisel rekor.
- **Sınır:** kutlama animasyonları 1 saniyeyi geçmez ve öğrencinin işini hiçbir zaman bölmez. "Animasyonları azalt" ayarı ve `prefers-reduced-motion` desteği.

---

## 8. Görsel tasarım — 13 yaşındakiler için (ÖNEMLİ)

**Temel ilke: bebeksi değil, havalı.** 13 yaşındakiler kendilerini küçük çocuk gibi hissettiren arayüzden hemen soğur; sevdikleri oyunlardaki cesur, tok ve anında tepki veren hissi beklerler. Uygulama "ödev" değil "oyun" gibi görünmeli, ama ekrandaki matematik her zaman net okunmalı.

**Görsel dil**
- **Oyun menüsü hissi:** kalın, tok düğmeler (alt kenarda koyu şerit, basınca aşağı çöken 3B efekt), büyük net ikonlar, cesur renk blokları.
- **Ana sayfa:** seviye seçim ekranı gibi; arka planda yavaşça dönen, kendiliğinden kurulup dağılan bir küp yapısı (hafif, performans dostu).
- **İki tema:**
  - **Gece** (kişisel cihazlarda varsayılan): koyu lacivert–mor zemin, neon vurgular (camgöbeği, pembe, limon yeşili), hafif parıltı.
  - **Gündüz** (sunum modunda varsayılan): açık zemin, doygun canlı renkler. Projeksiyonda koyu tema soluk görünebildiği için tahtada bu kullanılır.
- **Görünüm panelleri:** Gece temasında **mimari plan (blueprint)** kâğıdı, Gündüz temasında **kareli defter** kâğıdı.
- **3B sahne:** yumuşak gölgeler, zemin ızgarası, küplerde ince kenar çizgisi; Gece temasında küp kenarlarında hafif parıltı.
- **Tipografi:** başlıklarda kalın ve karakterli bir font (ör. Lilita One veya Rubik ExtraBold), metinlerde yuvarlak ve okunaklı bir font (ör. Nunito veya Rubik). **Türkçe glif kontrolü zorunlu:** ğ Ğ ü Ü ş Ş ı İ ö Ö ç Ç. Sayılar ve formüller her zaman yüksek kontrastlı.

**Hareket ve ses**
- Küp konunca hafif zıplayarak yerine oturur ve tatmin edici bir "tık" sesi çıkar; silinince küçülerek kaybolur.
- Doğru cevapta konfeti ve destekleyen cihazda kısa titreşim (`navigator.vibrate`); düğmelerde yaylanma.
- Kamera geçişleri yumuşak (ease-in-out, ~600 ms).
- Müzik **varsayılan kapalı**. Sınıfta 30 cihaz aynı anda ses çıkarabileceği için sessiz düğmesi her ekranda tek dokunuşla erişilebilir olsun.

**Dil ve ton**
- Samimi, kısa, "sen" diliyle; esprili ama küçümsemeyen.
- Örnekler: "Tam isabet!", "Keskin göz!", "Neredeyse, bir küp kaçmış.", "Bu yapı seni zorlamadı bile.", "Sağ ile solu karıştırdın, herkesin başına gelir. Bir daha bak."
- Kaçın: "Aferin yavrum", "Bravo minik mimar", bebek dili, üst üste ünlemler.

**Kaçınılacaklar**
- Pastel bebek renkleri, çizgi film hayvanları, maskot (ipuçlarında en fazla küçük bir küp ikonu), Comic Sans türü fontlar, her tıklamada araya giren pencereler, yavaş ve uzun animasyonlar.
- Bilinen oyunların, dizilerin ya da markaların karakterlerini, logolarını, dokularını kopyalamak. Tüm görseller özgün olmalı.

**Tasarım sistemi**
- Renkler, gölgeler, köşe yuvarlaklıkları ve boşluklar tek yerde CSS değişkenleri olarak tanımlansın; tema tek dosyadan yönetilsin.
- Tüm Türkçe arayüz metinleri tek bir dosyada: `src/data/tr.ts` (ben kolayca düzenleyebileyim).
- Faz 1 sonunda ana sayfa ve M1'in ekran görüntülerini iki temada, telefon (390×844) ve akıllı tahta (1920×1080) boyutunda bana göster. Tasarımı onaylamadan diğer modüllere geçme.

---

## 9. Önerilen dosya yapısı

```
.github/workflows/
  ci.yml  release.yml
server/                # sunucuya elle BİR KEZ yüklenen dosyalar (§11)
  public/              # alt alan adının kök klasörüne
    .htaccess
    guncelle/ping.php  guncelle/admin.php
  private/             # web kökünün DIŞINA → ~/kup-guncelleyici/
    lib.php  config.example.php
  tests/run.php
scripts/
  release.mjs
src/
  app/                 # router, layout, üst çubuk, "yeni sürüm" bildirimi
  theme/               # tasarım değişkenleri, Gece/Gündüz temaları, fontlar
  game/                # profil, XP, rozetler, kaplamalar, Günün Yapısı
  admin/               # #/yonetim sayfası
  core/                # saf TypeScript, React'ten bağımsız, testli
    voxel.ts           # yapı modeli, yerçekimi
    views.ts           # 6 görünüm, silüet / renkli / sayılı
    viewBounds.ts      # en az / en çok küp, tutarlılık
    net.ts             # açınım ağacı, yerleşim, katlama, geçerlilik
    volume.ts
    units.ts           # birim dönüşüm, tr-TR biçimleme ve ayrıştırma
    rng.ts             # seed'li rastgele
    share.ts           # URL kodlama / çözme
  components/
    three/             # VoxelScene, CameraRig, NetFolder, WaterTank…
    ui/                # GridPanel, Palette, Toolbar, Slider, FlipCard…
  modules/
    m1-workshop/ m2-detective/ m3-nets/ m4-fill/ m5-volume/ m6-units/
  quiz/
    generators/        # her soru tipi için üreteç
    QuizRunner.tsx
  teacher/
  data/
    tr.ts  sample-structures.ts  real-objects.ts
tests/
CHANGELOG.md  README.md  KARARLAR.md
```

---

## 10. Test gereksinimleri

- **views:** L, T ve merdiven yapıları için 6 görünümün beklenen ızgaraları (elle yazılmış sabitler). Sağdan–soldan ve önden–arkadan ayna ilişkisi. Yapı y ekseni etrafında 90° döndürülünce yeni önden görünümün eski yan görünümlerden biriyle aynı olduğu.
- **viewBounds:** en az / en çok küp fonksiyonlarının kaba kuvvetle karşılaştırılması (≤ 3×3, h ≤ 3, rastgele 500 durum).
- **net:** küpün 11 açınımının hepsi geçerli; en az 5 bilinen geçersiz şekil (ör. 2×3 blok) geçersiz. Sistematik üretim yapılırsa küp için tam 11 farklı açınım çıkmalı. Dikdörtgenler prizmasında ölçüleri uymayan yüz yerleşimi reddedilmeli.
- **volume / units:** dönüşüm tablosu (m³ ↔ dm³ ↔ cm³ ↔ mm³, L ↔ dL ↔ cL ↔ mL, dm³ = L, cm³ = mL); tr-TR biçimleme; virgüllü giriş ayrıştırma.
- **quiz:** 1000 farklı seed için üretilen her sorunun tek doğru cevabı olsun; çeldiriciler doğru cevaptan ve birbirinden farklı olsun.
- **share:** kodla → çöz döngüsü aynı veriyi geri vermeli.
- **güncelleyici (PHP):** `server/tests/run.php` şu senaryolarda canlı dosyalara **hiç dokunulmadığını** doğrulamalı: bozuk SHA-256, `..` içeren zip girdisi, `.php` / `.htaccess` içeren zip, eksik `index.html`, sürüm uyuşmazlığı, kilit dosyası varken ikinci kurulum. Başarılı kurulum ve geri alma senaryoları da test edilsin. CI'da `shivammathur/setup-php` ile çalışsın.

---

## 11. Yayınlama, GitHub ve otomatik güncelleme

### 11.1 Genel akış

```
Geliştirme (Claude Code) → git push main → GitHub Actions: test + build (ci.yml)
"Yeni sürüm yayınla"     → npm run release → etiket vX.Y.Z
                          → GitHub Actions (release.yml): test, build, zip, SHA-256, GitHub Release
Site açıldığında          → güncelleyici GitHub'daki son sürüme bakar → yeniyse indirir, doğrular, kurar
Öğrencinin açık sekmesi   → version.json değişti → "Yeni sürüm hazır, yenile" bildirimi
```

Yalnızca push canlıya gitmez; canlıya yalnızca etiketli sürümler gider. Böylece yarım iş öğrenciye ulaşmaz.

### 11.2 GitHub deposu ve iş akışları
- Depo adı: `kup-atolyesi`. GitHub kullanıcı adımı Faz 1'de bana sor. Varsayılan: **herkese açık (public)** depo. Özel olacaksa güncelleyiciye yalnızca bu depoyu okuyabilen bir erişim anahtarı (fine-grained token, Contents: Read) tanımlanır; anahtar sunucuda web kökünün dışında durur.
- `ci.yml`: her push ve PR'da `npm ci`, testler (TS + PHP), build.
- `release.yml`: `v*` etiketi gelince test + build; `dist/version.json` yaz (`{ version, commit, date }`); iki paket üret ve GitHub Release'e ekle:
  - `kup-atolyesi-vX.Y.Z.zip` (yalnızca `dist/` içeriği) + `kup-atolyesi-vX.Y.Z.zip.sha256`
  - `sunucu-dosyalari-vX.Y.Z.zip` (`server/public` + `server/private`, elle kurulum için)
  - Sürüm notu `CHANGELOG.md`'den alınır.
- `npm run release -- patch|minor|major`: sürümü artırır, `CHANGELOG.md`'ye Türkçe not ekler, commit + etiket + push yapar. Bana "yeni sürüm yayınla" dediğimde bunu çalıştır.

### 11.3 Sunucu yerleşimi (cPanel benzeri paylaşımlı hosting)

```
~/kup-guncelleyici/                ← web kökünün DIŞINDA (tarayıcıdan erişilemez)
   lib.php  config.php             ← depo adı, yönetici anahtarının hash'i, (varsa) token, auto_install
   tmp/  staging/  backups/  log.txt  cache.json  update.lock
~/<alt-alan-adı-klasörü>/          ← ör. kup.SITEM.com (adı hostinge göre değişir)
   index.html  version.json  assets/ …   ← Vite çıktısı
   .htaccess                        ← HTTPS yönlendirme, önbellek kuralları
   guncelle/ping.php                ← ziyaretle tetiklenen hafif kontrol
   guncelle/admin.php               ← yönetim API'si (anahtarlı)
```

Web kökünün dışına dosya koymak mümkün değilse `kup-guncelleyici/` web kökünde kalır ve içine `Require all denied` içeren bir `.htaccess` konur.

### 11.4 Güncelleyici davranışı (PHP 8+, ZipArchive, cURL)
- **Tetikleme:** uygulama açıldığında arka planda `guncelle/ping.php` çağrılır; sayfa bunu beklemez. İsteğe bağlı olarak cPanel cron ile saatte bir de çalıştırılabilir (README'de komutu olsun).
- GitHub'a en fazla **15 dakikada bir** sorulur (`cache.json`). API: `releases/latest`, `User-Agent` başlığıyla.
- Yeni sürüm varsa ve `auto_install = true` ise (varsayılan) kurulum başlar; kapalıysa yönetim sayfasında yalnızca "Yeni sürüm var" görünür.
- **Kurulum adımları:**
  1. `update.lock` al; aynı anda iki kurulum olmasın.
  2. Zip'i `tmp/`'ye indir, SHA-256'yı Release'teki dosyayla doğrula. Uymazsa iptal et ve logla.
  3. `staging/`'e aç. **Güvenlik:** `..` ya da mutlak yol içeren girdileri reddet (zip-slip). Yalnızca izinli uzantılar yazılır: html, js, css, json, svg, png, webp, jpg, ico, woff2, mp3, ogg, webmanifest, txt. **`.php`, `.phtml`, `.htaccess` vb. asla yazılmaz**; güncelleyici kendini ve sunucu ayarlarını güncelleyemez, bunlar elle yüklenir.
  4. Doğrula: `index.html` ve `version.json` var, sürüm etiketle aynı.
  5. Mevcut `index.html` ve `version.json`'ı `backups/<eski-sürüm>/` altına kopyala.
  6. Yeni `assets/` dosyalarını ekle. Vite dosya adları hash'li olduğu için eskilerle çakışmaz, açık sekmeler bozulmaz.
  7. En son `index.html` ve `version.json`'ı geçici dosyaya yazıp `rename` ile değiştir (atomik).
  8. Mevcut ve bir önceki sürümün kullanmadığı, 7 günden eski asset dosyalarını temizle. Son 3 sürümün yedeğini tut.
  9. `log.txt`'ye yaz, kilidi bırak.
- Herhangi bir hata durumunda canlı site eski hâliyle çalışmaya devam etmeli.

### 11.5 Yönetim sayfası (`#/yonetim`)
- Öğrenci arayüzünde bağlantısı yoktur; yönetici anahtarıyla girilir. Anahtar sunucuda `password_hash` ile saklanır; 15 dakikada en fazla 5 hatalı deneme.
- Gösterir: mevcut sürüm, GitHub'daki son sürüm, son kontrol zamanı, otomatik kurulum durumu, son 20 log satırı, sunucu gereksinim kontrolü (PHP sürümü, ZipArchive, cURL, yazma izinleri).
- Düğmeler: **Şimdi kontrol et · Güncelle · Önceki sürüme dön**.
- Anahtarı ilk kez oluşturmak için en kolay ve güvenli yolu sen seç. Tek kullanımlık bir kurulum sayfası kullanırsan, kurulum bitince kendini kalıcı olarak kilitlemeli.

### 11.6 Öğrenci tarafında yeni sürüm
- `.htaccess`: `index.html` ve `version.json` için `Cache-Control: no-cache`; `assets/*` için 1 yıl `immutable`.
- Uygulama açılışta ve açık kaldıkça 30 dakikada bir `version.json`'ı kontrol eder. Çalışan sürümden yeniyse küçük bir bildirim gösterir: "Yeni sürüm hazır, yenile". Öğrencinin o anki görevi yarıda kesilmez (ilerleme localStorage'da).
- PWA eklenirse (Faz 8) aynı akış service worker güncellemesiyle yapılır.

### 11.7 İlk kurulum (bir kerelik; README'de ekran ekran Türkçe anlatılacak)
1. cPanel'de alt alan adını oluştur, AutoSSL ile HTTPS'i aç.
2. İlk Release'teki `kup-atolyesi-vX.Y.Z.zip`'i alt alan adı klasörüne aç.
3. `sunucu-dosyalari-vX.Y.Z.zip`'ten `public/` içeriğini aynı klasöre, `private/` içeriğini web kökünün dışındaki `~/kup-guncelleyici/` klasörüne koy.
4. `config.example.php`'den `config.php` oluştur, yönetici anahtarını tanımla.
5. `#/yonetim` sayfasında gereksinim kontrolünün tamamen yeşil olduğunu gör.

### 11.8 B planı
Hosting PHP 8, ZipArchive veya dışarıya HTTPS bağlantısını desteklemiyorsa: `release.yml` sonunda dosyalar GitHub Actions'tan FTP/SFTP ile doğrudan yüklenir (bilgiler GitHub Secrets'ta). Faz 2 başında gereksinim kontrolünü çalıştır ve sonuca göre hangi yolu kullanacağımızı bana sor.

---

## 12. Fazlar

| Faz | İçerik | Bitti sayılır |
|---|---|---|
| 1 | Proje altyapısı, GitHub deposu + `ci.yml`, **tasarım sistemi** (temalar, fontlar, düğmeler, sesler), ana sayfa, profil/XP çekirdeği, `voxel.ts`, `views.ts`, **M1 Küp Atölyesi** | M1 kabul kriterleri sağlanıyor, testler geçiyor; iki temada telefon + akıllı tahta ekran görüntüleri bana gösterildi ve tasarım onaylandı |
| 2 | **Yayın hattı:** `release.yml`, `npm run release`, PHP güncelleyici, yönetim sayfası, istemci sürüm bildirimi, README kurulum rehberi | v0.1.0 alt alan adında çalışıyor; v0.1.1 otomatik kuruldu; geri alma denendi |
| 3 | **M2 Görünüm Dedektifi**, `viewBounds.ts` | 3 oyun türü 3 seviyede oynanıyor, kaba kuvvet testleri geçiyor |
| 4 | **M3 Açınım Laboratuvarı**, `net.ts` | Aç/katla animasyonu, 11 küp açınımı, Açınım Tasarla oyunu, yazdır-kes-katla çalışıyor |
| 5 | **M4 + M5** hacim modülleri | Doldurma, strateji animasyonları, keşif tablosu, 24 küp görevi çalışıyor |
| 6 | **M6** birimler ve sıvılar | Yakınlaştırma merdiveni, su laboratuvarı, basamak tablosu, karşılaştırma oyunu |
| 7 | **M7 Test + M8 Öğretmen**, rozetler, kaplamalar, Günün Yapısı, hız modu, sınıf düellosu | Seed'li test, QR kodlu linkler, çalışma kâğıdı, düello ekranı çalışıyor |
| 8 | Cilalama | Erişilebilirlik, performans ölçümü (düşük güçlü cihaz), PWA, son tasarım geçişi |

Her fazın sonunda yeni bir sürüm etiketi yayınlanabilir; site kendini günceller.

---

## 13. Kapsam dışı (v1)

- Kullanıcı hesabı, veritabanı, öğrenci sonuçlarını toplama veya öğretmene iletme. **Öğrenciden kişisel veri alınmaz** (çocuk verisi ve KVKK açısından en güvenli yol); profil yalnızca cihazdaki rumuzdur.
- Reklam, analitik çerezleri, üçüncü taraf takip.
- Başka ünite ya da sınıf düzeyi.
- Artırılmış gerçeklik (AR).

---

## 14. Varsayımlar (gerekirse değiştir)

- Hedef kitle 7. sınıf (13 yaş); dil yalnızca Türkçe; yalnızca bu ünite.
- Barındırma: kendi hostingim (cPanel benzeri), alt alan adı (ör. `kup.SITEM.com`), PHP 8+. Faz 2 başında gereksinim kontrolüyle doğrulanacak.
- GitHub deposu herkese açık; otomatik kurulum açık.
- Ölçüler tam sayı birim (M6 hariç; orada ondalıklı sayılar var).
- Yerçekimi varsayılan olarak açık.
- Görünümler varsayılan olarak silüet (tek renk).
- Izgara en fazla 10×10, yükseklik en fazla 8.
