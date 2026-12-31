# Ses

## Seslendirme
`python3 araclar/ses.py <is>`. Anahtar `ELEVENLABS_API_KEY` ortam değişkeninden okunur; dosyaya yazma. Değişmeyen satır yeniden üretilmez. Anlatıcı: tok, sakin, orta yaş erkek ya da kadın; fazla heyecanlı ses üslubu bozar. Ses klonunu yalnız sahibi isterse kullan. Kelime zamanları gelir gelmez `sahne.js` çapaları çalışır.

## miks.json
```json
{ "sure": 50.2,
  "muzik": { "kok": 36, "tempo": 80, "bolumler": [[0,"gerilim",1], ["3-.1","huzun",.9], ["5","sus",0]] },
  "ortam": [[0, "2-.1", "sualti", -8]],
  "efekt": [["6:kestirerek+.15", "balta", 0], ["6:yıl+.3", "can", -15, 0, 7]] }
```
`sure`, `sahne.js` içindeki `bitis` ile aynı olmalı. Efekt: `[an, tür, dB, pan −1..1, yarım ses perde]`.
- Müzik modları: gerilim, merak, nabiz, huzun, acilis, sus. Bölüm değişimini plan kesmesine koy. **Sessizlik** en güçlü araçtır: kapı çalınmadan, ışık sönünce, şakadan hemen önce `sus`.
- Ortam: ruzgar, firtina, sualti, ugultu, kan, ates, sehir, uzay.
- Efekt: darbe, alt, suzul, suzul_uzun, yuksel, pat, tik, kapi, kapi_metal, kapak, cam, tas, kum, kabarcik, buhar, metal, halat, balta, sap, surt, adim, isirik, yudum, yut, jole, kalp, can, kibar, bip, telsiz, telefon, robot, kivilcim, kes, ac, kesik.

## Denge
Film başına 33–50 efekt. Kesmelerin üçte ikisinde bir ses olsun, hepsinde değil. Geniş plana `suzul_uzun` ya da `alt`, sayı rozetine `pat`/`darbe`, görülen her temasa kendi sesi. Anlatım sırasında müzik ve ortam kendiliğinden kısılır; çıktı −15 LUFS, tepe −1,5 dBTP.
