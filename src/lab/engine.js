import * as THREE from 'three';

/**
 * Mesin 3D Lab Informatika VII.
 * createLab(canvas, container) -> { show(id), setAuto(bool), reset(), dispose() }
 */
export function createLab(cv, view, { onReady } = {}) {
  const T = THREE;
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  R.outputEncoding = T.sRGBEncoding;
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.0;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  const MAXANI = R.capabilities.getMaxAnisotropy();

  // ---------- studio ----------
  const S = new T.Scene();
  S.background = new T.Color(0x0e1012);
  S.fog = new T.Fog(0x0e1012, 18, 40);
  const pm = new T.PMREMGenerator(R);
  const es = new T.Scene();
  es.add(new T.Mesh(new T.BoxGeometry(24, 12, 24), new T.MeshBasicMaterial({ color: 0x1b1e22, side: T.BackSide })));
  function softbox(w, h, x, y, z, i, rx, ry) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i), side: T.DoubleSide }));
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0); es.add(m);
  }
  softbox(10, 4, 0, 5.8, 0, 5, Math.PI / 2, 0);
  softbox(5, 7, -11.8, 2, 1, 2.6, 0, Math.PI / 2);
  softbox(4, 6, 11.8, 1.5, -2, 1.3, 0, -Math.PI / 2);
  softbox(14, 1.5, 0, 1, -11.8, 1.6, 0, 0);
  softbox(6, 1, 0, .8, 11.8, .8, 0, Math.PI);
  S.environment = pm.fromScene(es, 0.035).texture;

  const key = new T.DirectionalLight(0xfff4ea, 2.0);
  key.position.set(5, 9, 6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
  S.add(key); S.add(key.target);
  const rim = new T.DirectionalLight(0xa8c8ff, 0.9); rim.position.set(-7, 5, -6); S.add(rim);
  S.add(new T.HemisphereLight(0xdfe8ff, 0x16181b, 0.3));
  const floor = new T.Mesh(new T.CircleGeometry(30, 96), new T.MeshStandardMaterial({ color: 0x15171a, roughness: 0.62, metalness: 0 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);

  const cam = new T.PerspectiveCamera(35, 1, 0.05, 200);

  // ---------- helpers ----------
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mat = (c, m = 0, r = .5, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, metalness: m, roughness: r }, o));
  function M(g, m, p, cast = true) {
    const x = new T.Mesh(g, m);
    if (p) x.position.set(p[0], p[1], p[2]);
    x.castShadow = cast; x.receiveShadow = true; return x;
  }
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const cyl = (r1, r2, h, s = 32) => new T.CylinderGeometry(r1, r2, h, s);
  function rbox(w, h, d, r) {
    r = Math.max(0.004, Math.min(r, w / 2 - 0.002, d / 2 - 0.002, h / 2 - 0.002));
    const b = r * 0.4, W = w - 2 * b, D = d - 2 * b, rr = Math.max(r - b, 0.002), x = -W / 2, y = -D / 2;
    const s = new T.Shape();
    s.moveTo(x + rr, y); s.lineTo(x + W - rr, y); s.quadraticCurveTo(x + W, y, x + W, y + rr);
    s.lineTo(x + W, y + D - rr); s.quadraticCurveTo(x + W, y + D, x + W - rr, y + D);
    s.lineTo(x + rr, y + D); s.quadraticCurveTo(x, y + D, x, y + D - rr);
    s.lineTo(x, y + rr); s.quadraticCurveTo(x, y, x + rr, y);
    const dep = Math.max(h - 2 * b, 0.001);
    const g = new T.ExtrudeGeometry(s, { depth: dep, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 8 });
    g.rotateX(-Math.PI / 2); g.translate(0, -dep / 2, 0); g.computeVertexNormals();
    return g;
  }
  function ctex(w, h, f) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    f(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = MAXANI; return t;
  }
  function decal(w, h, tex, p, o = {}) {
    const m = M(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial(Object.assign({ map: tex, transparent: true, roughness: .5, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 }, o)), p, false);
    m.rotation.x = -Math.PI / 2; return m;
  }
  function pcbTex(base, trace, W = 1024, H = 1024) {
    return ctex(W, H, (g) => {
      g.fillStyle = base; g.fillRect(0, 0, W, H);
      g.strokeStyle = trace; g.lineWidth = 2.5;
      for (let i = 0; i < 170; i++) {
        let x = rnd() * W, y = rnd() * H; g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 4; k++) { if (rnd() < .5) x += (rnd() - .5) * 280; else y += (rnd() - .5) * 280; g.lineTo(x, y); }
        g.stroke();
      }
      g.fillStyle = 'rgba(214,186,110,.55)';
      for (let i = 0; i < 320; i++) { g.beginPath(); g.arc(rnd() * W, rnd() * H, 1.5 + rnd() * 2.5, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.35)'; g.font = '18px Arial';
      for (let i = 0; i < 26; i++) g.fillText(['C', 'R', 'U', 'L', 'Q'][i % 5] + Math.floor(rnd() * 90 + 10), rnd() * W, rnd() * H);
    });
  }
  function textTex(lines, W, H, color, bg) {
    return ctex(W, H, (g) => {
      if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); } else g.clearRect(0, 0, W, H);
      g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
      lines.forEach(([t, size, y, weight]) => { g.font = `${weight || 600} ${size}px Inter, Arial, sans-serif`; g.fillText(t, W / 2, H * y); });
    });
  }
  const GOLD = mat(0xf0c46a, 1, .22), STEEL = mat(0xd9dde1, 1, .3), ALU = mat(0xc7ccd1, .9, .42);
  const BLACK = mat(0x121315, .2, .45), CHIP = mat(0x1a1b1e, .1, .38), PLAST = mat(0x23262a, 0, .55);

  // ---------- KOMPUTER ----------
  function mkCPU() {
    const g = new T.Group();
    g.add(M(box(4, .13, 4), mat(0xffffff, 0, .45, { map: pcbTex('#1d5a36', 'rgba(110,200,140,.22)', 512, 512) }), [0, .065, 0]));
    for (let i = 0; i < 9; i++) g.add(M(box(.14, .05, .07), mat(0x9b8f78, .4, .35), [-1.5 + i * .37, .155, -1.82]));
    for (let i = 0; i < 9; i++) g.add(M(box(.14, .05, .07), mat(0x9b8f78, .4, .35), [-1.5 + i * .37, .155, 1.82]));
    g.add(M(rbox(3.1, .34, 3.1, .22), mat(0xdfe2e5, 1, .24), [0, .13 + .17, 0]));
    g.add(M(rbox(3.4, .06, 3.4, .25), mat(0xcfd3d7, 1, .3), [0, .16, 0]));
    g.add(decal(2.7, 2.7, textTex([['PROCESSOR', 52, .42, 700], ['8 CORE · 4.2 GHz', 34, .54, 500], ['MADE FOR LEARNING', 26, .63, 500]], 512, 512, 'rgba(70,74,80,.75)'), [0, .472, 0], { metalness: 1, roughness: .3, color: 0xe6e8ea }));
    const tri = new T.Shape(); tri.moveTo(0, 0); tri.lineTo(.35, 0); tri.lineTo(0, .35); tri.lineTo(0, 0);
    const tm = M(new T.ShapeGeometry(tri), GOLD, [-1.95, .135, 1.95], false); tm.rotation.x = -Math.PI / 2; g.add(tm);
    return { g };
  }
  function boardShape(L, H, notchX, notchW, notchH) {
    const s = new T.Shape();
    s.moveTo(-L / 2, 0); s.lineTo(notchX - notchW / 2, 0); s.lineTo(notchX - notchW / 2, notchH); s.lineTo(notchX + notchW / 2, notchH);
    s.lineTo(notchX + notchW / 2, 0); s.lineTo(L / 2, 0); s.lineTo(L / 2, H); s.lineTo(-L / 2, H); s.lineTo(-L / 2, 0);
    return s;
  }
  function mkRAM() {
    const g = new T.Group(), L = 6.6, H = 1.6, t = .07;
    const tex = pcbTex('#1b5733', 'rgba(110,200,140,.2)', 1024, 256);
    tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(1 / L, 1 / H); tex.offset.set(.5, 0);
    const geo = new T.ExtrudeGeometry(boardShape(L, H, .5, .12, .3), { depth: t, bevelEnabled: false }); geo.translate(0, 0, -t / 2);
    g.add(M(geo, mat(0xffffff, 0, .45, { map: tex })));
    for (let i = 0; i < 72; i++) {
      const x = -L / 2 + .14 + i * ((L - .28) / 71); if (Math.abs(x - .5) < .1) continue;
      g.add(M(box(.058, .26, t + .014), GOLD, [x, .15, 0], false));
    }
    for (const side of [1, -1]) for (let i = 0; i < 8; i++) {
      const x = -2.85 + i * .73 + (i > 3 ? .12 : 0);
      g.add(M(box(.6, .44, .06), CHIP, [x, .95, side * (t / 2 + .03)]));
    }
    const st = decal(1.5, .32, textTex([['DDR4 · 16GB · 3200 MHz', 30, .5, 600]], 512, 110, '#222', '#f2f2ee'), [-1.2, 1.42, t / 2 + .002], { roughness: .7 });
    st.rotation.x = 0; g.add(st);
    g.add(M(box(.5, .3, .06), CHIP, [2.75, 1.25, t / 2 + .03]));
    g.rotation.x = -0.18;
    return { g };
  }
  function mkSSD() {
    const g = new T.Group(), L = 6.4, W = 1.76, t = .07;
    g.add(M(box(L, t, W), mat(0xffffff, 0, .45, { map: pcbTex('#152019', 'rgba(120,170,140,.18)', 1024, 300) }), [0, t / 2, 0]));
    for (let i = 0; i < 30; i++) { const z = -W / 2 + .12 + i * ((W - .24) / 29); if (Math.abs(z - .3) < .07) continue; g.add(M(box(.34, t + .01, .035), GOLD, [-L / 2 + .17, t / 2, z], false)); }
    g.add(M(box(1.0, .12, 1.0), CHIP, [-2.0, t + .06, 0]));
    g.add(M(box(1.3, .14, 1.3), CHIP, [-.3, t + .07, 0]));
    g.add(M(box(1.3, .14, 1.3), CHIP, [1.3, t + .07, 0]));
    g.add(M(box(.5, .1, .5), CHIP, [2.6, t + .05, .4]));
    g.add(decal(4.6, 1.5, textTex([['NVMe M.2 SSD', 60, .38, 700], ['1 TB · PCIe 4.0', 40, .62, 500]], 1024, 330, '#e8eef6', 'rgba(18,38,70,.96)'), [.4, t + .15, 0], { roughness: .55 }));
    const hole = M(new T.TorusGeometry(.17, .05, 12, 24), GOLD, [L / 2 - .05, t / 2 + .01, 0], false); hole.rotation.x = Math.PI / 2; g.add(hole);
    return { g };
  }
  function mkHDD() {
    const g = new T.Group(), body = mat(0xbfc5cb, .85, .5);
    g.add(M(rbox(4.0, .2, 5.8, .3), body, [0, .1, 0]));
    g.add(M(box(4.0, .7, .16), body, [0, .55, -2.82])); g.add(M(box(4.0, .7, .16), body, [0, .55, 2.82]));
    g.add(M(box(.16, .7, 5.8), body, [-1.92, .55, 0])); g.add(M(box(.16, .7, 5.8), body, [1.92, .55, 0]));
    const plat = M(cyl(1.72, 1.72, .06, 96), mat(0xe7ebef, 1, .07), [-.1, .42, -.75]); g.add(plat);
    const rings = ctex(512, 512, (c) => { c.clearRect(0, 0, 512, 512); for (let r = 40; r < 256; r += 3) { c.strokeStyle = `rgba(255,255,255,${.03 + rnd() * .07})`; c.beginPath(); c.arc(256, 256, r, 0, 7); c.stroke(); } c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(250, 30, 12, 200); });
    const pd = decal(3.44, 3.44, rings, [0, .032, 0], { metalness: 1, roughness: .1, opacity: .8 }); plat.add(pd);
    g.add(M(cyl(.48, .48, .16, 48), STEEL, [-.1, .5, -.75]));
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(M(cyl(.05, .05, .05, 12), mat(0x777c82, 1, .35), [-.1 + Math.cos(a) * .33, .6, -.75 + Math.sin(a) * .33])); }
    const piv = new T.Group(); piv.position.set(1.25, .5, 1.75); g.add(piv);
    piv.add(M(cyl(.34, .34, .3, 32), STEEL, [0, 0, 0]));
    const arm = M(box(.3, .06, 2.7), mat(0xa9b0b7, 1, .3), [0, .14, -1.35]); piv.add(arm);
    piv.add(M(box(.14, .08, .3), CHIP, [0, .12, -2.75]));
    piv.rotation.y = .62;
    g.add(M(rbox(1.4, .14, 1.1, .2), mat(0x2b2f35, .6, .4), [1.0, .28, 2.15]));
    for (const [x, z] of [[-1.92, -2.82], [1.92, -2.82], [-1.92, 2.82], [1.92, 2.82], [-1.92, 0], [1.92, 0]]) g.add(M(cyl(.08, .08, .04, 16), mat(0x8a9097, 1, .35), [x, .92, z]));
    g.add(M(box(1.6, .3, .2), BLACK, [-.8, .3, 3.0])); g.add(M(box(.7, .3, .2), BLACK, [.6, .3, 3.0]));
    return { g, tick: (t) => { plat.rotation.y = t * 6; piv.rotation.y = .62 + Math.sin(t * 2.1) * .18; } };
  }
  function fanBlades(r) {
    const f = new T.Group();
    f.add(M(cyl(r * .3, r * .3, .14, 40), mat(0x16181b, .3, .35)));
    f.add(decal(r * .5, r * .5, textTex([['GPU', 60, .5, 700]], 256, 256, '#cfd5db'), [0, .072, 0]));
    for (let i = 0; i < 11; i++) {
      const b = new T.Group(); b.rotation.y = i / 11 * Math.PI * 2;
      const bl = M(rbox(r * .7, .02, r * .3, .06), mat(0x1c1f23, .1, .5), [r * .62, 0, 0]); bl.rotation.x = .4; b.add(bl); f.add(b);
    }
    return f;
  }
  function mkGPU() {
    const g = new T.Group(); const fans = [];
    g.add(M(box(6.4, .08, 2.6), mat(0xffffff, 0, .45, { map: pcbTex('#13171b', 'rgba(150,170,190,.15)', 1024, 400) }), [0, .3, 0]));
    for (let i = 0; i < 40; i++) g.add(M(box(.05, .26, 1.0), GOLD, [-2.3 + i * .06, .3, 1.75], false));
    g.add(M(box(2.6, .08, .5), mat(0x13171b, 0, .45), [-1.2, .3, 1.55]));
    g.add(M(rbox(6.6, .1, 2.7, .2), mat(0x222529, .9, .4), [0, .2, 0]));
    for (let i = 0; i < 46; i++) g.add(M(box(.035, .42, 2.3), mat(0xb9c0c7, 1, .35), [-3.0 + i * .13, .55, 0]));
    const sh = M(rbox(6.8, .32, 2.8, .25), mat(0x2a2d32, .75, .38), [0, .92, 0]); g.add(sh);
    g.add(M(box(6.4, .02, .05), mat(0x3fd6b0, 0, .4, { emissive: 0x3fd6b0, emissiveIntensity: 1.4 }), [0, .82, 1.41], false));
    for (const x of [-1.65, 1.65]) {
      g.add(M(new T.TorusGeometry(1.1, .06, 12, 64), mat(0xc9ced3, 1, .25), [x, 1.09, 0]).rotateX(Math.PI / 2));
      g.add(M(cyl(1.1, 1.1, .02, 64), mat(0x0c0d0f, .2, .6), [x, 1.06, 0], false));
      const f = fanBlades(1.05); f.position.set(x, 1.12, 0); g.add(f); fans.push(f);
    }
    const br = M(box(.06, 1.2, 2.9), STEEL, [-3.45, .65, 0]); g.add(br);
    for (let i = 0; i < 4; i++) g.add(M(box(.08, .22, .45), BLACK, [-3.5, .5 + (i % 2) * .4, -.8 + Math.floor(i / 2) * 1.0]));
    return { g, tick: (t) => fans.forEach((f, i) => f.rotation.y = -t * (7 + i)) };
  }
  function mkMobo() {
    const g = new T.Group(), W = 6.1, D = 4.9, h = .08, y0 = h;
    g.add(M(box(W, h, D), mat(0xffffff, 0, .5, { map: pcbTex('#1b2026', 'rgba(140,160,180,.16)') }), [0, h / 2, 0]));
    const sx = -.55, sz = -.8;
    g.add(M(rbox(1.35, .1, 1.35, .08), STEEL, [sx, y0 + .05, sz]));
    g.add(M(box(1.12, .02, 1.12), mat(0x111214, .2, .5), [sx, y0 + .105, sz], false));
    g.add(decal(1.05, 1.05, ctex(256, 256, (c) => { c.fillStyle = '#121315'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#b48d3c'; for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) c.fillRect(6 + i * 7.8, 6 + j * 7.8, 2.5, 2.5); }), [sx, y0 + .117, sz]));
    g.add(M(cyl(.025, .025, 1.4, 8), STEEL, [sx + .74, y0 + .14, sz]).rotateX(Math.PI / 2));
    g.add(M(rbox(2.4, .5, .5, .06), mat(0x5a6068, .9, .4), [-.55, y0 + .25, -2.1]));
    g.add(M(rbox(.5, .5, 2.0, .06), mat(0x5a6068, .9, .4), [-1.95, y0 + .25, -.85]));
    g.add(M(rbox(.62, .72, 2.1, .08), mat(0x24282d, .6, .4), [-2.68, y0 + .36, -1.25]));
    g.add(M(box(.02, .5, 1.6), mat(0x3fd6b0, 0, .4, { emissive: 0x3fd6b0, emissiveIntensity: 1.2 }), [-2.36, y0 + .38, -1.25], false));
    [1.0, 1.24, 1.48, 1.72].forEach((x, i) => {
      g.add(M(box(.14, .17, 2.6), i % 2 ? mat(0x111214, .1, .5) : mat(0x6e757d, .3, .45), [x, y0 + .085, -.7]));
      g.add(M(box(.15, .2, .18), mat(0xe9ecee, 0, .5), [x, y0 + .1, -2.06])); g.add(M(box(.15, .2, .18), mat(0xe9ecee, 0, .5), [x, y0 + .1, .66]));
    });
    g.add(M(box(3.4, .17, .16), STEEL, [-.85, y0 + .085, .85]));
    g.add(M(box(3.4, .17, .16), mat(0x111214, .1, .5), [-.85, y0 + .085, 1.95]));
    g.add(M(box(.9, .17, .16), mat(0x111214, .1, .5), [-1.9, y0 + .085, 2.3]));
    g.add(M(rbox(2.6, .1, .55, .05), mat(0x4f555d, .9, .38), [-.85, y0 + .05, 1.4]));
    g.add(M(rbox(1.1, .22, 1.1, .1), mat(0x4f555d, .9, .35), [1.55, y0 + .11, 1.65]));
    g.add(decal(.8, .8, textTex([['B', 120, .5, 700]], 256, 256, 'rgba(63,214,176,.9)'), [1.55, y0 + .225, 1.65]));
    g.add(M(box(.26, .32, 1.2), BLACK, [2.82, y0 + .16, -.4]));
    g.add(M(box(.5, .3, .26), BLACK, [-2.2, y0 + .15, -2.3]));
    for (let i = 0; i < 4; i++) g.add(M(box(.22, .2, .28), BLACK, [2.85, y0 + .1, 1.0 + i * .34]));
    g.add(M(cyl(.22, .22, .05, 32), STEEL, [.6, y0 + .025, 2.1]));
    for (let i = 0; i < 10; i++) g.add(M(cyl(.06, .06, .2, 16), mat(0x26292d, .6, .3), [-1.35 + (i % 5) * .2, y0 + .1, .1 + Math.floor(i / 5) * .2]));
    for (const [x, z] of [[-2.85, -2.25], [2.85, -2.25], [-2.85, 2.25], [2.85, 2.25], [.8, -2.25], [.8, .3]]) g.add(M(cyl(.09, .09, .01, 20), STEEL, [x, y0 + .006, z], false));
    return { g };
  }
  function mkAll() {
    const g = new T.Group(), ticks = [];
    [[mkMobo, -4.2, -2.6, .62], [mkGPU, 2.8, -2.4, .6], [mkHDD, 6.8, 1.9, .5], [mkCPU, -5.4, 2.8, .52], [mkRAM, -1.8, 2.5, .45], [mkSSD, 2.3, 2.6, .5]].forEach(([f, x, z, s]) => {
      const o = f(); o.g.scale.setScalar(s); o.g.position.set(x, 0, z); g.add(o.g); if (o.tick) ticks.push(o.tick);
    });
    return { g, tick: (t, dt) => ticks.forEach(k => k(t, dt)) };
  }

  // ---------- JARINGAN ----------
  const leds = [];
  function led(color, p, size = [.06, .04, .02]) {
    const m = mat(color, 0, .3, { emissive: color, emissiveIntensity: 2 });
    leds.push({ m, ph: rnd() * 6, sp: 2 + rnd() * 6 });
    return M(box(...size), m, p, false);
  }
  function mkRouter() {
    const g = new T.Group();
    g.add(M(rbox(2.6, .42, 1.7, .28), mat(0x16181b, .15, .38), [0, .25, 0]));
    g.add(decal(2.0, 1.1, ctex(512, 280, (c) => { c.clearRect(0, 0, 512, 280); c.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 14; i++) c.fillRect(30, 20 + i * 18, 452, 7); }), [0, .462, -.1]));
    for (let i = 0; i < 6; i++) g.add(led(0x3fd6b0, [-.7 + i * .28, .3, .86]));
    for (let i = 0; i < 4; i++) {
      const a = new T.Group(); a.position.set(-1.0 + i * .66, .45, -.78); a.rotation.z = (i - 1.5) * .12; a.rotation.x = -.08;
      a.add(M(cyl(.09, .09, .16, 16), mat(0x1d2024, .2, .4), [0, .02, 0]));
      a.add(M(rbox(.18, 1.6, .07, .03), mat(0x1a1c20, .1, .45), [0, .85, 0]));
      g.add(a);
    }
    for (let i = 0; i < 4; i++) g.add(M(box(.24, .16, .12), mat(0x0a0b0c, 0, .6), [-.7 + i * .3, .24, -.86]));
    g.add(M(box(.24, .16, .12), mat(0x2b5dae, .1, .5), [.6, .24, -.86]));
    return { g };
  }
  function mkSwitch() {
    const g = new T.Group();
    g.add(M(rbox(3.6, .34, 1.5, .05), mat(0x4a5058, .85, .42), [0, .17, 0]));
    g.add(decal(.9, .2, textTex([['SWITCH 16-PORT', 40, .5, 700]], 400, 90, 'rgba(230,235,240,.85)'), [-1.25, .342, .5]));
    for (let i = 0; i < 16; i++) {
      const x = -.95 + (i % 8) * .32, y = .11 + Math.floor(i / 8) * .13;
      g.add(M(box(.22, .1, .04), mat(0x0a0b0c, 0, .7), [x + .4, y, .74], false));
      g.add(led(i % 3 ? 0x49e07a : 0xf2b33a, [x + .32, y + .06, .755], [.03, .02, .01]));
    }
    g.add(led(0x49e07a, [-1.6, .2, .755], [.06, .04, .01]));
    return { g };
  }
  const screenTex = ctex(512, 320, (c) => {
    const gr = c.createLinearGradient(0, 0, 512, 320); gr.addColorStop(0, '#1d4e89'); gr.addColorStop(1, '#3fd6b0');
    c.fillStyle = gr; c.fillRect(0, 0, 512, 320);
    c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(60, 50, 250, 160); c.fillStyle = '#1d4e89'; c.fillRect(60, 50, 250, 18);
    c.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 6; i++) c.fillRect(75, 85 + i * 18, 160 + (i % 3) * 25, 7);
    c.fillStyle = 'rgba(15,17,19,.85)'; c.fillRect(0, 296, 512, 24);
  });
  function mkPC() {
    const g = new T.Group();
    g.add(M(rbox(1.7, 1.08, .08, .04), mat(0x141518, .3, .4), [0, 1.05, 0]));
    const sc = M(new T.PlaneGeometry(1.6, .96), mat(0xffffff, 0, .18, { map: screenTex, emissive: 0xffffff, emissiveMap: screenTex, emissiveIntensity: .75 }), [0, 1.06, .042], false); g.add(sc);
    g.add(M(rbox(.14, .52, .08, .03), mat(0x8d949b, .9, .35), [0, .35, -.1]));
    g.add(M(rbox(.7, .04, .45, .1), mat(0x8d949b, .9, .35), [0, .02, -.05]));
    g.add(M(rbox(1.2, .05, .38, .05), mat(0x202226, .2, .5), [0, .025, .5]));
    return g;
  }
  function cable(a, b, color, lift = 0) {
    const mid = a.clone().lerp(b, .5); mid.y = lift || .03;
    const pts = lift ? [a, mid, b] : [a, a.clone().lerp(b, .25).setY(.03), a.clone().lerp(b, .75).setY(.03), b];
    const cu = new T.CatmullRomCurve3(pts);
    return { mesh: M(new T.TubeGeometry(cu, 48, .028, 8, false), mat(color, 0, .45)), cu };
  }
  function packetSys(g, paths, color = 0x7ff5d8) {
    const ps = [];
    const pm2 = mat(color, 0, .2, { emissive: color, emissiveIntensity: 3 });
    paths.forEach((p, i) => { for (let k = 0; k < 2; k++) { const s = M(new T.SphereGeometry(.07, 16, 12), pm2, null, false); g.add(s); ps.push({ s, p, o: (i * .37 + k * .5) % 1 }); } });
    return (t) => ps.forEach(q => { const u = (t * .25 + q.o) % 1; const pt = q.p.cu.getPointAt(q.p.rev ? 1 - u : u); q.s.position.set(pt.x, pt.y + .05, pt.z); });
  }
  function placePCs(g, n, rad, faceOut = true) {
    const pos = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + Math.PI / n;
      const p = new T.Vector3(Math.sin(a) * rad, 0, Math.cos(a) * rad);
      const pc = mkPC(); pc.position.copy(p); pc.rotation.y = faceOut ? a : a + Math.PI; pc.scale.setScalar(.85); g.add(pc); pos.push(p);
    }
    return pos;
  }
  function mkStar() {
    const g = new T.Group(); const sw = mkSwitch().g; sw.scale.setScalar(.8); g.add(sw);
    const pos = placePCs(g, 6, 3.6), paths = [];
    pos.forEach((p, i) => { const c = cable(new T.Vector3((i - 2.5) * .25, .05, .55), p.clone().setY(.05).multiplyScalar(.92), 0x2f7fd8); g.add(c.mesh); c.rev = i % 2 === 0; paths.push(c); });
    return { g, tick: packetSys(g, paths) };
  }
  function mkBus() {
    const g = new T.Group(), paths = [];
    const bb = cable(new T.Vector3(-5, .05, 0), new T.Vector3(5, .05, 0), 0xd9a441); g.add(bb.mesh); paths.push(bb);
    for (const x of [-5.05, 5.05]) g.add(M(cyl(.09, .09, .22, 16), mat(0x2b2f35, .7, .3), [x, .05, 0]).rotateZ(Math.PI / 2));
    for (let i = 0; i < 6; i++) {
      const x = -3.75 + (i % 3) * 3.75 + (i < 3 ? 0 : 1.2) - .6, z = i < 3 ? 1.9 : -1.9;
      const pc = mkPC(); pc.position.set(x, 0, z); pc.rotation.y = z > 0 ? 0 : Math.PI; pc.scale.setScalar(.85); g.add(pc);
      const c = cable(new T.Vector3(x, .05, z * .85), new T.Vector3(x, .05, 0), 0x2f7fd8); g.add(c.mesh); g.add(M(cyl(.07, .07, .14, 12), mat(0x2b2f35, .7, .3), [x, .05, 0]));
    }
    return { g, tick: packetSys(g, paths, 0xffd27a) };
  }
  function mkRing() {
    const g = new T.Group(); const pos = placePCs(g, 6, 3.4), paths = [];
    pos.forEach((p, i) => { const q = pos[(i + 1) % pos.length]; const c = cable(p.clone().setY(.05).multiplyScalar(.93), q.clone().setY(.05).multiplyScalar(.93), 0x2f7fd8); g.add(c.mesh); paths.push(c); });
    return { g, tick: packetSys(g, paths) };
  }
  function mkMesh() {
    const g = new T.Group(); const pos = placePCs(g, 5, 3.4), paths = [];
    for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
      const c = cable(pos[i].clone().setY(.05).multiplyScalar(.92), pos[j].clone().setY(.05).multiplyScalar(.92), 0x2f7fd8, .5 + (j - i) * .12); g.add(c.mesh); c.rev = (i + j) % 2 === 1; paths.push(c);
    }
    return { g, tick: packetSys(g, paths) };
  }
  function mkHome() {
    const g = new T.Group(); const r = mkRouter().g; r.position.set(0, 0, -.5); g.add(r);
    const pos = placePCs(g, 4, 3.4), paths = [];
    pos.forEach((p) => { const c = cable(new T.Vector3(0, 1.6, -.5), p.clone().setY(1.0), 0x7ff5d8, 2.4); c.mesh.material = mat(0x7ff5d8, 0, .3, { transparent: true, opacity: .12 }); c.mesh.castShadow = false; g.add(c.mesh); paths.push(c); });
    return { g, tick: packetSys(g, paths) };
  }

  // ---------- BERPIKIR KOMPUTASIONAL ----------
  const HUES = [0x3fd6b0, 0x2f7fd8, 0xf2b33a];
  function mkDekomposisi() {
    const g = new T.Group(), cubes = [], cg = rbox(.62, .62, .62, .1);
    for (let x = -1; x <= 1; x++) for (let y = 0; y < 3; y++) for (let z = -1; z <= 1; z++) {
      const m = M(cg, mat(HUES[y], .1, .32)); g.add(m); cubes.push({ m, v: new T.Vector3(x, y, z) });
    }
    return {
      g, tick: (t) => {
        const k = .5 - .5 * Math.cos(t * .9), s = .64 + k * .62;
        cubes.forEach(c => c.m.position.set(c.v.x * s, .31 + c.v.y * s, c.v.z * s));
      }
    };
  }
  function mkPola() {
    const g = new T.Group(); const cubeG = rbox(.7, .7, .7, .12), sph = new T.SphereGeometry(.38, 48, 32);
    const red = mat(0xe0533d, .1, .3), blue = mat(0x2f7fd8, .1, .25);
    const seq = ['c', 's', 's', 'c', 's', 's', 'c', 's', '?'];
    let ghost;
    seq.forEach((k, i) => {
      const x = (i - 4) * 1.0;
      g.add(M(cyl(.45, .5, .12, 48), mat(0x2a2e33, .6, .4), [x, .06, 0]));
      if (k === 'c') g.add(M(cubeG, red, [x, .47, 0]));
      else if (k === 's') g.add(M(sph, blue, [x, .5, 0]));
      else { ghost = M(sph, mat(0x2f7fd8, .1, .25, { transparent: true, opacity: .3 }), [x, .5, 0]); g.add(ghost); g.add(M(new T.SphereGeometry(.4, 16, 12), new T.MeshBasicMaterial({ color: 0x7ff5d8, wireframe: true, transparent: true, opacity: .35 }), [x, .5, 0], false)); }
    });
    return { g, tick: (t) => { const k = .5 + .5 * Math.sin(t * 2); ghost.material.opacity = .15 + .85 * k * k; ghost.position.y = .5 + Math.sin(t * 2) * .06; } };
  }
  const ROADS = [[-2, 0, 4.4, .36], [0, -2, .36, 4.4], [0, 1.25, 4.4, .3], [1.25, 0, .3, 4.4]];
  function mkAbstraksi() {
    const g = new T.Group(), city = new T.Group(), map = new T.Group();
    city.position.x = -2.7; map.position.x = 2.7; g.add(city, map);
    city.add(M(rbox(4.6, .16, 4.6, .12), mat(0x5d7a4e, 0, .8), [0, .08, 0]));
    ROADS.forEach(([x, z, w, d]) => city.add(M(box(w, .02, d), mat(0x3a3d42, 0, .7), [x === -2 ? 0 : x, .17, z === -2 ? 0 : z], false)));
    const win = ctex(128, 256, (c) => { c.fillStyle = '#c9ccd0'; c.fillRect(0, 0, 128, 256); c.fillStyle = '#2d4a6b'; for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) c.fillRect(10 + i * 30, 10 + j * 27, 18, 16); });
    const colors = [0xd8d2c4, 0xb9c4cf, 0xe0b8a0, 0xc9d6c0];
    for (let i = 0; i < 26; i++) {
      const x = -2 + rnd() * 4, z = -2 + rnd() * 4;
      if (Math.abs(x) < .4 || Math.abs(z) < .4 || Math.abs(x - 1.25) < .35 || Math.abs(z - 1.25) < .35) continue;
      const h = .25 + rnd() * 1.2, w = .3 + rnd() * .25;
      city.add(M(box(w, h, w), mat(colors[i % 4], 0, .7, { map: win }), [x, .16 + h / 2, z]));
    }
    for (let i = 0; i < 18; i++) {
      const x = -2.1 + rnd() * 4.2, z = -2.1 + rnd() * 4.2;
      if (Math.abs(x) < .3 || Math.abs(z) < .3) continue;
      city.add(M(new T.ConeGeometry(.12, .32, 12), mat(0x2f6b3a, 0, .8), [x, .36, z])); city.add(M(cyl(.03, .03, .1, 8), mat(0x5a4030, 0, .8), [x, .21, z]));
    }
    [[.1, -1.3, 0xe0533d], [-1.2, .08, 0xf2b33a], [1.3, .7, 0x2f7fd8]].forEach(([x, z, c]) => city.add(M(rbox(.22, .12, .12, .03), mat(c, .5, .3), [x, .24, z])));
    map.add(M(rbox(4.6, .1, 4.6, .12), mat(0xf3f1ea, 0, .85), [0, .05, 0]));
    ROADS.forEach(([x, z, w, d]) => map.add(M(box(w, .012, d), mat(0xb9bec4, 0, .8), [x === -2 ? 0 : x, .106, z === -2 ? 0 : z], false)));
    const route = new T.CatmullRomCurve3([new T.Vector3(-2.1, .13, 0), new T.Vector3(1.25, .13, 0), new T.Vector3(1.25, .13, 1.25), new T.Vector3(1.25, .13, 2.1)], false, 'catmullrom', 0);
    map.add(M(new T.TubeGeometry(route, 64, .05, 8, false), mat(0xe0533d, 0, .4), null, false));
    const pin = new T.Group(); pin.position.set(1.25, .1, 2.0); map.add(pin);
    pin.add(M(new T.ConeGeometry(.12, .4, 24), mat(0xe0533d, .1, .35), [0, .2, 0]).rotateX(Math.PI));
    pin.add(M(new T.SphereGeometry(.17, 24, 16), mat(0xe0533d, .1, .35), [0, .48, 0]));
    return { g, tick: (t) => { pin.position.y = .1 + Math.abs(Math.sin(t * 2.4)) * .18; } };
  }
  function mkAlgoritma() {
    const g = new T.Group(), N = 5, s = .9;
    const path = [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [3, 2], [4, 2], [4, 3], [4, 4]];
    const tiles = {};
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const m = M(rbox(.84, .12, .84, .08), mat(0x2a2e33, .2, .5), [(i - 2) * s, .06, (j - 2) * s]); g.add(m); tiles[i + ',' + j] = m;
    }
    const on = mat(0x3fd6b0, .1, .4, { emissive: 0x3fd6b0, emissiveIntensity: .35 }), off = tiles['0,0'].material;
    const flag = new T.Group(); flag.position.set(2 * s, .12, 2 * s); g.add(flag);
    flag.add(M(cyl(.025, .025, .9, 12), STEEL, [0, .45, 0])); flag.add(M(box(.36, .22, .02), mat(0xe0533d, 0, .5), [.18, .78, 0]));
    const bot = new T.Group(); g.add(bot);
    bot.add(M(rbox(.46, .4, .46, .12), mat(0xe9ecee, .2, .3), [0, .32, 0]));
    bot.add(M(rbox(.36, .26, .3, .1), mat(0xe9ecee, .2, .3), [0, .68, 0]));
    bot.add(M(box(.26, .08, .02), mat(0x111214, 0, .3), [0, .7, .16], false));
    for (const x of [-.07, .07]) bot.add(M(box(.04, .04, .02), mat(0x3fd6b0, 0, .3, { emissive: 0x3fd6b0, emissiveIntensity: 2 }), [x, .7, .172], false));
    bot.add(M(cyl(.015, .015, .16, 8), STEEL, [0, .89, 0])); bot.add(M(new T.SphereGeometry(.04, 12, 8), mat(0xe0533d, 0, .3, { emissive: 0xe0533d, emissiveIntensity: 1 }), [0, .98, 0], false));
    const P = path.map(([i, j]) => new T.Vector3((i - 2) * s, .12, (j - 2) * s));
    return {
      g, tick: (t) => {
        const L = P.length - 1, cyc = t * .8 % (L + 2), k = Math.min(cyc, L), i = Math.floor(k), f = k - i;
        const a = P[i], b = P[Math.min(i + 1, L)];
        bot.position.lerpVectors(a, b, f * f * (3 - 2 * f));
        if (b !== a) bot.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
        bot.position.y = .12 + Math.abs(Math.sin(f * Math.PI)) * .05;
        path.forEach(([pi, pj], n) => { tiles[pi + ',' + pj].material = n <= i ? on : off; });
      }
    };
  }


  const MAKERS = {
    cpu: mkCPU, ram: mkRAM, ssd: mkSSD, hdd: mkHDD, gpu: mkGPU, mobo: mkMobo, all: mkAll,
    router: mkRouter, switch: mkSwitch, wifi: mkHome, star: mkStar, bus: mkBus, ring: mkRing, mesh: mkMesh,
    dekomposisi: mkDekomposisi, pola: mkPola, abstraksi: mkAbstraksi, algoritma: mkAlgoritma,
  };
  const NORMALIZE = new Set(['cpu', 'ram', 'ssd', 'hdd', 'gpu', 'mobo']);

  // ---------- orbit ----------
  const ac = new AbortController(), on = { signal: ac.signal };
  const O = { th: .75, ph: 1.0, r: 10, tg: new T.Vector3(0, .5, 0), auto: true, rmin: 2, rmax: 40, home: null };
  const ptr = new Map(); let lastUse = -9999, pinch0 = 0;
  cv.addEventListener('pointerdown', e => { ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); cv.setPointerCapture(e.pointerId); lastUse = performance.now(); }, on);
  cv.addEventListener('pointermove', e => {
    if (!ptr.has(e.pointerId)) return;
    const p = ptr.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY; lastUse = performance.now();
    if (ptr.size === 1) { O.th -= dx * .007; O.ph = Math.max(.2, Math.min(1.48, O.ph - dy * .006)); }
    else if (ptr.size === 2) {
      const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch0) O.r = Math.max(O.rmin, Math.min(O.rmax, O.r * pinch0 / d)); pinch0 = d;
    }
  }, on);
  const up = e => { ptr.delete(e.pointerId); if (ptr.size < 2) pinch0 = 0; };
  cv.addEventListener('pointerup', up, on); cv.addEventListener('pointercancel', up, on);
  cv.addEventListener('wheel', e => { e.preventDefault(); O.r = Math.max(O.rmin, Math.min(O.rmax, O.r * (1 + Math.sign(e.deltaY) * .08))); lastUse = performance.now(); }, { passive: false, signal: ac.signal });
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) O.auto = false;

  // ---------- view switching ----------
  const cache = {}; let cur = null;
  function frame(g) {
    g.updateMatrixWorld(true);
    const b = new T.Box3().setFromObject(g), c = b.getCenter(new T.Vector3()), sz = b.getSize(new T.Vector3());
    g.position.x -= c.x; g.position.z -= c.z; g.position.y -= b.min.y;
    const rad = Math.max(sz.length() / 2, .5);
    const fit = rad / Math.sin(T.MathUtils.degToRad(cam.fov / 2)) * (cam.aspect < 1 ? 1.25 / Math.max(cam.aspect, .5) : 1.02);
    O.tg.set(0, Math.min(sz.y * .38, rad * .5), 0);
    O.r = fit; O.rmin = rad * .9; O.rmax = fit * 2.5;
    O.home = { th: .75, ph: 1.0, r: fit };
    const sc = key.shadow.camera, e = rad * 1.4; sc.left = -e; sc.right = e; sc.top = e; sc.bottom = -e; sc.far = 40; sc.updateProjectionMatrix();
  }
  function show(id) {
    const make = MAKERS[id]; if (!make) return;
    if (cur) S.remove(cur.g);
    if (!cache[id]) {
      const o = make();
      if (NORMALIZE.has(id)) { const b = new T.Box3().setFromObject(o.g), s = b.getSize(new T.Vector3()); o.g.scale.multiplyScalar(5 / Math.max(s.x, s.y, s.z)); }
      cache[id] = o;
    }
    cur = cache[id]; S.add(cur.g); frame(cur.g);
    O.th = .75; O.ph = 1.0;
  }

  // ---------- loop ----------
  function resize() {
    const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
    R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    if (cur) { const keep = { th: O.th, ph: O.ph }; frame(cur.g); O.th = keep.th; O.ph = keep.ph; }
  }
  const ro = new ResizeObserver(resize); ro.observe(view); resize();
  const clock = new T.Clock(); let first = true;
  R.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
    if (O.auto && ptr.size === 0 && performance.now() - lastUse > 1800) O.th += dt * .22;
    const sp = Math.sin(O.ph);
    cam.position.set(O.tg.x + O.r * sp * Math.sin(O.th), O.tg.y + O.r * Math.cos(O.ph), O.tg.z + O.r * sp * Math.cos(O.th));
    cam.lookAt(O.tg);
    if (cur && cur.tick) cur.tick(t, dt);
    leds.forEach(l => l.m.emissiveIntensity = Math.sin(t * l.sp + l.ph) > -.2 ? 2.2 : .25);
    R.render(S, cam);
    if (first) { first = false; onReady && onReady(); }
  });

  return {
    show,
    setAuto: v => { O.auto = v; },
    reset: () => { if (O.home) Object.assign(O, O.home); },
    dispose: () => {
      R.setAnimationLoop(null); ro.disconnect(); ac.abort();
      S.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      Object.values(cache).forEach(c => c.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }));
      pm.dispose(); R.dispose();
    },
  };
}
