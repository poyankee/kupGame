<?php
// Küp Atölyesi güncelleyici ayarları. Burada SIR YOKTUR.
// Değiştirmek istersen bu dosyayı config.php adıyla kopyala ve onu düzenle (config.php güncellemelerde ezilmez).
// Yönetici anahtarı burada değil: #/yonetim sayfasındaki ilk kurulumda data/admin.json içine hash olarak yazılır.
return [
    'repo' => 'poyankee/kupGame',   // GitHub deposu (sahip/ad)
    'auto_install' => true,         // yeni sürüm çıkınca kendiliğinden kur
    'token' => '',                  // depo özelse: yalnızca okuma izinli fine-grained token (genel depoda boş kalır)
    'asset_prefix' => 'kup-atolyesi',
];
