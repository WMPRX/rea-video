// uctel.js — Üç Tel: baş kahraman (kadro 'A'). Kel kafa, küçük kulaklar, ifadeyi izleyen üç tel saç, yeşil tişört, mor pantolon, tek bot, tek çorap.
const UT = { ten: ['#F4E6D6', '#9C83A0'], tisort: ['#2FB59C', '#1B4A6C'], yaka: ['#1E8C86', '#163A5C'], corap: ['#FF6244', '#8C2450'], krem: ['#FBEBC8', '#A88AA0'], pantolon: ['#54407A', '#231A44'], paca: ['#6A5494', '#2C2156'], bot: ['#F4B436', '#8C4A30'], taban: ['#6A3A4A', '#2A1630'], sac: ['#3A3160', '#15112C'] };
// Saç duruşları: her telin kökten sonraki noktaları (sol, orta, sağ); birim kafa yarıçapı
const SAC_BICIM = {
  bos: [[[-.2, .2, .05], [-.34, .36, .05], [-.52, .36, .05]], [[.03, .24, -.06], [-.02, .46, -.05], [.06, .64, -.04]], [[.21, .19, .04], [.35, .33, .04], [.5, .3, .04]]],
  mutlu: [[[-.22, .22, .05], [-.35, .42, .05], [-.5, .57, .05], [-.67, .58, .05], [-.74, .46, .05], [-.66, .39, .05]], [[-.02, .28, -.06], [.04, .54, -.05], [.0, .76, -.04], [.1, .88, -.04], [.2, .8, -.04], [.14, .7, -.04]], [[.23, .22, .04], [.36, .42, .04], [.51, .56, .04], [.68, .56, .04], [.75, .44, .04], [.67, .37, .04]]],
  uzgun: [[[-.24, .13, .06], [-.46, .1, .08], [-.66, -.08, .1], [-.74, -.3, .12]], [[.0, .18, .02], [-.06, .24, .2], [-.14, .14, .42], [-.18, -.04, .6]], [[.27, .12, .05], [.48, .08, .08], [.68, -.1, .1], [.77, -.32, .12]]],
  saskin: [[[-.24, .28, .05], [-.33, .56, .05], [-.41, .82, .05]], [[.01, .3, -.06], [.01, .62, -.06], [.01, .95, -.06]], [[.25, .28, .04], [.34, .56, .04], [.42, .82, .04]]],
  sert: [[[-.3, .17, .05], [-.24, .3, .05], [-.46, .4, .05], [-.4, .52, .05], [-.6, .66, .05]], [[-.09, .2, -.06], [.09, .36, -.06], [-.08, .5, -.06], [.08, .66, -.06], [.0, .84, -.06]], [[.31, .17, .04], [.25, .3, .04], [.47, .4, .04], [.41, .52, .04], [.61, .66, .04]]],
  supheli: [[[-.21, .16, .05], [-.38, .26, .05], [-.56, .2, .05]], [[.02, .24, -.06], [.0, .46, -.05], [.12, .62, -.04], [.27, .58, -.04], [.27, .44, -.04], [.17, .42, -.04]], [[.23, .15, .04], [.38, .22, .04], [.54, .14, .04]]],
  kosu: [[[-.15, .22, -.14], [-.17, .36, -.36], [-.18, .4, -.62]], [[.01, .28, -.2], [.01, .46, -.46], [.01, .48, -.76]], [[.17, .22, -.14], [.19, .36, -.36], [.2, .4, -.62]]] };
const SAC_KOK = [[-.15, .05], [.01, -.06], [.16, .04]];
// ifade -> saç: ad ya da [ad, ad, oran]
const SAC_IFADE = { notr: 'bos', bos: 'bos', kapali: 'bos', supheli: 'supheli', merak: 'supheli', gulum: 'mutlu', mutlu: 'mutlu', uzgun: 'uzgun', endise: ['bos', 'uzgun', .6], sert: 'sert', bagir: 'sert', saskin: 'saskin', korku: 'saskin', dalga: ['bos', 'saskin', .7], yutkun: ['bos', 'saskin', .35] };
function ucTelSac(K, k) {
  const dar = k.sp.sacSinir, kv = new THREE.Group(); kv.position.set(0, .97, 0); K.g.add(kv);
  // kask gibi dar yerde teller kısalır, cama değen uç cam boyunca yana yatar
  const sigdir = ([x, y, z], i, sinir) => { if (!sinir) return [x, y, z]; const [a0, c0] = SAC_KOK[i]; x = a0 + (x - a0) * .55; y *= .5; z = c0 + (z - c0) * .55; const Y = y + .97, r = Math.hypot(x, Y, z); if (r <= sinir) return [x, y, z]; const yon = Math.sign(SAC_KOK[i][0]), a = Math.atan2(x, Y) + yon * (r - sinir) / sinir, R = Math.sqrt(Math.max(.01, sinir * sinir - z * z)); return [Math.sin(a) * R, Math.cos(a) * R - .97, z]; };
  const ag = {}, bicim = (ad, sinir) => ag[ad + (sinir || '')] ||= agBirles(SAC_BICIM[ad].map((P, i) => { const [x, z] = SAC_KOK[i], y = Math.sqrt(1 - x * x - z * z) - .97; return tup([[x * .96, y - .07, z], [x, y + .03, z], ...P.map(p => sigdir(p, i, sinir))], t => .034 * (1 - .8 * t ** 1.5), { n: 60, m: 10 }); }));
  const T = bicim('bos'), me = K.ag({ ...T, p: T.p.slice(), n: T.n.slice() }, CEL.mal(k.sp.sacR || UT.sac, { ciz: 0, yuz: 'sac' }), .017, { ana: kv }), G = me.geometry.attributes, N = T.p.length / 3; G.position.setUsage(THREE.DynamicDrawUsage); G.normal.setUsage(THREE.DynamicDrawUsage);
  const coz = s => typeof s === 'string' ? { [s]: 1 } : { [s[0]]: 1 - s[2], [s[1]]: s[2] + (s[0] === s[1] ? 1 - s[2] : 0) };
  let hedef = null, es = null, sim = null, t0 = 0, tS = 0, pl = null;
  return (sal, t, o) => {
    const sinir = o.kasksiz ? 0 : dar;
    const s = o.sac || SAC_IFADE[typeof o.ifade === 'object' ? o.ifade.temel : o.ifade || 'notr'] || 'bos', an = JSON.stringify(s), ard = o.pl === pl && t >= tS && t - tS < .1;
    if (!ard) { es = sim = coz(s); t0 = -9; } else if (an !== hedef && typeof s === 'string') { es = sim; t0 = t; } hedef = an; tS = t; pl = o.pl;
    // geçiş: hedefi biraz aşıp yerine oturur
    const d = t - t0, q = d > .7 ? 1 : 1 - Math.exp(-9 * d) * Math.cos(15 * d), H = coz(s); sim = {}; for (const a in es) sim[a] = es[a] * (1 - q); for (const a in H) sim[a] = (sim[a] || 0) + H[a] * q;
    const A = Object.entries(sim).filter(x => Math.abs(x[1]) > .002).map(([a, w]) => [bicim(a, sinir), w]), sg = (sinir ? .25 : 1) * (clamp(-sal * .5, -.5, .5) + nz(t * 1.1, 3) * .05), P = G.position.array, Q = G.normal.array;
    for (let i = 0; i < N; i++) { const j = i * 3; let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0; for (const [B, w] of A) { x += B.p[j] * w; y += B.p[j + 1] * w; z += B.p[j + 2] * w; a += B.n[j] * w; b += B.n[j + 1] * w; c += B.n[j + 2] * w; } const h = Math.max(0, y) / .9, l = Math.hypot(a, b, c) || 1; P[j] = x - sg * h * h * .8; P[j + 1] = y; P[j + 2] = z; Q[j] = a / l; Q[j + 1] = b / l; Q[j + 2] = c / l; }
    G.position.needsUpdate = G.normal.needsUpdate = true;
  };
}
function ucTelKafa(K, k) {
  const ten = CEL.mal(k.sp.ten, { ciz: 0, yuz: 'ten', nor: .07, nyum: .4 });
  for (const s of [-1, 1]) { const f = p => { const x = p[0] * s, y = p[1], z = p[2]; const d = S3.ell(x - 1.0, y + .04, z + .06, .15, .2, .11); return S3.smax(d, -S3.ell(x - 1.09, y + .03, z - .05, .075, .11, .07), .04); }; K.ag(yuzeyAg(f, s > 0 ? [.7, -.4, -.35] : [-1.3, -.4, -.35], s > 0 ? [1.3, .35, .3] : [-.7, .35, .3], .03), ten, .036); }
  K.sac = ucTelSac(K, k); K.sac.bicim = 1;
}
// tek bot (ekranın sağındaki ayak), tek çorap, kıvrık paça
function ucTelAyak(k) {
  const q = k.q, T = q.th + q.sh;
  // --- tek bot (ekranın sağındaki ayak), tek çorap
  const yarim = (f, s) => p => Math.max(f(p), .015 - p[0] * s), kn = e => [[-.2, 0], ...k.BK.slice(1).map(a => [a[0], a[1] + e])];
  const botF = yarim(p => { let d = k.ayakA(p, .055); const y = -p[1], kk = [[0, .25], [T - .62 * q.sh, .24], [T - .3 * q.sh, .205], [T, .18]]; d = S3.smin(d, Math.max(k.bacakA(p, kk, T), p[1] + T - .56 * q.sh), .1); const x = Math.abs(p[0]) - q.hw; const ic = Math.max(Math.hypot(x, p[2]) - .16, -(p[1] + T - .44 * q.sh)); return S3.smax(d, -ic, .02); }, 1);
  const corF = yarim(p => { let d = k.ayakA(p, .035); const y = p[1] + T; d = S3.smin(d, Math.max(k.bacakA(p, kn(.05), T), y - .42 * q.sh) , .05); return d + .016 * Math.sin(y * 34) * S3.sm(.06, .16, y); }, -1);
  const lo = [-q.hw - .6, -T - q.bilekY - .25, -.55], hi = [q.hw + .6, -T + .75 * q.sh, q.ayak + .4], bL = [-.9, lo[1], lo[2]], bH = [.06, hi[1], hi[2]], gL = [-.06, lo[1], lo[2]], gH = [.9, hi[1], hi[2]];
  const mB = CEL.mal(UT.bot, { ciz: 0, yuz: 'cam', pur: .28, rp: 1 }), mT = CEL.mal(UT.taban, { ciz: 0, yuz: 'deri', rp: 1, pur: .8 });
  k.ekle(yuzeyAg(botF, gL, gH, .045), mB, { kontur: .036 });
  k.ekle(yuzeyAg(p => Math.max(S3.smin(botF(p) - .035, 9, .1), p[1] + T + q.bilekY - .075), gL, gH, .04), mT, { kontur: .034 });
  { const kk = T - .56 * q.sh; k.ekle(yuzeyAg(p => { const x = p[0] - q.hw; return S3.hal(x, p[1] + kk, p[2], .212, .038); }, [-.15, -kk - .15, -.4], [.7, -kk + .15, .4], .03), mB, { kontur: .03 }); }
  k.ekle(yuzeyAg(corF, bL, bH, .04), CEL.mal(UT.corap, { ciz: 0, yuz: 'kumas', rp: 1 }), { kontur: .034 });
  for (const y0 of [.2, .33]) k.ekle(yuzeyAg(p => Math.max(corF(p) - .012, Math.abs(p[1] + T - y0) - .035), bL, bH, .034, { izdusumsuz: 1 }), CEL.mal(UT.krem, { ciz: 0, yuz: 'kumas', rp: 1 }), { kontur: 0 });
  k.ekle(yuzeyAg(p => Math.max(corF(p) - .012, .5 - p[2] + .05 * Math.sin(p[0] * 9)), bL, bH, .034, { izdusumsuz: 1 }), CEL.mal(UT.krem, { ciz: 0, yuz: 'kumas', rp: 1 }), { kontur: 0 });
  k.kirp(1, 2, [k.panF, botF, corF]);
  { const LP = .7 * T, rP = S3.ara(k.BK, LP) + .11, mS = CEL.mal(UT.paca, { ciz: 0, yuz: 'kumas', rp: 1 }); for (const s of [-1, 1]) k.ekle(yuzeyAg(p => { const x = p[0] * s - q.hw; return Math.max(Math.abs(Math.hypot(x, p[2]) - rP) - .05, Math.abs(p[1] + LP - .05) - .085, .012 - p[0] * s) * .9; }, s > 0 ? [-.06, -LP - .15, -.45] : [-.8, -LP - .15, -.45], s > 0 ? [.8, -LP + .25, .45] : [.06, -LP + .25, .45], .034), mS, { kontur: .032 }); }
}
// bisiklet yaka ve göğüs bandı
function ucTelUst(k) {
  const sp = k.sp;
  const gF = sp.giysi[0].f, krem = CEL.mal(UT.krem, { ciz: 0, yuz: 'kumas', rp: 1 }), L = []; const cev = (y, dz = 0, n = 48) => { const P = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; P.push([Math.sin(a) * .64, y + (dz ? dz * (i % 2 ? 1 : -1) : 0), Math.cos(a) * .46]); } return P; };
  L.push(k.serit(gF, cev(.98), .026, krem, { n: 110, uc: 1, sivri: .01, yuk: .3 }), k.serit(gF, cev(.66), .026, krem, { n: 110, uc: 1, sivri: .01, yuk: .3 }), k.serit(gF, cev(.82, .075, 32), .03, krem, { n: 170, uc: 1, sivri: .01, yuk: .3 })); { const ag = k.agirlik; k.agirlik = (p, e) => ag.call(k, [p[0] * .15, p[1], p[2]], e); k.ekle(agBirles(L), krem, { kontur: 0, golgesiz: 1 }); delete k.agirlik; }
  const koyu = CEL.mal(UT.yaka, { ciz: 0, yuz: 'kumas', rp: 1 });
  k.ekle(yuzeyAg(p => { const a = Math.atan2(p[0], p[2]), R = Math.hypot(p[0] / 1.12, p[2] - .03); return (Math.hypot(R - .375, (p[1] - 1.93 + .115 * Math.cos(a)) * .8) - .045) * .9; }, [-.7, 1.6, -.6], [.7, 2.25, .7], .026), koyu, { kontur: .026 });
}
// ucTel() ana kılık. Başka kılık: ucTel({ giysi:[…], pantolon:{…}, ayak:{…} }) — kafa ve saç kalır, verilen parçanın aksesuarı kalkar.
const ucTel = (o = {}) => ({ tip: 'kahraman', ten: UT.ten, kizar: .55, kafaEk: ucTelKafa,
  giysi: [{ renk: UT.tisort, alt: -.3, kol: .68, koluc: .11, yaka: 'yuvarlak', bol: .8, kalin: .055, yuz: 'kumas' }], pantolon: { renk: UT.pantolon, boy: .7, uc: .045, kalin: .065 }, ...o,
  ek: k => { if (!o.pantolon && !o.ayak) ucTelAyak(k); if (!o.giysi) ucTelUst(k); if (o.ek) o.ek(k); } });
TIPLER.A = ucTel;
