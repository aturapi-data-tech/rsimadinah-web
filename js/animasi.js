// Salam menurut jam, jadwal per hari, dan gerak halaman.
(function () {
  var akar = document.documentElement;

  // --- Salam: pagi 04-10, siang 10-15, sore 15-18, malam sisanya ---
  var jam = new Date().getHours();
  document.querySelector('[data-salam]').textContent = 'selamat ' +
    (jam >= 4 && jam < 10 ? 'pagi' : jam >= 10 && jam < 15 ? 'siang' : jam >= 15 && jam < 18 ? 'sore' : 'malam') + '.';

  // --- Jadwal per hari: tab dibuka pada hari ini; tanpa JavaScript semua hari tampil ---
  var daftarTab = document.querySelector('.tab-hari');
  var tab = [].slice.call(document.querySelectorAll('[data-hari]'));
  function bukaHari(t, fokus) {
    tab.forEach(function (x) {
      var pilih = x === t;
      x.setAttribute('aria-selected', String(pilih));
      x.tabIndex = pilih ? 0 : -1;
      document.getElementById('hari-' + x.dataset.hari).hidden = !pilih;
    });
    // Geser deretan tab saja, bukan halamannya, supaya hari terpilih terlihat di layar sempit
    daftarTab.scrollLeft = t.offsetLeft - daftarTab.offsetLeft - (daftarTab.clientWidth - t.offsetWidth) / 2;
    if (fokus) t.focus({ preventScroll: true });
  }
  // Di HP deretan hari menempel di atas: setelah ganti hari, tampilkan jadwalnya dari awal
  function keAwal(t) {
    var p = document.getElementById('hari-' + t.dataset.hari);
    if (p.getBoundingClientRect().top < daftarTab.getBoundingClientRect().bottom - 1) p.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  if (tab.length) {
    daftarTab.hidden = false;
    tab.forEach(function (x) {
      var p = document.getElementById('hari-' + x.dataset.hari);
      p.setAttribute('role', 'tabpanel');
      p.setAttribute('aria-labelledby', x.id);
    });
    var ini = new Date().getDay() || 7;
    bukaHari(tab.filter(function (x) { return +x.dataset.hari === ini; })[0] || tab[0]);
    daftarTab.addEventListener('click', function (e) { if (e.target.dataset.hari) { bukaHari(e.target); keAwal(e.target); } });
    daftarTab.addEventListener('keydown', function (e) {
      var i = tab.indexOf(document.activeElement), n = tab.length;
      var ke = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
      if (ke !== undefined) { e.preventDefault(); bukaHari(tab[ke], true); keAwal(tab[ke]); }
    });
  }

  if (!akar.classList.contains('gerak')) return;

  // --- Hero berlapis dan hiasan yang bergeser mengikuti gulir (jaraknya diatur di src/gerak.css) ---
  var hero = document.querySelector('.hero');
  var hiasan = [].slice.call(document.querySelectorAll('.logogram'));
  var antreLapis = false;
  function lapis() {
    antreLapis = false;
    if (scrollY < hero.offsetHeight + 100) hero.style.setProperty('--g', Math.max(0, scrollY).toFixed(1));
    hiasan.forEach(function (h) {
      var r = h.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      h.style.setProperty('--p', (1 - 2 * r.bottom / (innerHeight + r.height)).toFixed(3));
    });
  }
  addEventListener('scroll', function () { if (!antreLapis) { antreLapis = true; requestAnimationFrame(lapis); } }, { passive: true });
  lapis();

  // --- Isi muncul bergantian saat masuk layar. Yang sudah terlihat saat halaman dibuka tidak disembunyikan. ---
  if ('IntersectionObserver' in window) {
    var isi = '.igd, .judul, .catatan-jadwal, .hari-jadwal li, .poli li, .daftar-ikon li, .bpjs > div, .galeri li, .kutipan, .motto, .tentang-isi h3, .tentang-isi p, .misi li, .kontak li, .peta';
    var pengamat = new IntersectionObserver(function (e) {
      e.filter(function (x) { return x.isIntersecting; }).forEach(function (x, i) {
        var el = x.target;
        pengamat.unobserve(el);
        el.style.setProperty('--tunda', Math.min(i * 0.07, 0.5) + 's');
        el.classList.add('masuk');
        el.classList.remove('nanti');
        setTimeout(function () { el.classList.remove('masuk', 'foto'); el.style.removeProperty('--tunda'); }, 1400);
      });
    }, { rootMargin: '0px 0px -7% 0px' });
    [].forEach.call(document.querySelectorAll(isi), function (el) {
      if (el.getBoundingClientRect().top < innerHeight) return;
      el.classList.add('nanti');
      if (el.matches('.galeri li, .peta, .motto')) el.classList.add('foto');
      pengamat.observe(el);
    });
  }

  // --- Cerita alur berobat: rel bergeser ke samping mengikuti gulir, teks balon diketik ---
  var cerita = document.querySelector('.cerita');
  var lintasan = document.getElementById('lintasan');
  var panggung = lintasan.querySelector('.panggung');
  var rel = lintasan.querySelector('.rel');
  var adegan = [].slice.call(rel.children);
  cerita.classList.add('geser');

  // Teks tetap utuh di halaman untuk pembaca layar; bagian yang belum "diketik" hanya dibuat tak terlihat
  adegan.forEach(function (a) {
    var p = a.querySelector('[data-ketik]');
    a.teks = p.textContent;
    p.innerHTML = '<span></span><span class="belum"></span>';
    p.lastChild.textContent = a.teks;
  });
  function ketik(a) {
    var p = a.querySelector('[data-ketik]'), mulai = performance.now();
    (function langkah(kini) {
      var n = Math.min(a.teks.length, Math.max(0, Math.floor((kini - mulai) / 22)));
      p.firstChild.textContent = a.teks.slice(0, n);
      p.lastChild.textContent = a.teks.slice(n);
      if (n < a.teks.length) requestAnimationFrame(langkah);
    })(mulai);
  }

  var antre = false;
  function geser() {
    antre = false;
    var r = lintasan.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    var maju = Math.max(0, Math.min(1, (panggung.offsetTop) / Math.max(1, r.height - panggung.offsetHeight)));
    rel.style.transform = 'translateX(' + (-maju * (adegan.length * adegan[0].offsetWidth - document.documentElement.clientWidth)).toFixed(1) + 'px)';
    panggung.style.setProperty('--maju', maju.toFixed(4));
    if (r.top > innerHeight * 0.55) return;
    adegan.forEach(function (a) {
      if (a.classList.contains('tampil')) return;
      var k = a.getBoundingClientRect();
      if (k.left < innerWidth * 0.55 && k.right > 0) { a.classList.add('tampil'); ketik(a); }
    });
  }
  function minta() { if (!antre) { antre = true; requestAnimationFrame(geser); } }
  addEventListener('scroll', minta, { passive: true });
  addEventListener('resize', minta);
  geser();
})();

/* Peta dimuat saat bagian kontak hampir terlihat, supaya hemat kuota dan sudah siap saat pengunjung sampai. */
(function () {
  var peta = document.querySelector('.peta iframe[data-src]');
  if (!peta) return;
  function muat() { peta.src = peta.getAttribute('data-src'); }
  if (!('IntersectionObserver' in window)) return muat();
  new IntersectionObserver(function (e, pengamat) {
    if (!e.some(function (x) { return x.isIntersecting; })) return;
    pengamat.disconnect();
    muat();
  }, { rootMargin: '600px' }).observe(peta);
})();
