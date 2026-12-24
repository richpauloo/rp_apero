/* Folding player: reads the baked motion of one model and shows it as textured paper in three.js. */
class Player {
  constructor(canvas, overlay) {
    const T = THREE; this.cv = canvas; this.ov = overlay;
    this.gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
    this.gl.outputEncoding = T.sRGBEncoding; this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = T.PCFSoftShadowMap;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(26, 1, 1, 30);
    this.rig = new T.Group(); this.scene.add(this.rig);               // follows the camera: light and backdrop shadow
    this.scene.add(new T.HemisphereLight('#ffffff', '#bcc6da', .64));
    const L = this.light = new T.DirectionalLight('#fffaf0', .66); L.position.set(-2.2, 3.2, 5.2); L.castShadow = true;
    L.shadow.mapSize.set(2048, 2048); L.shadow.radius = 5; L.shadow.bias = -.0006; Object.assign(L.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: .5, far: 13 });
    this.rig.add(L, L.target);
    this.wall = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: .17, color: '#0a1c38' })); this.wall.receiveShadow = true; this.rig.add(this.wall);
    this.body = new T.Group(); this.scene.add(this.body);
    this.tex = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = c.height = 2048; const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = this.gl.capabilities.getMaxAnisotropy(); return t; });
    this.base = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = c.height = 2048; return c; });
    const mat = (i, side) => new T.MeshStandardMaterial({ map: this.tex[i], side, shadowSide: T.DoubleSide, roughness: .82, metalness: 0 });
    this.mats = [mat(0, T.FrontSide), mat(1, T.BackSide)];
    this.geo = new T.BufferGeometry(); this.meshes = this.mats.map((m, i) => { const h = new T.Mesh(this.geo, m); h.castShadow = !i; h.receiveShadow = true; h.frustumCulled = false; this.body.add(h); return h; });
    this.inkInit();
    this.t = 0; this.yaw = this.pitch = 0; this.dy = this.dp = 0; this.zoom = 1; this.pad = { l: 0, r: 0, t: 0, b: 0 }; this.guides = true; this.EPS = .0038; this.v3 = new T.Vector3(); this.idleT = 0;
    this.ptr(); this.resize();
  }
  /* ---------- ink: outlines every layer and fold, the way a printed diagram does ---------- */
  inkInit() {
    const T = THREE; this.idRT = new T.WebGLRenderTarget(4, 4, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }); if (this.gl.capabilities.isWebGL2) this.idRT.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    // each flat patch of paper gets its own number; red+green = number, low bit = side facing you, blue+alpha = depth
    this.idMat = new T.ShaderMaterial({ side: T.DoubleSide, blending: T.NoBlending, vertexShader: 'attribute float fid; varying float vF; varying float vZ; void main(){ vF=fid; vec4 p=modelViewMatrix*vec4(position,1.); vZ=-p.z; gl_Position=projectionMatrix*p; }',
      fragmentShader: 'varying float vF; varying float vZ; uniform vec2 zr; void main(){ float n=floor(vF+.5)*2.+(gl_FrontFacing?1.:0.), z=clamp((vZ-zr.x)/(zr.y-zr.x),0.,.99999)*255.; gl_FragColor=vec4(mod(n,256.)/255.,floor(n/256.)/255.,floor(z)/255.,fract(z)); }', uniforms: { zr: { value: new T.Vector2(0, 1) } } });
    this.inkMat = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: this.idRT.texture }, px: { value: new T.Vector2() }, zr: this.idMat.uniforms.zr, w: { value: 1 }, dark: { value: new T.Vector2() } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 u; uniform sampler2D t; uniform vec2 px, zr, dark; uniform float w;
      vec2 id(vec4 c){ return floor(c.rg*255.+.5); } float dep(vec4 c){ return (floor(c.b*255.+.5)+c.a)/255.*(zr.y-zr.x); }
      void main(){ vec4 c=texture2D(t,u); vec2 a=id(c); float none=float(a.x+a.y<.5), z=dep(c), e=0., s=0., pale=0.;
        for(int i=0;i<16;i++){ float q=float(i)*.392699, r=i<8?.62:1.15; vec4 n=texture2D(t,u+vec2(cos(q),sin(q))*px*w*r); vec2 b=id(n); if(b!=a){ e+=1.; if(none>.5) pale=max(pale,mod(b.x,2.)>.5?dark.x:dark.y); } }
        if(none<.5){ pale=mod(a.x,2.)>.5?dark.x:dark.y; for(int i=0;i<20;i++){ float q=float(i)*2.39996, r=sqrt((float(i)+.5)/20.)*8.; vec4 n=texture2D(t,u+vec2(cos(q),sin(q))*px*w*r); vec2 b=id(n); if(b!=a&&b.x+b.y>.5){ float d=z-dep(n); s+=smoothstep(.0008,.003,d)*(1.-smoothstep(.12,.4,d)); } } s/=20.; }
        float k=smoothstep(.5,6.5,e)*(none>.5?.8:.92); vec3 col=mix(vec3(.10,.12,.24),vec3(.93,.95,1.),pale); float sh=s*.42; float A=max(k,sh); if(A<.004) discard; gl_FragColor=vec4(mix(vec3(.06,.08,.2),col,k/A),A); }` });
    this.inkScene = new T.Scene(); const q = new T.Mesh(new T.PlaneGeometry(2, 2), this.inkMat); q.frustumCulled = false; this.inkScene.add(q); this.idScene = new T.Scene(); this.idMesh = new T.Mesh(this.geo, this.idMat); this.idMesh.frustumCulled = false; this.idScene.add(this.idMesh);
  }
  liveLinks(s) {
    if (s.ll) return s.ll; const U = this.D.mesh[s.m].uv, on = (v, c) => { const dx = c[2] - c[0], dy = c[3] - c[1], l = Math.hypot(dx, dy) || 1, x = U[v * 2] - c[0], y = U[v * 2 + 1] - c[1], t = (x * dx + y * dy) / l; return Math.abs(x * dy - y * dx) / l < 2e-3 && t > -2e-3 && t < l + 2e-3; };
    return s.ll = new Set(this.links.filter(l => s.c.some(c => on(l[2], c) && on(l[3], c))));
  }
  patches() { // number the flat patches: facets joined across an unfolded crease share one
    const { N, M, fid, nt } = this, up = this.up; for (let i = 0; i < up.length; i++) up[i] = i; const find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (const l of this.links) { const f = l[0], g = l[1], a = f * 3, b = g * 3; if (this.early && this.early.has(l) || N[a] * N[b] + N[a + 1] * N[b + 1] + N[a + 2] * N[b + 2] > (l[4] ? .2 : .988)) { const x = find(f), y = find(g); if (x !== y) up[Math.max(x, y)] = Math.min(x, y); } }
    for (let i = 0; i < nt; i++) fid[i * 3] = fid[i * 3 + 1] = fid[i * 3 + 2] = find(M.tri[i * 4]) + 1; this.geo.attributes.fid.needsUpdate = true;
  }
  ink() {
    const g = this.gl, C = this.cam, m = this.idMesh, b = this.body; m.position.copy(b.position); m.rotation.copy(b.rotation); m.scale.copy(b.scale); m.geometry = this.geo; this.idMat.uniforms.zr.value.set(C.near, Math.min(C.far, C.near + 8));
    const u = this.inkMat.uniforms, pr = g.getPixelRatio(); u.px.value.set(1 / this.idRT.width, 1 / this.idRT.height); u.w.value = pr * (this.w < 600 ? .9 : 1.1); const L = this.baseCol || ['#fff', '#fff']; u.dark.value.set(...L.map(c => Papers.lum(c) < .3 ? 1 : 0));
    g.setRenderTarget(this.idRT); g.setClearColor(0, 0); g.clear(); g.render(this.idScene, C); g.setRenderTarget(null); g.autoClear = false; g.render(this.inkScene, C); g.autoClear = true;
  }
  /* ---------- data ---------- */
  load(D, info) {
    this.D = D; this.info = info; this.EPS = info.eps || .0036; const b = atob(D.bin), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); this.q = new Int16Array(u.buffer);
    const P = D.paper, xs = P.filter((_, i) => !(i % 2)), ys = P.filter((_, i) => i % 2); this.x0 = Math.min(...xs); this.y0 = Math.min(...ys); const w = Math.max(...xs) - this.x0, h = Math.max(...ys) - this.y0;
    this.span = Math.max(w, h); this.ox = (this.span - w) / 2; this.oy = (this.span - h) / 2; this.asp = h / w;
    const base = { fold: 1.35, crease: 1.7, turn: 1.1, rotate: .9, pose: 1.3, shape: 2.4, open: .55 };
    const per = {}; D.segs.forEach(s => (per[s.s] = per[s.s] || []).push(s));
    let t = 0; this.steps = D.steps.map(([title, text], i) => { const g = per[i] || [], raw = g.map(s => { s.h = s.c.length && /fold|crease|shape/.test(s.k) ? .5 : 0; return (s.d ? s.d * 1.6 : base[s.k] || 1.4) + s.h; }), sum = raw.reduce((a, b) => a + b, 0), k = sum > 10 ? 10 / sum : 1, t0 = t; g.forEach((s, j) => { s.t0 = t; s.t1 = t += raw[j] * k; s.h *= k; }); if (!g.length) t += .9; const e = t; t += .45; return { title, text, t0, end: e, t1: t }; });
    this.dur = t; this.box = D.segs.map(s => [this.bounds(s, 0), this.bounds(s, (s.n - 1) / 2 | 0), this.bounds(s, s.n - 1)]);
    this.lifeBase = null; this.mi = -1; D.segs.forEach(s => s.ll = null); this.key = ''; this.t = 0; this.zoom = 1; this.dy = this.dp = 0; this.idleT = 0; this.cur = null; this.paint(); this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0); this.body.scale.setScalar(1);
  }
  bounds(s, f) { const nv = this.D.mesh[s.m].uv.length / 2, o = s.o + f * nv * 3, lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { const v = this.q[o + i * 3 + k] / 1e4; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } const c = lo.map((v, k) => (v + hi[k]) / 2); return { c, w: Math.hypot(hi[0] - lo[0], hi[2] - lo[2]) / 2, h: Math.hypot(hi[1] - lo[1], (hi[2] - lo[2]) * .5) / 2 }; }
  setMesh(mi) {
    if (mi === this.mi) return; this.mi = mi; const M = this.D.mesh[mi], T = THREE, n = M.tri.length / 4; this.M = M; this.nt = n;
    const uv = new Float32Array(n * 6); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const v = M.tri[i * 4 + 1 + k]; uv[i * 6 + k * 2] = (M.uv[v * 2] - this.x0 + this.ox) / this.span; uv[i * 6 + k * 2 + 1] = (M.uv[v * 2 + 1] - this.y0 + this.oy) / this.span; }
    this.geo.dispose(); this.geo = new T.BufferGeometry(); this.pos = new Float32Array(n * 9); this.nor = new Float32Array(n * 9);
    this.geo.setAttribute('position', new T.BufferAttribute(this.pos, 3)); this.geo.setAttribute('normal', new T.BufferAttribute(this.nor, 3)); this.geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); this.fid = new Float32Array(n * 3); this.geo.setAttribute('fid', new T.BufferAttribute(this.fid, 1)); this.up = new Int32Array(M.nf); this.sm = new Int32Array(M.nf); this.cornerSum = new Float32Array(n * 15), this.cornerOff = new Float32Array((n * 15) / 5 * 3), this.cornerNorm = new Float64Array((n * 15) / 5 * 9); this.cornerOf = new Int32Array(n * 3);
    { const E = new Map(), L = this.links = []; for (let i = 0; i < n; i++) { const [f, a, b, c] = M.tri.slice(i * 4, i * 4 + 4); for (const [p, q] of [[a, b], [b, c], [c, a]]) { const k = p < q ? p * 65536 + q : q * 65536 + p, o = E.get(k); if (o === undefined) E.set(k, f); else if (o !== f) L.push([o, f, p, q]); } } }
    { const U = M.uv, C = this.D.creases, on = (v, c) => { const dx = c[2] - c[0], dy = c[3] - c[1], l = Math.hypot(dx, dy) || 1, x = U[v * 2] - c[0], y = U[v * 2 + 1] - c[1], t = (x * dx + y * dy) / l; return Math.abs(x * dy - y * dx) / l < 2e-3 && t > -2e-3 && t < l + 2e-3; };
      M.soft = M.soft || this.links.map(l => !C.some(c => on(l[2], c) && on(l[3], c))); this.links.forEach((l, i) => l[4] = M.soft[i]); } // facets split only so the paper can curve
    this.meshes.forEach(m => m.geometry = this.geo);
    this.P = new Float32Array(M.uv.length / 2 * 3); this.N = new Float32Array(M.nf * 3);
  }
  sample(s, x, out) { // Catmull-Rom through the baked frames
    const nv = out.length, n = s.n, f = Math.min(Math.max(x, 0), 1) * (n - 1), i = Math.min(f | 0, Math.max(0, n - 2)), u = f - i, q = this.q, a = s.o + Math.max(0, i - 1) * nv, b = s.o + i * nv, c = s.o + Math.min(n - 1, i + 1) * nv, d = s.o + Math.min(n - 1, i + 2) * nv, u2 = u * u, u3 = u2 * u;
    const A = -.5 * u3 + u2 - .5 * u, B = 1.5 * u3 - 2.5 * u2 + 1, C = -1.5 * u3 + 2 * u2 + .5 * u, E = .5 * u3 - .5 * u2; for (let k = 0; k < nv; k++) out[k] = (A * q[a + k] + B * q[b + k] + C * q[c + k] + E * q[d + k]) / 1e4;
  }
  setSeg(s, x) {
    this.setMesh(s.m); this.early = this.guides && s.c && s.c.length && x < .4 ? this.liveLinks(s) : null; const { M, P, N, pos, nor, nt } = this; this.sample(s, x, P); N.fill(0); const tr = M.tri;
    for (let i = 0; i < nt; i++) { const f = tr[i * 4] * 3, a = tr[i * 4 + 1] * 3, b = tr[i * 4 + 2] * 3, c = tr[i * 4 + 3] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; N[f] += uy * vz - uz * vy; N[f + 1] += uz * vx - ux * vz; N[f + 2] += ux * vy - uy * vx; }
    for (let f = 0; f < N.length; f += 3) { const l = Math.hypot(N[f], N[f + 1], N[f + 2]) || 1; N[f] /= l; N[f + 1] /= l; N[f + 2] /= l; }
    if (!s.turn) { // which way each facet faces before and after the move, to know how far it has turned
      const at = x => { const Q = new Float32Array(P.length), R = new Float32Array(N.length); this.sample(s, x, Q); for (let i = 0; i < nt; i++) { const f = tr[i * 4] * 3, a = tr[i * 4 + 1] * 3, b = tr[i * 4 + 2] * 3, c = tr[i * 4 + 3] * 3, ux = Q[b] - Q[a], uy = Q[b + 1] - Q[a + 1], uz = Q[b + 2] - Q[a + 2], vx = Q[c] - Q[a], vy = Q[c + 1] - Q[a + 1], vz = Q[c + 2] - Q[a + 2]; R[f] += uy * vz - uz * vy; R[f + 1] += uz * vx - ux * vz; R[f + 2] += ux * vy - uy * vx; } for (let f = 0; f < R.length; f += 3) { const l = Math.hypot(R[f], R[f + 1], R[f + 2]) || 1; R[f] /= l; R[f + 1] /= l; R[f + 2] /= l; } return R; };
      s.turn = [at(0), at(1)];
    }
    this.patches();
    // curved paper is many small facets: share normals and thickness across each patch so it has no seams
    const co = s.o + s.n * P.length, nf = M.nf, u = Math.min(1, Math.max(0, x));
    // a facet that turns over takes its new place in the stack as it turns, not by the clock: until it has turned it must stay under what lies on it
    const W = this.place = this.place && this.place.length === nf ? this.place : new Float32Array(nf); { const Z = s.swap, step = q => { q = Math.min(1, Math.max(0, q)); return q * q * (3 - 2 * q); }, [A, B] = s.turn, dot = (R, o, i = o) => Math.min(1, Math.max(-1, R[o] * N[i] + R[o + 1] * N[i + 1] + R[o + 2] * N[i + 2])); for (let f = 0; f < nf; f++) { const o = f * 3; let w = Z ? step((u - Z[0]) / (Z[1] - Z[0])) : u; if (A[o] * B[o] + A[o + 1] * B[o + 1] + A[o + 2] * B[o + 2] < -.5) { const a = Math.acos(dot(A, o)), b = Math.acos(dot(B, o)); w = step(a / (a + b || 1)); if (Z) for (let k = 0; k < Z[2]; k++) w = step(w); } W[f] = this.q[co + f] * (1 - w) + this.q[co + nf + f] * w; }
      // a stack that swings out on a hinge and comes back the same way up: while it stands on edge its height no longer lifts it off the hinge
      if (s.g) { const L = []; for (let f = 0; f < nf; f++) { const o = f * 3, c = dot(A, o); if (c > .9999 || A[o] * B[o] + A[o + 1] * B[o + 1] + A[o + 2] * B[o + 2] < -.5) continue; let g = L.find(g => Math.abs(dot(N, o, g.o)) > .999); if (!g) L.push(g = { o, c, m: 0, F: [] }); const k = dot(N, o, g.o) > 0 ? 1 : -1; g.m += k * W[f]; g.F.push([f, k]); }
        for (const g of L) for (const [f, k] of g.F) W[f] += k * g.m / g.F.length * (g.c - 1); } }
    for (let i = 0; i < this.sm.length; i++) this.sm[i] = i; const find = i => { const U = this.sm; while (U[i] !== i) i = U[i] = U[U[i]]; return i; };
    const lift = f => W[f]; for (const l of this.links) { const a = l[0] * 3, b = l[1] * 3, d = N[a] * N[b] + N[a + 1] * N[b + 1] + N[a + 2] * N[b + 2]; if (l[4] ? d > .2 : d > .988 && Math.abs(lift(l[0]) - lift(l[1])) < 2) { const p = find(l[0]), q = find(l[1]); if (p !== q) this.sm[Math.max(p, q)] = Math.min(p, q); } }
    const A = this.cornerSum, H = this.cornerOf, seen = new Map(), nv = P.length / 3; let n = 0;
    for (let i = 0; i < nt; i++) { const f = tr[i * 4], g = find(f), e = W[f] / 100 * this.EPS; for (let k = 0; k < 3; k++) { const key = g * nv + tr[i * 4 + 1 + k]; let j = seen.get(key); if (j === undefined) { j = n++; seen.set(key, j); A.fill(0, j * 5, j * 5 + 5); } H[i * 3 + k] = j; A[j * 5] += N[f * 3]; A[j * 5 + 1] += N[f * 3 + 1]; A[j * 5 + 2] += N[f * 3 + 2]; A[j * 5 + 3] += e; A[j * 5 + 4]++; } }
    for (let j = 0; j < n; j++) { const o = j * 5, l = Math.hypot(A[o], A[o + 1], A[o + 2]) || 1; A[o] /= l; A[o + 1] /= l; A[o + 2] /= l; A[o + 3] /= A[o + 4]; }
    // paper runs on across an unfolded crease: where its two sides sit at different heights, let them meet in the middle
    let flat = null; { const J = new Map(), top = i => { let r = i; while (J.has(r)) r = J.get(r); return r; }; let any = false;
      for (const l of this.links) { const a = l[0] * 3, b = l[1] * 3, p = find(l[0]), q = find(l[1]); if (p === q || N[a] * N[b] + N[a + 1] * N[b + 1] + N[a + 2] * N[b + 2] < .97) continue; for (const v of [l[2], l[3]]) { const i = seen.get(p * nv + v), j = seen.get(q * nv + v); if (i === undefined || j === undefined) continue; const x = top(i), y = top(j); if (x !== y) { J.set(Math.max(x, y), Math.min(x, y)); any = true; } } }
      if (any) { const S = new Map(); for (let j = 0; j < n; j++) { const r = top(j), o = S.get(r) || [0, 0]; o[0] += A[j * 5 + 3]; o[1]++; S.set(r, o); } for (let j = 0; j < n; j++) { const o = S.get(top(j)); if (o[1] > 1) A[j * 5 + 3] = o[0] / o[1]; } flat = top; } }
    // a stack of layers turns a half-open crease on a mitre, so no layer cuts into the next one at the hinge; each corner only slides within its own sheet
    const O = this.cornerOff, Q = this.cornerNorm; for (let j = 0; j < n; j++) { const o = j * 5, w = 10, a = A[o] * w, b = A[o + 1] * w, c = A[o + 2] * w, h = A[o + 3] * w, q = j * 9; Q[q] = a * a; Q[q + 1] = a * b; Q[q + 2] = a * c; Q[q + 3] = b * b; Q[q + 4] = b * c; Q[q + 5] = c * c; Q[q + 6] = a * h; Q[q + 7] = b * h; Q[q + 8] = c * h; }
    for (const l of this.links) {
      const p = find(l[0]), q = find(l[1]); if (p === q) continue;
      for (const v of [l[2], l[3]]) {
        const i = seen.get(p * nv + v), j = seen.get(q * nv + v); if (i === undefined || j === undefined) continue; const a = i * 5, b = j * 5, d = A[a] * A[b] + A[a + 1] * A[b + 1] + A[a + 2] * A[b + 2];
        let w = Math.min(1, Math.max(0, (d + .6) / .3)); w *= w * (3 - 2 * w) * Math.max(0, 1 - Math.abs(A[a + 3] - A[b + 3]) / this.EPS / 1.5); if (!w) continue;
        for (const [x, y] of [[i * 9, b], [j * 9, a]]) { const X = A[y], Y = A[y + 1], Z = A[y + 2], h = A[y + 3]; Q[x] += w * X * X; Q[x + 1] += w * X * Y; Q[x + 2] += w * X * Z; Q[x + 3] += w * Y * Y; Q[x + 4] += w * Y * Z; Q[x + 5] += w * Z * Z; Q[x + 6] += w * X * h; Q[x + 7] += w * Y * h; Q[x + 8] += w * Z * h; }
      }
    }
    for (let j = 0; j < n; j++) {
      const q = j * 9, a = Q[q] + .02, b = Q[q + 1], c = Q[q + 2], d = Q[q + 3] + .02, e = Q[q + 4], f = Q[q + 5] + .02, x = Q[q + 6], y = Q[q + 7], z = Q[q + 8], A0 = d * f - e * e, B0 = c * e - b * f, C0 = b * e - c * d, D = a * A0 + b * B0 + c * C0;
      O[j * 3] = (A0 * x + B0 * y + C0 * z) / D; O[j * 3 + 1] = (B0 * x + (a * f - c * c) * y + (b * c - a * e) * z) / D; O[j * 3 + 2] = (C0 * x + (b * c - a * e) * y + (a * d - b * b) * z) / D;
    }
    if (flat) {
      const S = new Map(); for (let j = 0; j < n; j++) { const r = flat(j), o = S.get(r) || [0, 0, 0, 0]; for (let k = 0; k < 3; k++) o[k] += O[j * 3 + k]; o[3]++; S.set(r, o); }
      for (let j = 0; j < n; j++) { const o = S.get(flat(j)); if (o[3] > 1) for (let k = 0; k < 3; k++) O[j * 3 + k] = o[k] / o[3]; }
    }
    for (let c = 0; c < nt * 3; c++) { const v = tr[(c / 3 | 0) * 4 + 1 + c % 3] * 3, o = c * 3, j = H[c]; for (let k = 0; k < 3; k++) { nor[o + k] = A[j * 5 + k]; pos[o + k] = P[v + k] + O[j * 3 + k]; } }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
  /* ---------- time ---------- */
  segAt(t) { const S = this.D.segs; let i = 0; while (i < S.length - 1 && t >= S[i + 1].t0) i++; return i; }
  stepAt(t) { let i = 0; while (i < this.steps.length - 1 && t >= this.steps[i].t1 - 1e-4) i++; return i; }
  prog(s, t) { const u = Math.min(1, Math.max(0, (t - s.t0 - s.h) / (s.t1 - s.t0 - s.h))), e = v => v * v * (3 - 2 * v); return s.p ? (u < .5 ? e(Math.min(1, u * 2.2)) : e(Math.min(1, (1 - u) * 2.2))) : e(u); }
  /* ---------- paper ---------- */
  setPaper(o) { this.look = o; if (this.D) this.paint(); }
  paint() {
    const L = this.look; if (!L || !this.D) return; const front = L.front ? 0 : 1; Papers.draw(this.base[front], L.c, L.p, this.asp); if (L.both) Papers.draw(this.base[1 - front], L.c, L.p, this.asp); else Papers.draw(this.base[1 - front], L.r, 'plain', this.asp);
    this.baseCol = []; this.baseCol[front] = L.c; this.baseCol[1 - front] = L.both ? L.c : L.r; this.key = '';
  }
  lines(gi, live) { // creases so far, and the fold being made now. Widths are in screen pixels, whatever size the paper is shown
    const upp = 2 ** (Math.round(Math.log2((this.cur ? this.cur.d / this.zoom : 6) * .4617 / this.h) * 3) / 3), key = gi + '/' + live + '/' + upp; if (key === this.key) return; this.key = key;
    const S = 2048, X = x => (x - this.x0 + this.ox) / this.span * S, Y = y => S - (y - this.y0 + this.oy) / this.span * S, D = this.D, s = D.segs[gi], px = Math.min(9, Math.max(1.2, upp / this.span * S));
    const run = (g, L, dx = 0) => { g.beginPath(); for (const c of L) { g.moveTo(X(c[0]) + dx, Y(c[1]) + dx); g.lineTo(X(c[2]) + dx, Y(c[3]) + dx); } g.stroke(); };
    const old = D.creases.filter(c => c[4] < gi), now = D.creases.filter(c => c[4] === gi);
    for (const k of [0, 1]) {
      const cv = this.tex[k].image, g = cv.getContext('2d'); g.setLineDash([]); g.drawImage(this.base[k], 0, 0); const dark = Papers.lum(this.baseCol[k]) < .3; g.lineCap = 'butt';
      const groove = (L, w, a) => { g.lineWidth = w * px; g.strokeStyle = `rgba(255,255,255,${dark ? a * .3 : a})`; run(g, L, w * px * .8); g.strokeStyle = dark ? `rgba(255,255,255,${a * .9})` : `rgba(22,26,58,${a})`; run(g, L); };
      groove(old, 1.25, .52); groove(now, 1.7, .72);
      if (live && s.c.length) { const V = s.c.filter(c => (c[4] > 0) === (k === 0)), M = s.c.filter(c => (c[4] > 0) !== (k === 0)); for (const [L, dash, col] of [[V, [11, 7], '#0b5fd0'], [M, [15, 5, 3, 5], '#d3143f']]) { if (!L.length) continue; g.lineCap = 'round'; g.setLineDash([]); g.lineWidth = 9.5 * px; g.strokeStyle = 'rgba(255,255,255,.95)'; run(g, L); g.lineCap = 'butt'; g.setLineDash(dash.map(v => v * px)); g.lineWidth = 4.2 * px; g.strokeStyle = col; run(g, L); } g.setLineDash([]); }
      for (const m of D.marks) if (m.g - 1 <= gi && (m.c[3] > 0) === (k === 0)) { g.fillStyle = dark ? '#fff' : '#20233a'; g.beginPath(); g.arc(X(m.c[0]), Y(m.c[1]), m.c[2] / this.span * S, 0, 7); g.fill(); }
      this.tex[k].needsUpdate = true;
    }
  }
  /* ---------- view ---------- */
  ptr() {
    const P = new Map(); let d0 = 0, c = this.cv; c.style.touchAction = 'none';
    c.addEventListener('pointerdown', e => { if (this.locked) return; c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); });
    c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; if (P.size === 1) { this.dy -= (e.clientX - p[0]) * .008; this.dp = Math.max(-1.5 - this.pitch, Math.min(1.5 - this.pitch, this.dp + (e.clientY - p[1]) * .008)); } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d0) this.zoomBy(d / d0); d0 = d; } });
    const up = e => { P.delete(e.pointerId); d0 = 0; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { if (this.locked) return; e.preventDefault(); this.zoomBy(Math.exp(-e.deltaY * .0014)); }, { passive: false }); c.addEventListener('dblclick', () => this.resetView());
  }
  zoomBy(k) { this.zoom = Math.min(3.2, Math.max(.6, this.zoom * k)); }
  resetView() { this.dy = this.dp = 0; this.zoom = 1; }
  resize() { const r = this.cv.parentNode.getBoundingClientRect(); this.w = Math.max(1, r.width); this.h = Math.max(1, r.height); this.gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.gl.setSize(this.w, this.h, false); { const k = this.gl.getPixelRatio(); this.idRT.setSize(Math.round(this.w * k), Math.round(this.h * k)); } this.ov.setAttribute('viewBox', `0 0 ${this.w} ${this.h}`); this.snap = true; }
  frame(dt, idle) {
    if (!this.D) return; const D = this.D, gi = this.segAt(this.t), s = D.segs[gi], x = this.prog(s, this.t), last = D.segs.length - 1; this.lines(gi, this.guides && (s.p ? (this.t - s.t0 - s.h) / (s.t1 - s.t0 - s.h) < .5 : x < .96));
    const done = this.t >= D.segs[last].t1; this.idleT = done && idle ? this.idleT + dt : 0;
    if (this.idleT && D.life) { const q = this.idleT / D.life.t, ph = .5 + .5 * Math.cos(q * Math.PI * 2); this.setSeg(D.life, ph); } else this.setSeg(s, x);
    this.alive(this.idleT);
    // framing
    const B = this.box[gi], mix = (a, b, u) => a + (b - a) * u, k = x < .5 ? [B[0], B[1], x * 2] : [B[1], B[2], x * 2 - 1], fin = gi === last ? x : 0, c = [0, 1, 2].map(i => mix(k[0].c[i], k[1].c[i], k[2])), rw = mix(k[0].w, k[1].w, k[2]), rh = mix(k[0].h, k[1].h, k[2]);
    const aw = Math.max(80, this.w - this.pad.l - this.pad.r), ah = Math.max(80, this.h - this.pad.t - this.pad.b), tan = Math.tan(13 * Math.PI / 180), dist = Math.max(rw * 1.2 * this.h / aw, Math.max(rh, rw * .45) * 1.22 * this.h / ah) / tan + .5, vy = mix(-.16, this.info.view[0], fin), vp = mix(.3, this.info.view[1], fin);
    const e = this.snap ? 1 : 1 - Math.exp(-dt * 5); this.snap = false; if (!this.cur) this.cur = { c: [...c], d: dist, y: vy, p: vp }; const U = this.cur; for (let i = 0; i < 3; i++) U.c[i] += (c[i] - U.c[i]) * e; U.d += (dist - U.d) * e; U.y += (vy - U.y) * e; U.p += (vp - U.p) * e; this.pitch = U.p;
    const y = U.y + this.dy, p = Math.max(-1.5, Math.min(1.5, U.p + this.dp)), d = U.d / this.zoom / (1 + ((this.info.k || 1) - 1) * fin), C = this.cam; C.position.set(U.c[0] + d * Math.sin(y) * Math.cos(p), U.c[1] + d * Math.sin(p), U.c[2] + d * Math.cos(y) * Math.cos(p)); C.near = Math.max(.1, d - 4); C.far = d + 9; C.aspect = this.w / this.h; C.lookAt(U.c[0], U.c[1], U.c[2]);
    C.setViewOffset(this.w, this.h, (this.pad.r - this.pad.l) / 2, (this.pad.b - this.pad.t) / 2, this.w, this.h); C.updateProjectionMatrix(); C.updateMatrixWorld();
    this.rig.position.set(...U.c); this.rig.quaternion.copy(C.quaternion); this.wall.position.set(0, 0, -1.3);
    this.gl.render(this.scene, C); this.ink(); this.arrows(gi, s, x);
  }
  alive(t) {
    const b = this.body, k = Math.min(1, t / 1.2), S = Math.sin; b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); b.scale.setScalar(1); if (!t) return;
    switch (this.info.idle) {
      case 'fly': b.position.y = .07 * k * S(t * 3.7); break;
      case 'flutter': b.position.y = .06 * k * S(t * 2.3); b.rotation.z = .07 * k * S(t * 1.3); b.rotation.x = .05 * k * S(t * 1.9); break;
      case 'rock': b.rotation.z = .07 * k * S(t * 1.5); b.position.y = .035 * k * S(t * 2.1); break;
      case 'sway': b.rotation.y = .16 * k * S(t * 1.1); break;
      case 'glide': b.position.y = .06 * k * S(t * 1.6); b.rotation.x = .16 * k * S(t * .9); b.rotation.z = .05 * k * S(t * 1.6 + 1); break;
      case 'spin': b.rotation.z = -(t < 2 ? t * t * .6 : 2.4 * t - 2.4); break;
      case 'beat': b.scale.setScalar(1 + .035 * k * Math.pow(Math.max(0, S(t * 3.2)), 6)); break;
      case 'hop': { const q = (t % 2.6) / .75; if (q < 1) { b.position.y = .34 * Math.sin(q * Math.PI); b.position.z = .3 * Math.sin(q * Math.PI); b.rotation.x = -.3 * Math.sin(q * Math.PI * 2); } } }
  }
  /* ---------- arrows, traced from the real motion ---------- */
  movers(s) {
    if (s.mv) return s.mv; const nv = this.D.mesh[s.m].uv.length / 2, q = this.q, e = s.o + (s.n - 1) * nv * 3, L = []; for (let i = 0; i < nv; i++) { const a = [0, 1, 2].map(k => q[s.o + i * 3 + k] / 1e4), b = [0, 1, 2].map(k => q[e + i * 3 + k] / 1e4); L.push({ i, a, b, d: Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) }); }
    L.sort((x, y) => y.d - x.d); const out = [], far = (p, r) => Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]); if (L[0].d > .07) for (const m of L) { if (m.d < L[0].d * .8 || out.length > 3) break; if (out.every(o => far(o.a, m.a) > .45 && far(o.b, m.b) > .06 || far(o.a, m.a) > .9)) out.push(m); } return s.mv = out;
  }
  arrows(gi, s, x) {
    const show = this.guides && this.t < s.t1 - .02 && /fold|crease|shape/.test(s.k) && !(s.p && (this.t - s.t0 - s.h) / (s.t1 - s.t0 - s.h) > .45); if (!show) { if (this.ov.firstChild) this.ov.innerHTML = ''; return; }
    const nv = this.D.mesh[s.m].uv.length / 2, V = this.v3; let h = ''; for (const m of this.movers(s)) { const pts = []; for (let k = 0; k <= 16; k++) { const f = x + (1 - x) * k / 16, r = f * (s.n - 1), j = Math.min(s.n - 2, r | 0), u = r - j, o = s.o + (j * nv + m.i) * 3; V.set(...[0, 1, 2].map(a => (this.q[o + a] * (1 - u) + this.q[o + nv * 3 + a] * u) / 1e4)); V.project(this.cam); pts.push([(V.x + 1) / 2 * this.w, (1 - V.y) / 2 * this.h]); }
      let len = 0; for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); if (len < 24) continue; const e = pts[16], b = pts[13], a = Math.atan2(e[1] - b[1], e[0] - b[0]), w = (r, t) => [e[0] - r * Math.cos(a + t), e[1] - r * Math.sin(a + t)].map(v => v.toFixed(1)).join(' '), d = 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L'), hd = `M${w(17, .5)}L${e.map(v => v.toFixed(1)).join(' ')}L${w(17, -.5)}`; h += `<path class="h" d="${d}"/><path class="h" d="${hd}"/><path d="${d}"/><path d="${hd}"/>`; }
    this.ov.innerHTML = h;
  }
}
