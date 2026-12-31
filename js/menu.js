// Menu mobile: buka/tutup lewat tombol, Escape, klik tautan, atau klik di luar menu.
(function () {
  var tombol = document.getElementById('tombol-menu');
  var menu = document.getElementById('menu');
  if (!tombol || !menu) return;

  function atur(buka) {
    menu.classList.toggle('terbuka', buka);
    tombol.setAttribute('aria-expanded', String(buka));
    tombol.querySelector('span').textContent = buka ? 'Tutup' : 'Menu';
  }
  function terbuka() {
    return menu.classList.contains('terbuka');
  }

  tombol.addEventListener('click', function () { atur(!terbuka()); });
  menu.addEventListener('click', function (e) {
    if (e.target.closest('a[href]')) atur(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && terbuka()) {
      atur(false);
      tombol.focus();
    }
  });
  document.addEventListener('click', function (e) {
    if (terbuka() && !e.target.closest('header')) atur(false);
  });
  // Fokus keluar dari header (Tab melewati tautan terakhir): tutup menu.
  document.addEventListener('focusin', function (e) {
    if (terbuka() && !e.target.closest('header')) atur(false);
  });
})();
