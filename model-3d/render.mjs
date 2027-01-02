// Merender model Sculta (.glb) menjadi PNG transparan dengan bayangan halus. Cara pakai: lihat BACA-SAYA.md.
// node render.mjs <adegan.json> <folder-glb> <keluaran.png> [jumlah-cahaya]
import { createRequire } from 'node:module';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
const require = createRequire(path.join(process.cwd(), 'x.js')); // three dan puppeteer-core dicari di folder kerja, bukan di repo
const puppeteer = require('puppeteer-core');
const [, , berkas, folderGlb, keluar, N = 220] = process.argv;
const adegan = JSON.parse(fs.readFileSync(berkas)), web = path.resolve(path.dirname(berkas), '../..');
const three = path.join(process.cwd(), 'node_modules/three');
const jenis = { '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url);
  if (u === '/') { s.setHeader('content-type', 'text/html'); return s.end('<script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script>'); }
  const akar = { three, glb: folderGlb, web }[u.split('/')[1]], f = akar && path.join(akar, u.split('/').slice(2).join('/'));
  if (!f || u.includes('..') || !fs.existsSync(f)) { s.statusCode = 404; return s.end(); }
  s.setHeader('content-type', jenis[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(s);
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 900000, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const h = await b.newPage(); h.on('console', m => console.log(m.text())); h.on('pageerror', e => console.log('GALAT', e.message));
await h.goto(`http://127.0.0.1:${server.address().port}/`);
const url = await h.evaluate(async (A, N) => {
  const T = await import('three'), { GLTFLoader } = await import('/three/examples/jsm/loaders/GLTFLoader.js');
  const [W, H] = A.ukuran;
  const r = new T.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true });
  r.setSize(W, H); r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const s = new T.Scene(), dunia = new T.Group(); s.add(dunia);
  dunia.rotation.x = -Math.PI / 2; // koordinat di berkas adegan memakai Z ke atas, sama dengan Sculta
  const rad = d => d * Math.PI / 180;
  const taruh = (o, b) => { o.position.set(...(b.di || [0, 0, 0])); o.rotation.set(...(b.putar || [0, 0, 0]).map(rad), 'ZYX'); o.scale.setScalar(b.skala || 1); dunia.add(o); return o; };
  for (const b of A.model) {
    const g = await new GLTFLoader().loadAsync('/glb/' + b.berkas + '.glb');
    g.scene.rotation.x = Math.PI / 2; // glTF memakai Y ke atas
    const w = new T.Group(); w.add(g.scene); taruh(w, b);
    g.scene.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.material.side = T.DoubleSide; m.material.metalness = 0; m.material.shadowSide = T.DoubleSide; } });
  }
  const font = new FontFace('Montserrat', 'url(/web/fonts/montserrat.woff2)', { weight: '100 900' }); document.fonts.add(await font.load());
  for (const d of A.tempel || []) { // gambar atau teks datar: berdiri menghadap -Y bila putar = [90,0,0]
    let t;
    if (d.gambar) t = await new T.TextureLoader().loadAsync('/web/img/' + d.gambar);
    else {
      const k = document.createElement('canvas'), px = 256 / d.huruf; k.width = d.lebar * px; k.height = d.tinggi * px;
      const c = k.getContext('2d'); c.fillStyle = d.warna; c.font = `${d.tebal || 700} 256px Montserrat`; c.textBaseline = 'middle'; c.textAlign = d.rata || 'center';
      const baris = d.teks.split('\n'); baris.forEach((x, i) => c.fillText(x, d.rata === 'left' ? 0 : k.width / 2, k.height / 2 + (i - (baris.length - 1) / 2) * 256 * 1.35));
      t = new T.CanvasTexture(k);
    }
    if (d.potong) { const [x0, y0, x1, y1] = d.potong; t.offset.set(x0, y0); t.repeat.set(x1 - x0, y1 - y0); } // bagian gambar yang dipakai, 0..1 dari kiri bawah
    t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16;
    const p = new T.Mesh(new T.PlaneGeometry(d.lebar, d.tinggi), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .6, alphaTest: .02, polygonOffset: true, polygonOffsetFactor: -2 }));
    p.receiveShadow = true; taruh(p, d);
  }
  if (A.lantai !== undefined) { const l = new T.Mesh(new T.PlaneGeometry(200, 200), new T.ShadowMaterial({ color: 0x0c4429, opacity: A.gelap || .5 })); l.receiveShadow = true; l.position.z = A.lantai; dunia.add(l); }
  s.updateMatrixWorld(true);
  const kotak = new T.Box3(); dunia.traverse(m => { if (m.isMesh && m.castShadow) kotak.expandByObject(m); });
  const bola = kotak.getBoundingSphere(new T.Sphere()), R = bola.radius;
  // kamera: arah derajat dari depan (minus = dari kiri), tinggi derajat
  const K = A.kamera, pusat = new T.Vector3(K.pusat[0], K.pusat[2], -K.pusat[1]);
  const cam = new T.PerspectiveCamera(K.sudut || 20, W / H, .1, 1000), a = rad(K.arah), e = rad(K.tinggi);
  cam.position.copy(pusat).add(new T.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(K.jarak)); cam.lookAt(pusat);
  const L = new T.DirectionalLight(0xffffff, 1); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); L.shadow.bias = -.0006; L.shadow.normalBias = R * .0025;
  Object.assign(L.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: .1, far: R * 6 }); s.add(L, L.target); L.target.position.copy(bola.center);
  s.add(new T.HemisphereLight(0xffffff, 0xd8ecc8, .55)); // pantulan halus supaya sisi gelap tidak mati
  const o = { type: T.FloatType, samples: 4 }, satu = new T.WebGLRenderTarget(W, H, o), jumlah = new T.WebGLRenderTarget(W, H, { type: T.FloatType });
  const kamQ = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), sq = new T.Scene(); sq.add(quad); quad.frustumCulled = false;
  const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const tambah = new T.ShaderMaterial({ uniforms: { t: { value: satu.texture }, n: { value: 1 / N } }, vertexShader: vs, fragmentShader: 'uniform sampler2D t;uniform float n;varying vec2 v;void main(){gl_FragColor=texture2D(t,v)*n;}', blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor, depthTest: false });
  r.autoClear = false; r.setRenderTarget(jumlah); r.clear();
  const utama = new T.Vector3(...(A.matahari || [-.55, 1.1, .75])).normalize();
  for (let i = 0; i < N; i++) {
    // 45% cahaya matahari yang dilebarkan, sisanya dari seluruh kubah langit
    const u = (i * .7548776662) % 1, v = (i * .5698402909) % 1, mth = i % 20 < 9, d = new T.Vector3();
    const th = v * 2 * Math.PI, z = Math.sqrt(1 - u), q = Math.sqrt(u); d.set(q * Math.cos(th), z, q * Math.sin(th));
    if (mth) d.multiplyScalar(.16).add(utama);
    L.position.copy(bola.center).addScaledVector(d.normalize(), R * 3); L.intensity = mth ? 3.5 : 2.5; L.color.set(mth ? 0xfff4e2 : 0xf2f9ff);
    cam.setViewOffset(W, H, u - .5, v - .5, W, H);
    r.setRenderTarget(satu); r.clear(); r.render(s, cam);
    quad.material = tambah; r.setRenderTarget(jumlah); r.render(sq, kamQ);
  }
  r.setRenderTarget(null); r.clear();
  quad.material = new T.ShaderMaterial({ uniforms: { t: { value: jumlah.texture } }, vertexShader: vs, depthTest: false, blending: T.NoBlending,
    fragmentShader: 'uniform sampler2D t;varying vec2 v;void main(){vec4 c=texture2D(t,v);vec3 k=c.rgb/max(c.a,1e-4)*1.95;k=mix(k,1.-exp(-k*1.9),smoothstep(.6,1.1,max(k.r,max(k.g,k.b))));k=mix(k*12.92,1.055*pow(max(k,0.),vec3(1./2.4))-.055,step(.0031308,k));float al=clamp((c.a-.05)/.95,0.,1.);gl_FragColor=vec4(clamp(k,0.,1.)*al,al);}' });
  r.render(sq, kamQ);
  return r.domElement.toDataURL('image/png');
}, adegan, +N);
fs.writeFileSync(keluar, Buffer.from(url.split(',')[1], 'base64')); await b.close(); server.close();
