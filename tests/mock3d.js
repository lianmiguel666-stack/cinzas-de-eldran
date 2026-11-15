/* Renderizador de teste: imita a parte usada do Three.js e desenha nuvens de pontos com z-buffer em canvas 2D. */
(function () {
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  class Color {
    constructor(r, g, b) { this.r = 1; this.g = 1; this.b = 1; this.set(r, g, b); }
    set(r, g, b) {
      if (r instanceof Color) return this.copy(r);
      if (r === undefined) return this;
      if (g === undefined) { this.r = ((r >> 16) & 255) / 255; this.g = ((r >> 8) & 255) / 255; this.b = (r & 255) / 255; }
      else { this.r = r; this.g = g; this.b = b; }
      return this;
    }
    setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; return this; }
    copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; }
    clone() { return new Color(this.r, this.g, this.b); }
    lerp(c, t) { this.r += (c.r - this.r) * t; this.g += (c.g - this.g) * t; this.b += (c.b - this.b) * t; return this; }
    offsetHSL(h, s, l) { this.r = clamp(this.r + l, 0, 1); this.g = clamp(this.g + l, 0, 1); this.b = clamp(this.b + l, 0, 1); return this; }
    getHex() { return (Math.round(this.r * 255) << 16) | (Math.round(this.g * 255) << 8) | Math.round(this.b * 255); }
  }
  class Vector3 {
    constructor(x, y, z) { this.x = x || 0; this.y = y || 0; this.z = z || 0; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    setScalar(s) { this.x = this.y = this.z = s; return this; }
    distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
    copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
    clone() { return new Vector3(this.x, this.y, this.z); }
    addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; }
    lerpVectors(a, b, t) { this.x = a.x + (b.x - a.x) * t; this.y = a.y + (b.y - a.y) * t; this.z = a.z + (b.z - a.z) * t; return this; }
    project(cam) {
      const c = camBasis(cam), dx = this.x - cam.position.x, dy = this.y - cam.position.y, dz = this.z - cam.position.z;
      const xc = dx * c.r[0] + dy * c.r[1] + dz * c.r[2], yc = dx * c.u[0] + dy * c.u[1] + dz * c.u[2], zc = dx * c.f[0] + dy * c.f[1] + dz * c.f[2];
      const t = Math.tan(cam.fov * PI / 360);
      this.x = xc / (zc * t * cam.aspect); this.y = yc / (zc * t); this.z = zc; return this;
    }
  }
  class Euler { constructor() { this.x = 0; this.y = 0; this.z = 0; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
  function localMat(o) {
    const a = Math.cos(o.rotation.x), b = Math.sin(o.rotation.x), c = Math.cos(o.rotation.y), d = Math.sin(o.rotation.y), e = Math.cos(o.rotation.z), f = Math.sin(o.rotation.z);
    const ae = a * e, af = a * f, be = b * e, bf = b * f, s = o.scale;
    return [c * e * s.x, (af + be * d) * s.x, (bf - ae * d) * s.x, 0, -c * f * s.y, (ae - bf * d) * s.y, (be + af * d) * s.y, 0, d * s.z, -b * c * s.z, a * c * s.z, 0, o.position.x, o.position.y, o.position.z, 1];
  }
  function mul(A, B) {
    const R = new Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let v = 0; for (let k = 0; k < 4; k++) v += A[k * 4 + j] * B[i * 4 + k]; R[i * 4 + j] = v; }
    return R;
  }
  function worldMat(o) { let m = localMat(o); if (o.parent) m = mul(worldMat(o.parent), m); return m; }
  class Object3D {
    constructor() { this.position = new Vector3(); this.rotation = new Euler(); this.scale = new Vector3(1, 1, 1); this.children = []; this.parent = null; this.visible = true; this.userData = {}; this.castShadow = false; this.receiveShadow = false; this.frustumCulled = true; }
    add() { for (const c of arguments) { if (c.parent) c.parent.remove(c); c.parent = this; this.children.push(c); } return this; }
    remove(c) { const i = this.children.indexOf(c); if (i >= 0) { this.children.splice(i, 1); c.parent = null; } return this; }
    traverse(f) { f(this); this.children.forEach(c => c.traverse(f)); }
    lookAt(x, y, z) { this.target = x instanceof Vector3 ? x.clone() : new Vector3(x, y, z); }
    getWorldPosition(t) { const m = worldMat(this); t.x = m[12]; t.y = m[13]; t.z = m[14]; return t; }
    updateMatrixWorld() {}
  }
  class Group extends Object3D {}
  class Scene extends Object3D { constructor() { super(); this.background = null; this.fog = null; } }
  class Mesh extends Object3D { constructor(g, m) { super(); this.geometry = g; this.material = m; } }
  class Points extends Object3D { constructor(g, m) { super(); this.geometry = g; this.material = m; } }
  class PerspectiveCamera extends Object3D {
    constructor(fov, aspect, near, far) { super(); this.fov = fov; this.aspect = aspect; this.near = near; this.far = far; this.target = new Vector3(0, 0, 0); }
    updateProjectionMatrix() {}
  }
  function camBasis(cam) {
    const t = cam.target, p = cam.position;
    let f = [t.x - p.x, t.y - p.y, t.z - p.z]; const fl = Math.hypot(...f); f = f.map(v => v / fl);
    let r = [f[2], 0, -f[0]]; const rl = Math.hypot(...r) || 1; r = r.map(v => v / rl);
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    return { f, r: [-r[0], -r[1], -r[2]], u: [-u[0], -u[1], -u[2]] };
  }
  /* ---- geometrias com amostragem de superfície ---- */
  class Geo { constructor(type, p, maxDim) { this.type = type; this.p = p; this.maxDim = maxDim; } dispose() {} }
  const G = {
    BoxGeometry: function (w, h, d) { return new Geo('box', [w, h, d], Math.max(w, h, d)); },
    CylinderGeometry: function (rt, rb, h, seg, hs, open, ts, tl) { return new Geo('cyl', [rt, rb, h, !!open, ts || 0, tl === undefined ? TAU : tl], Math.max(rt, rb, h / 2) * 2); },
    ConeGeometry: function (r, h, seg, hs, open, ts, tl) { return new Geo('cyl', [0, r, h, !!open, ts || 0, tl === undefined ? TAU : tl], Math.max(r * 2, h)); },
    SphereGeometry: function (r, ws, hs, ps, pl, ts, tl) { return new Geo('sph', [r, ps || 0, pl === undefined ? TAU : pl, ts || 0, tl === undefined ? PI : tl], r * 2); },
    DodecahedronGeometry: function (r) { return new Geo('sph', [r, 0, TAU, 0, PI], r * 2); },
    OctahedronGeometry: function (r) { return new Geo('sph', [r || 1, 0, TAU, 0, PI], (r || 1) * 2); },
    TorusGeometry: function (R, r, rs, ts, arc) { return new Geo('tor', [R, r, arc === undefined ? TAU : arc], (R + r) * 2); },
    CircleGeometry: function (r) { return new Geo('disc', [0, r, 0, TAU], r * 2); },
    RingGeometry: function (ri, ro, ts, ps, a0, al) { return new Geo('disc', [ri, ro, a0 || 0, al === undefined ? TAU : al], ro * 2); }
  };
  function sample(g) {
    if (g._pts) return g._pts;
    const s = Math.max(0.03, g.maxDim / 70), pts = [], P = g.p;
    const push = (x, y, z, nx, ny, nz) => pts.push([x, y, z, nx, ny, nz, s]);
    if (g.type === 'box') {
      const [w, h, d] = P, nx = Math.max(1, Math.ceil(w / s)), ny = Math.max(1, Math.ceil(h / s)), nz = Math.max(1, Math.ceil(d / s));
      for (let i = 0; i <= ny; i++) for (let j = 0; j <= nz; j++) { const y = -h / 2 + h * i / ny, z = -d / 2 + d * j / nz; push(w / 2, y, z, 1, 0, 0); push(-w / 2, y, z, -1, 0, 0); }
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = -w / 2 + w * i / nx, z = -d / 2 + d * j / nz; push(x, h / 2, z, 0, 1, 0); push(x, -h / 2, z, 0, -1, 0); }
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const x = -w / 2 + w * i / nx, y = -h / 2 + h * j / ny; push(x, y, d / 2, 0, 0, 1); push(x, y, -d / 2, 0, 0, -1); }
    } else if (g.type === 'sph') {
      const [r, ps, pl, ts, tl] = P, nt = Math.max(3, Math.ceil(r * tl / s));
      for (let i = 0; i <= nt; i++) {
        const th = ts + tl * i / nt, st = Math.sin(th), np = Math.max(1, Math.ceil(r * st * pl / s));
        for (let j = 0; j <= np; j++) { const ph = ps + pl * j / np; const x = -Math.cos(ph) * st, y = Math.cos(th), z = Math.sin(ph) * st; push(r * x, r * y, r * z, x, y, z); }
      }
    } else if (g.type === 'cyl') {
      const [rt, rb, h, open, ts, tl] = P, nh = Math.max(2, Math.ceil(Math.hypot(h, rb - rt) / s)), slope = (rb - rt) / h;
      for (let i = 0; i <= nh; i++) {
        const v = i / nh, r = rb + (rt - rb) * v, y = -h / 2 + h * v, na = Math.max(1, Math.ceil(r * tl / s));
        for (let j = 0; j <= na; j++) { const th = ts + tl * j / na, sn = Math.sin(th), cs = Math.cos(th), l = Math.hypot(1, slope); push(r * sn, y, r * cs, sn / l, slope / l, cs / l); }
      }
      if (!open) for (const [r, y, ny] of [[rt, h / 2, 1], [rb, -h / 2, -1]]) {
        if (r <= 0) continue;
        const nr = Math.max(1, Math.ceil(r / s));
        for (let i = 0; i <= nr; i++) { const rr = r * i / nr, na = Math.max(1, Math.ceil(rr * tl / s)); for (let j = 0; j <= na; j++) { const th = ts + tl * j / na; push(rr * Math.sin(th), y, rr * Math.cos(th), 0, ny, 0); } }
      }
    } else if (g.type === 'tor') {
      const [R, r, arc] = P, nu = Math.max(4, Math.ceil(R * arc / s)), nv = Math.max(6, Math.ceil(r * TAU / s));
      for (let i = 0; i <= nu; i++) for (let j = 0; j < nv; j++) {
        const u = arc * i / nu, v = TAU * j / nv, cu = Math.cos(u), su = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v);
        push((R + r * cv) * cu, (R + r * cv) * su, r * sv, cv * cu, cv * su, sv);
      }
    } else if (g.type === 'disc') {
      const [ri, ro, a0, al] = P, nr = Math.max(1, Math.ceil((ro - ri) / s));
      for (let i = 0; i <= nr; i++) { const r = ri + (ro - ri) * i / nr, na = Math.max(1, Math.ceil(r * al / s)); for (let j = 0; j <= na; j++) { const a = a0 + al * j / na; push(r * Math.cos(a), r * Math.sin(a), 0, 0, 0, 1); } }
    }
    g._pts = pts; return pts;
  }
  class Mat {
    constructor(o) { this.color = new Color(0xffffff); this.emissive = new Color(0); this.emissiveIntensity = 1; this.opacity = 1; this.transparent = false; this.userData = {}; this.side = 0; if (o) { for (const k in o) { if (k === 'color') this.color.set(o.color); else this[k] = o[k]; } } }
    dispose() {}
  }
  class MeshStandardMaterial extends Mat { constructor(o) { super(o); this.lit = true; } }
  class MeshBasicMaterial extends Mat { constructor(o) { super(o); this.lit = false; this.emissive = new Color(0); } }
  class PointsMaterial extends Mat {}
  class Light extends Object3D { constructor(c, i) { super(); this.color = new Color(c); this.intensity = i; this.shadow = { mapSize: { set() {} }, camera: {} }; } }
  class HemisphereLight extends Light { constructor(c, g, i) { super(c, i); this.groundColor = new Color(g); } }
  class DirectionalLight extends Light {}
  class Fog { constructor(c, n, f) { this.color = new Color(c); this.near = n; this.far = f; } }
  class BufferAttribute { constructor(a, n) { this.array = a; this.itemSize = n; this.needsUpdate = false; } }
  class BufferGeometry { constructor() { this.attributes = {}; } setAttribute(n, a) { this.attributes[n] = a; } dispose() {} }

  class WebGLRenderer {
    constructor(o) { this.canvas = (o && o.canvas) || document.createElement('canvas'); this.domElement = this.canvas; this.shadowMap = { enabled: false, type: 0 }; this._pr = 1; this._w = 300; this._h = 150; this._clear = new Color(0); this._ca = 1; this._apply(); }
    _apply() { this.canvas.width = Math.max(1, Math.round(this._w * this._pr)); this.canvas.height = Math.max(1, Math.round(this._h * this._pr)); }
    setPixelRatio(r) { this._pr = r; this._apply(); }
    setSize(w, h) { this._w = w; this._h = h; this._apply(); }
    setClearColor(c, a) { this._clear.set(c); this._ca = a === undefined ? 1 : a; }
    render(scene, cam) {
      const W = this.canvas.width, H = this.canvas.height, ctx = this.canvas.getContext('2d');
      const img = ctx.createImageData(W, H), px = img.data, zb = new Float32Array(W * H).fill(1e9);
      const bg = scene.background;
      if (bg) for (let i = 0; i < W * H; i++) { px[i * 4] = bg.r * 255; px[i * 4 + 1] = bg.g * 255; px[i * 4 + 2] = bg.b * 255; px[i * 4 + 3] = 255; }
      let L = [.4, .8, .5], hemiI = .7, dirI = .9, hemiC = [1, 1, 1];
      scene.traverse(o => {
        if (o instanceof DirectionalLight && o.castShadow) { const p = o.position, l = Math.hypot(p.x, p.y, p.z) || 1; L = [p.x / l, p.y / l, p.z / l]; dirI = o.intensity; }
        if (o instanceof HemisphereLight) { hemiI = o.intensity; hemiC = [o.color.r, o.color.g, o.color.b]; }
      });
      const c = camBasis(cam), tn = Math.tan(cam.fov * PI / 360), foc = (H / 2) / tn, cp = cam.position, fog = scene.fog;
      const draw = (mesh, mat) => {
        const pts = sample(mesh.geometry), M = worldMat(mesh), m = mat, sc = Math.cbrt(Math.abs(M[0] * M[5] * M[10]) + 1e-9) || 1;
        const base = [m.color.r, m.color.g, m.color.b], em = [m.emissive.r * m.emissiveIntensity, m.emissive.g * m.emissiveIntensity, m.emissive.b * m.emissiveIntensity];
        const lit = m.lit !== false, tr = m.opacity < 0.97;
        for (let i = 0; i < pts.length; i++) {
          const q = pts[i], x = q[0], y = q[1], z = q[2];
          const wx = M[0] * x + M[4] * y + M[8] * z + M[12], wy = M[1] * x + M[5] * y + M[9] * z + M[13], wz = M[2] * x + M[6] * y + M[10] * z + M[14];
          const dx = wx - cp.x, dy = wy - cp.y, dz = wz - cp.z;
          const zc = dx * c.f[0] + dy * c.f[1] + dz * c.f[2]; if (zc < .3) continue;
          const xc = dx * c.r[0] + dy * c.r[1] + dz * c.r[2], yc = dx * c.u[0] + dy * c.u[1] + dz * c.u[2];
          const sx = (xc / (zc * tn * cam.aspect) * .5 + .5) * W, sy = (1 - (yc / (zc * tn) * .5 + .5)) * H;
          if (sx < -4 || sx > W + 4 || sy < -4 || sy > H + 4) continue;
          let r, g, b;
          if (lit) {
            let nx = M[0] * q[3] + M[4] * q[4] + M[8] * q[5], ny = M[1] * q[3] + M[5] * q[4] + M[9] * q[5], nz = M[2] * q[3] + M[6] * q[4] + M[10] * q[5];
            const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
            const toCam = (nx * -dx + ny * -dy + nz * -dz); if (toCam < 0) { nx = -nx; ny = -ny; nz = -nz; }
            const dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]) * dirI * .75, up = (ny * .5 + .5) * hemiI * .55 + .22;
            r = base[0] * (dif + up * hemiC[0]) + em[0]; g = base[1] * (dif + up * hemiC[1]) + em[1]; b = base[2] * (dif + up * hemiC[2]) + em[2];
          } else { r = base[0]; g = base[1]; b = base[2]; }
          if (fog) { const f = clamp((zc - fog.near) / (fog.far - fog.near), 0, 1) * .85; r += (fog.color.r - r) * f; g += (fog.color.g - g) * f; b += (fog.color.b - b) * f; }
          const rad = Math.max(.7, q[6] * sc * foc / zc * .72), x0 = Math.max(0, Math.floor(sx - rad)), x1 = Math.min(W - 1, Math.ceil(sx + rad)), y0 = Math.max(0, Math.floor(sy - rad)), y1 = Math.min(H - 1, Math.ceil(sy + rad));
          for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
            const k = yy * W + xx; if (zc >= zb[k]) continue;
            const o = k * 4;
            if (tr) { const a = m.opacity; px[o] = px[o] * (1 - a) + r * 255 * a; px[o + 1] = px[o + 1] * (1 - a) + g * 255 * a; px[o + 2] = px[o + 2] * (1 - a) + b * 255 * a; px[o + 3] = Math.max(px[o + 3], a * 255); }
            else { zb[k] = zc; px[o] = clamp(r, 0, 1) * 255; px[o + 1] = clamp(g, 0, 1) * 255; px[o + 2] = clamp(b, 0, 1) * 255; px[o + 3] = 255; }
          }
        }
      };
      const walk = (o, vis) => {
        const v = vis && o.visible; if (!v) return;
        if (o instanceof Mesh && o.material && o.geometry && o.geometry.type) draw(o, o.material);
        o.children.forEach(ch => walk(ch, v));
      };
      walk(scene, true);
      ctx.putImageData(img, 0, 0);
    }
  }
  window.THREE = Object.assign({ Color, Vector3, Euler, Object3D, Group, Scene, Mesh, Points, PerspectiveCamera, MeshStandardMaterial, MeshBasicMaterial, PointsMaterial, HemisphereLight, DirectionalLight, Fog, BufferAttribute, BufferGeometry, WebGLRenderer, DoubleSide: 2, PCFShadowMap: 1 }, G);
})();
