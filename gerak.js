'use strict';

const $ = (s, a = document) => a.querySelector(s);
const $$ = (s, a = document) => [...a.querySelectorAll(s)];
const akar = document.documentElement;
const diam = matchMedia('(prefers-reduced-motion: reduce)').matches;
const jepit = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const halus = (x) => x * x * (3 - 2 * x);

/* ---------- kotak saran ---------- */
// Penerimanya Google Apps Script. Selama alamatnya kosong, kotak sarannya tidak ditampilkan.
const ALAMAT_SARAN = 'https://script.google.com/macros/s/AKfycbymT3PyzCLOXMh2DLB-oXf86DXZIzxpfUoOnQ0sdsDwPywcL-u4IbF81d-dum_4oSMc-g/exec';
const saran = $('#form-saran'), kabar = $('#kabar-saran'), kirim = $('button', saran);
if (ALAMAT_SARAN) $('#saran').hidden = false;
const beriKabar = (kata, gagal = false) => { kabar.textContent = kata; kabar.classList.toggle('gagal', gagal); };
saran.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (kirim.disabled) return;
  kirim.disabled = true;
  beriKabar('Sedang dikirim...');
  const batas = new AbortController();
  const jam = setTimeout(() => batas.abort(), 25000);
  try {
    const r = await fetch(ALAMAT_SARAN, { method: 'POST', body: new URLSearchParams(new FormData(saran)), signal: batas.signal });
    if ((await r.text()).trim() !== 'ok') throw new Error('ditolak');
    saran.reset();
    beriKabar('Terima kasih, masukanmu sudah masuk kotak saran.');
  } catch {
    beriKabar('Belum terkirim. Tulisanmu masih ada, coba tekan Kirim sekali lagi.', true);
  } finally {
    clearTimeout(jam);
    kirim.disabled = false;
  }
});

/* ---------- ulasan pemain ---------- */
// Hanya yang sudah dicentang di Google Sheets. Kalau gagal dimuat atau masih kosong, bagiannya tidak muncul.
const BINTANG = 'M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z';
const TAMPIL_AWAL = 6;
function barisBintang(n) {
  const b = document.createElement('div');
  b.className = 'dapat';
  b.setAttribute('role', 'img');
  b.setAttribute('aria-label', `${n} dari 5 bintang`);
  for (let i = 1; i <= 5; i++) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    s.setAttribute('viewBox', '0 0 24 24');
    s.classList.toggle('isi', i <= n);
    p.setAttribute('d', BINTANG);
    s.append(p);
    b.append(s);
  }
  return b;
}
function kartuUlasan(u) {
  const li = document.createElement('li'), pesan = document.createElement('p'), nama = document.createElement('p');
  const kapan = new Date(u.waktu).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  pesan.textContent = u.pesan;
  nama.className = 'dari';
  nama.textContent = `${u.nama.trim() || 'Tanpa nama'}, ${kapan}`;
  li.append(barisBintang(u.bintang), pesan, nama);
  return li;
}
async function muatUlasan() {
  let d;
  try {
    d = await (await fetch(ALAMAT_SARAN)).json();
  } catch {
    return;
  }
  if (!d.banyak) return;
  const nilai = $('#nilai'), kotak = $('#ulasan'), lebih = $('.lebih', kotak);
  $('b', nilai).textContent = d.rata.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  $('span', nilai).textContent = `dari 5 bintang, ${d.banyak} penilaian`;
  nilai.hidden = false;
  if (!d.ulasan.length) return;
  const kartu = d.ulasan.map(kartuUlasan);
  kartu.slice(TAMPIL_AWAL).forEach((k) => { k.hidden = true; });
  $('ul', kotak).append(...kartu);
  lebih.hidden = kartu.length <= TAMPIL_AWAL;
  lebih.addEventListener('click', () => {
    kartu.forEach((k) => { k.hidden = false; });
    lebih.hidden = true;
    kartu[TAMPIL_AWAL].tabIndex = -1;
    kartu[TAMPIL_AWAL].focus({ preventScroll: true });
  });
  kotak.hidden = false;
}
if (ALAMAT_SARAN) {
  const intip = new IntersectionObserver((e) => {
    if (!e.some((x) => x.isIntersecting)) return;
    intip.disconnect();
    muatUlasan();
  }, { rootMargin: '1500px' });
  intip.observe($('#saran'));
}

/* ---------- unduh ---------- */

// Browser di dalam Instagram, TikTok, dan sejenisnya sering memblokir unduhan APK.
const agen = navigator.userAgent;
const android = /Android/i.test(agen);
const catatan = $('#catatan-alat');
if (android && /Instagram|FBAN|FBAV|musical_ly|TikTok|BytedanceWebview|Line\//i.test(agen)) {
  const a = document.createElement('a');
  a.href = `intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end`;
  a.textContent = 'Buka di Chrome';
  catatan.append('Unduhan sering macet di browser bawaan aplikasi ini. ', a, ' dulu, baru unduh.');
  catatan.hidden = false;
} else if (/iPhone|iPad|iPod/i.test(agen) || (/Macintosh/.test(agen) && navigator.maxTouchPoints > 1)) {
  // iPad mengaku sebagai Mac, bedanya cuma layar sentuhnya.
  catatan.textContent = 'Gamenya ada untuk Android, Windows, dan Mac. Di iPhone dan iPad belum bisa.';
  catatan.hidden = false;
} else if (/Windows|Macintosh/.test(agen)) {
  // Di laptop, tombol utamanya langsung menawarkan versi laptop itu.
  const alat = /Windows/.test(agen) ? 'windows' : 'mac';
  const pilihan = $(`[data-alat="${alat}"]`);
  const nama = alat === 'mac' ? 'Mac' : 'Windows';
  document.querySelectorAll('[data-unduh]').forEach((t) => {
    t.href = pilihan.href;
    const kecil = t.querySelector('small');
    if (kecil) kecil.textContent = `${nama}, ${pilihan.querySelector('small').textContent}`;
  });
  pilihan.hidden = true;
  $('[data-alat="android"]').hidden = false;
  $('.syarat').textContent = (alat === 'mac' ? 'Untuk macOS 13 ke atas dengan chip Apple (M1 atau lebih baru).' : 'Untuk Windows 10 ke atas, 64-bit.') + ' Bisa dimainkan tanpa internet.';
}

/* ---------- video ---------- */
const tegak = matchMedia('(max-aspect-ratio: 4/5)');
const cuplikan = $('#cuplikan');
const jeda = $('#jeda');
let dijeda = diam;
let tampakKepala = true;
const tulisJeda = () => {
  jeda.textContent = dijeda ? 'Putar video' : 'Jeda video';
  jeda.setAttribute('aria-pressed', String(dijeda));
};
const putar = (v) => { const p = v.play(); if (p) p.catch(() => {}); };
const pilihCuplikan = () => {
  cuplikan.src = tegak.matches ? 'video/kepala-tegak.mp4' : 'video/kepala.mp4';
  if (!dijeda && tampakKepala) putar(cuplikan);
};
pilihCuplikan();
tegak.addEventListener('change', pilihCuplikan);
tulisJeda();
jeda.addEventListener('click', () => {
  dijeda = !dijeda;
  tulisJeda();
  if (dijeda) cuplikan.pause(); else putar(cuplikan);
});
new IntersectionObserver(([e]) => {
  tampakKepala = e.isIntersecting;
  akar.classList.toggle('lewat', !tampakKepala);
  if (tampakKepala && !dijeda) putar(cuplikan); else cuplikan.pause();
}, { rootMargin: '-60px 0px 0px' }).observe($('.kepala'));

const dialog = $('#trailer');
const film = $('video', dialog);
$('#tonton').addEventListener('click', () => {
  if (!film.src) film.src = 'video/trailer.mp4';
  dialog.showModal();
  cuplikan.pause();
  putar(film);
});
$('.tutup').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => { film.pause(); if (!dijeda && tampakKepala) putar(cuplikan); });

/* ---------- rekaman main di dalam HP ---------- */
const layarHp = $('#hp-layar');
const artikel = $$('.kerja article');
const klip = {};
let klipKini = '';
let kerjaTampak = false;
artikel.forEach((a) => {
  const v = document.createElement('video');
  Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none', poster: `gambar/${a.dataset.klip}.webp`, src: `video/${a.dataset.klip}.mp4` });
  v.setAttribute('aria-label', `Rekaman game: ${$('h3', a).textContent}`);
  layarHp.append(v);
  klip[a.dataset.klip] = v;
});
const gantiKlip = (nama) => {
  if (nama === klipKini) return;
  if (klipKini) { klip[klipKini].pause(); klip[klipKini].classList.remove('kini'); }
  klipKini = nama;
  klip[nama].classList.add('kini');
  artikel.forEach((a) => a.classList.toggle('kini', a.dataset.klip === nama));
  if (kerjaTampak && !diam) putar(klip[nama]);
};
gantiKlip(artikel[0].dataset.klip);
new IntersectionObserver(([e]) => {
  kerjaTampak = e.isIntersecting;
  if (kerjaTampak && !diam) putar(klip[klipKini]); else klip[klipKini].pause();
}).observe(layarHp);
if (diam) $$('video', layarHp).forEach((v) => { v.controls = true; });

/* ---------- papan status ---------- */
const penanda = $$('[data-hari]');
const elHari = $('#hari'), elJam = $('#jam'), elKas = $('#kas');
let kas = 450000, kasTuju = 450000, kasTulis = 450000;
const rupiah = (n) => 'Rp' + String(n).replace(/\B(?=(\d{3})+$)/g, '.');
const status = (tengah) => {
  let kini = penanda[0];
  for (const p of penanda) if (p._atas <= tengah) kini = p;
  if (elJam.textContent !== kini.dataset.jam || elHari.textContent !== kini.dataset.hari) {
    elHari.textContent = kini.dataset.hari;
    elJam.textContent = kini.dataset.jam;
    akar.classList.toggle('larut', kini.dataset.jam === '23.00');
  }
  kasTuju = +kini.dataset.kas;
};

/* ---------- lapisan ---------- */
const jalan = $('.jalan'), rel = $('.rel'), desa = $('.desa'), gunung = $('.gunung'), layangan = $('.layangan'), bendera = $('.bendera'), depan = $('.depan');
const tokoh = $$('.orang img');
const kerja = $('.kerja'), hp = $('.hp'), malam = $('.malam'), latarMalam = $('.malam-latar img'), pulang = $('.pulang'), latarPulang = $('.pulang-latar img');
const kobra = $('.kobra'), gepeng = $('.gepeng');
const rumput = $$('.rumput img');
const lambat = $$('.kepala [data-laju]');
let lebar = 0, tinggi = 0, geser = 0, sisaDesa = 0, sisaGunung = 0;
const atasnya = (e) => e.getBoundingClientRect().top + scrollY;

const ukur = () => {
  lebar = akar.clientWidth;
  tinggi = innerHeight;
  if (!diam) {
    geser = Math.max(0, rel.scrollWidth - lebar);
    jalan.style.height = `${geser + jalan.firstElementChild.offsetHeight}px`;
  }
  sisaDesa = Math.max(0, desa.offsetWidth - lebar);
  sisaGunung = Math.max(0, gunung.offsetWidth - lebar);
  for (const e of [...penanda, jalan, kerja, malam, pulang]) e._atas = atasnya(e);
};

let s = scrollY, dulu = scrollY, langkah = 0;
const letak = (e, x, y, lain = '') => { e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)${lain}`; };

const gambar = (waktu) => {
  const t = waktu / 1000;
  if (s < tinggi * 1.1) {
    for (const e of lambat) letak(e, 0, s * e.dataset.laju);
    rumput.forEach((e, i) => letak(e, Math.sin(t * 1.1 + i * 1.7) * 3, tinggi * 0.05 - s * (0.05 + (i % 3) * 0.05), ` rotate(${(Math.sin(t * 0.9 + i) * 1.6).toFixed(2)}deg)`));
  }
  const dj = s - jalan._atas;
  if (dj > -tinggi && dj < geser + tinggi) {
    const p = geser ? jepit(dj / geser) : 0;
    const x = p * geser;
    letak(rel, -x, 0);
    letak(desa, -sisaDesa * p, 0);
    letak(gunung, -sisaGunung * p * 0.45, 0);
    // Polanya berulang tiap 224 piksel, jadi cukup digeser sejauh itu lalu diulang.
    letak(bendera, -((x * 0.55) % 224), 0);
    letak(depan, -x * 1.45 + lebar * 0.3, 0);
    letak(layangan, -x * 0.1 + Math.sin(t * 0.7) * 14, Math.sin(t * 1.1) * 10 - tinggi * 0.04 * p, ` rotate(${(Math.sin(t * 0.8) * 7).toFixed(2)}deg)`);
    // Boneka kertas: melangkah hanya selama halaman bergerak.
    tokoh.forEach((e, i) => {
      const f = x / 46 + i * 1.3;
      letak(e, 0, -Math.abs(Math.sin(f)) * 16 * langkah, ` rotate(${(Math.sin(f) * 3.2 * langkah).toFixed(2)}deg)`);
    });
  }
  const dk = s - kerja._atas;
  if (dk > -tinggi && dk < kerja.offsetHeight) {
    const m = jepit((dk + tinggi) / tinggi);
    hp.style.transform = lebar > 820 ? `translate3d(0,${((1 - halus(m)) * 90).toFixed(1)}px,0) rotateX(${((1 - m) * 16).toFixed(2)}deg) rotateY(${(-7 + 7 * m + Math.sin(t * 0.5) * 1.2).toFixed(2)}deg)` : '';
  }
  const dm = s - malam._atas, pm = jepit(dm / (malam.offsetHeight - tinggi));
  if (dm > -tinggi && dm < malam.offsetHeight) {
    latarMalam.style.transform = `scale(${(1 + pm * 0.16).toFixed(4)})`;
    const a = halus(jepit((pm - 0.12) / 0.3)), b = halus(jepit((pm - 0.38) / 0.3));
    letak(kobra, (1 - a) * -lebar * 0.75, -Math.abs(Math.sin(a * 11)) * 14 * (1 - a), ` scale(${(1 + pm * 0.07).toFixed(4)})`);
    letak(gepeng, (1 - b) * lebar * 0.75, -Math.abs(Math.sin(b * 13)) * 16 * (1 - b), ` scale(${(1 + pm * 0.1).toFixed(4)})`);
    kobra.firstElementChild.classList.toggle('tampak', pm > 0.4);
    gepeng.firstElementChild.classList.toggle('tampak', pm > 0.7);
  }
  const dp = s - pulang._atas;
  if (dp > -tinggi) letak(latarPulang, 0, dp * 0.13);
};

const pilih = () => {
  const y = scrollY;
  status(y + tinggi * 0.55);
  const garis = lebar > 820 ? tinggi * 0.5 : tinggi * 0.68;
  let kini = artikel[0];
  for (const a of artikel) if (a._atas <= y + garis) kini = a;
  gantiKlip(kini.dataset.klip);
};

const hitungKas = () => {
  if (kas === kasTuju) return;
  kas += (kasTuju - kas) * 0.12;
  if (Math.abs(kas - kasTuju) < 2600) kas = kasTuju;
  const n = Math.round(kas / 5000) * 5000;
  if (n !== kasTulis) {
    kasTulis = n;
    elKas.textContent = rupiah(n);
    elKas.parentElement.classList.toggle('tipis', n <= 60000);
  }
};

let lalu = performance.now();
const bingkai = (waktu) => {
  const d = Math.min(50, waktu - lalu);
  lalu = waktu;
  roda(d);
  const y = scrollY;
  // Lapisannya menyusul pelan, jadi geraknya tetap halus walau gulirannya patah-patah.
  s += (y - s) * (1 - Math.exp(-d / 70));
  if (Math.abs(y - s) < 0.2) s = y;
  const cepat = jepit(Math.abs(s - dulu) / d / 0.5);
  dulu = s;
  langkah += (cepat - langkah) * (1 - Math.exp(-d / 130));
  gambar(waktu);
  hitungKas();
  requestAnimationFrame(bingkai);
};

/* ---------- gulir halus untuk roda tetikus ---------- */
// Layar sentuh dan trackpad sudah halus sendiri, jadi dibiarkan apa adanya.
let tuju = null;
const roda = (d) => {
  if (tuju === null) return;
  const y = scrollY, sisa = tuju - y;
  if (Math.abs(sisa) < 1) { tuju = null; return; }
  const maju = sisa * (1 - Math.exp(-d / 110));
  scrollTo({ top: y + (Math.abs(maju) < 1 ? Math.sign(sisa) : maju), behavior: 'instant' });
};
const gulirKe = (y) => { tuju = jepit(y, 0, akar.scrollHeight - innerHeight); };

if (!diam) {
  akar.classList.add('berlapis');
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.shiftKey || dialog.open) return;
    const bertakik = e.deltaMode === 1 || (Math.abs(e.deltaY) >= 100 && Number.isInteger(e.deltaY) && e.deltaX === 0);
    if (!bertakik) { tuju = null; return; }
    e.preventDefault();
    gulirKe((tuju ?? scrollY) + e.deltaY * (e.deltaMode === 1 ? 36 : 1));
  }, { passive: false });
  for (const n of ['touchstart', 'keydown', 'pointerdown']) addEventListener(n, () => { tuju = null; }, { passive: true });
}
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const ke = $(a.getAttribute('href'));
  if (!ke) return;
  e.preventDefault();
  const y = atasnya(ke) - 48;
  if (diam) scrollTo(0, y); else gulirKe(y);
  ke.tabIndex = -1;
  ke.focus({ preventScroll: true });
}));

ukur();
addEventListener('resize', ukur);
addEventListener('load', ukur);
new ResizeObserver(ukur).observe(document.body);
addEventListener('scroll', pilih, { passive: true });
pilih();
if (diam) setInterval(hitungKas, 40); else requestAnimationFrame(bingkai);
