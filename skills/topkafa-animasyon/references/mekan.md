# Mekân, ışık, gök

`setler: { ad(y) { …kur…; return { hazirla: () => {…her karede sıfırla…} }; } }`. `y` bir `Yapi`; renkler `[ışık, gölge]` çifti. Adlandırılan parçaya `S.n.ad` ile erişilir.

## Kuruluş sırası
1. Zemin ve büyük yüzeyler, **dokulu** (`DOK.tas, tugla, tahta, siva, parke, fayans, dama, serit, pano, pencere`).
2. Tekrarlayan kaburga, kiriş, sütun: ufka kaçan ritim. `MK.tunel, MK.sutun, y.serp`.
3. Kenar pervazı, süpürgelik, boru, perçin: ışığı yakalayan ince parçalar. Çıplak kutu bırakma.
4. Hikâyeyi anlatan 3–5 nesne ve ön planda bulanık kalacak bir şey.
5. `MK.moloz`, `y.duman`, `y.huzme`, `y.parilti`.

Kapalı odada tavanı, dört duvarı kur ya da görünmeyen duvarı grup yapıp planına göre aç-kapat; yoksa köşede boşluk görünür.

## Her planda ışık takımı
```js
S.kam({...});
S.isik({ yon:[.95,.35,.15], renk:'#FFE2C0', golge:'#4A3288', gg:.45, m:[0,1,0], r:3 }); // m,r: gölge haritasının merkezi ve yarıçapı
S.gok(GOK.kor);                       // kor, gece, uzay, gunduz, altin, mor, derin
S.sis({ renk:'#C8603A', bas:8, uz:60, guc:.9 });
S.nokta(0, [0,1.4,.3], 2.6, '#FFC26A', .5);   // 4 yerel ışık: lamba, ekran, ateş
S.kenar({ renk:'#FFF2D8', yon:[-1,.5], px:3 });
S.net([0,1.2,0], 10, 10);             // odak noktası, uzak ve yakın bulanıklık
S.ton({ vin:.65, vr:'#1E1650' });
S.ust(c => FX.toz(c, S.t, { n:40, renk:'#FFE6C0', a:.7, boy:4 }));
```
- `r` ne kadar küçükse gölge o kadar keskin: yakın planda 1,5–2, geniş planda 5–10.
- `gg` gölge parlaklığı: .35 sert gece, .55 yumuşak gündüz.
- Işıyan yüzey: `m:{ parla:1 }`. Pencereli cephe: `DOK.pencere(nx, ny, yananOran, tohum, renk, kapali, duvar)` + `kip:'parla'`.
- Işık duvardan geçmesin istersen o parçaya `golgesiz:1` verme; içi boş kubbede ise ver.
- Kesinti, gündüz-gece: iki hâli iki grupta kur, `visible` ile değiştir (05'teki kent).
