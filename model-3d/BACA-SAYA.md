# Model 3D halaman depan

Sumber objek 3D di hero dan bagian alur berobat. Folder ini tidak perlu diunggah ke hosting.

- `*.sculta`: model, dibuat dengan [Sculta](https://github.com/wrong-nebula/sculta) 0.6.0 (lisensi MIT).
- `adegan/*.json`: susunan model, kamera, serta tulisan dan logo yang ditempel. Logo diambil dari `img/logo-tegak-putih.webp`, tidak digambar ulang.
- `render.mjs`: mengubah model menjadi PNG transparan dengan bayangan halus (three.js di Chrome).

## Merender ulang

Jalankan dari folder kerja sementara di luar repo:

```
npm i three puppeteer-core
npx -y sculta-3d@0.6.0 eval --no-strict --scene --out glb/gedung.glb <repo>/model-3d/gedung.sculta   # ulangi untuk tiap .sculta yang dipakai adegan
node <repo>/model-3d/render.mjs <repo>/model-3d/adegan/gedung.json glb gedung.png 260
```

Lalu potong tepi kosongnya dan simpan sebagai webp: lebar 1400 untuk `img/gedung-3d.webp`, 840 untuk `img/langkah-*.webp`.

## Yang perlu dikerjakan di rsimadinah-web-admin kalau tampilan ini dipakai

1. Pindahkan `css/tiga-dimensi.css` ke `src/` dan impor di akhir `src/input.css`, di luar `@layer`. Setelah build, hapus `<link>`-nya dari `index.html`.
2. Buang CSS yang tidak terpakai: `.balok`, `.a1`, `.ambulans`, `.pesan`, `.sirene`, dan semua CSS jadwal (`.dokter`, `.tab-hari`, `.hari-jadwal`, `.catatan-jadwal`).
3. `pasang-jadwal.py` dan tombol simpan di `admin.py` galat (`ValueError`) karena penanda `JADWAL-MULAI` dan `JADWAL-SELESAI` sudah tidak ada. Jangan dipakai sebelum bagian jadwal di admin dilepas.
4. "Foto gedung" di admin sekarang mengganti maket di hero. Foto biasa akan tampil kotak, karena bentuk tetes untuk foto sudah ditimpa.
