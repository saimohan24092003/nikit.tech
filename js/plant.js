/* The data centre as a live 3D model. Every pipe, flange and machine is built here, so a label can never drift off its part.
   Plant.init({canvas, calm, onFrame}) -> {select(i), start(), free(), ...}  or null when WebGL is missing.
   Part numbers 1-10 follow the MX list in data.js; 0 means "scenery". Units are roughly metres, y is up. */
window.Plant = (() => {
  const TAU = Math.PI * 2;
  /* where each numbered pin and each place name is fixed to the model, and how the camera frames it: [x,y,z], distance, azimuth, elevation */
  const PINS = [
    { at: [-14.7, 3.4, -8.27], d: 20, az: -.2, el: .8 },
    { at: [-1.6, 3.62, -8.8], d: 24, az: -.2, el: .66 },
    { at: [3, 3.8, -5], d: 52, az: -.36, el: .62 },
    { at: [-.6, 4.97, 10.38], d: 48, az: -.42, el: .66 },
    { at: [17.6, 5.35, -9.2], d: 40, az: -.3, el: .46 },
    { at: [21.9, 3.42, 4], d: 34, az: -.62, el: .6 },
    { at: [6.95, 4.33, -13.4], d: 28, az: -.34, el: .52 },
    { at: [-17.6, 4.88, 7.2], d: 33, az: -.5, el: .5 },
    { at: [.5, 1.74, 16.34], d: 30, az: -.3, el: .42 },
    { at: [-15.8, .56, 13.4], d: 27, az: -.52, el: .44 }
  ];
  const PLACES = [["Chiller plant", [-17.6, 3.4, -14.6]], ["Heat exchangers", [-4.8, 4.2, -14]], ["Mechanical room", [5.4, 4.9, -15.4]], ["Cooling towers", [17.6, 7.2, -13.3]], ["Server racks", [7.4, 2.5, 14]], ["CDUs", [21.4, 2.6, 12.9]], ["CRAH units", [12, 2.75, 1.4]], ["Pump skid", [-23.6, .56, 6.6]]];
  /* the working cycle: camera, lit area [x0,z0,x1,z1], which water is stressed (1 cold, -1 warm), places named, how much air shows */
  const BEATS = [
    { at: [-14.6, 1.8, -9.6], d: 40, az: -.4, el: .52, reg: [-26, -17, -7.6, -6.1], tone: 0, air: .3, names: [0] },
    { at: [3, 2.4, -3.6], d: 66, az: -.46, el: .62, reg: [-24, -8.4, 23.4, 1], tone: 1, air: .3, names: [1, 2] },
    { at: [5.6, 1.6, 7.6], d: 58, az: -.5, el: .62, reg: [-8.4, 0, 23.6, 15.8], tone: 0, air: 1, names: [4, 5, 6] },
    { at: [-17, 2.2, 4.4], d: 50, az: -.58, el: .54, reg: [-26, -5.8, -10, 14.6], tone: -1, air: .3, names: [7] },
    { at: [16.4, 3.8, -11.6], d: 46, az: -.4, el: .4, reg: [8.8, -17, 26, -7.6], tone: -1, air: .3, names: [3] }
  ];
  const HOME = { at: [0, 1.2, .4], az: -.56, el: .56 };

  let model = null; /* geometry is built once and shared */
  const build = T => {
    if (model) return model;
    const P = [], N = [], C = [], A = [], B = [], I = [], joints = [], fans = [];
    const col = new T.Color(), v = new T.Vector3(), M = new T.Matrix4(), NM = new T.Matrix3(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), X1 = new T.Vector3(1, 1, 1);
    const WHITE = 0xe9edef, PALE = 0xc3cacd, GREY = 0x868f94, DARK = 0x23282b, INK = 0x101315, STEEL = 0xdfe3e6, BLUE = 0x1f6bff;
    /* look: [metalness, roughness] */
    const MATT = [0, .62], SATIN = [.2, .4], METAL = [1, .26], PAINT = [.1, .34];

    const push = (g, m, c, { p = 0, k = 0, l = MATT, b = null } = {}) => {
      const o = P.length / 3, gp = g.attributes.position, gn = g.attributes.normal, gu = g.attributes.uv, ix = g.index;
      NM.getNormalMatrix(m); col.set(c);
      for (let i = 0; i < gp.count; i++) {
        v.fromBufferAttribute(gp, i).applyMatrix4(m); P.push(v.x, v.y, v.z);
        v.fromBufferAttribute(gn, i).applyMatrix3(NM).normalize(); N.push(v.x, v.y, v.z);
        C.push(col.r, col.g, col.b); A.push(p, l[0], l[1], k);
        b ? B.push(b[0], b[1], b[2]) : B.push(gu ? gu.getX(i) : 0, gu ? gu.getY(i) : 0, 0);
      }
      if (ix) for (let i = 0; i < ix.count; i++) I.push(ix.getX(i) + o); else for (let i = 0; i < gp.count; i++) I.push(i + o);
    };

    /* a box with softened edges, so every corner catches the light */
    const soft = (w, h, d, e) => {
      const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), a = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2];
      const place = (t, half) => Math.abs(t) > .4 ? Math.sign(t) * half : Math.sign(t) * (half - e);
      for (let i = 0; i < a.count; i++) {
        const q = [a.getX(i), a.getY(i), a.getZ(i)].map((t, j) => place(t, H[j])), inn = q.map((t, j) => Math.max(-(H[j] - e), Math.min(H[j] - e, t)));
        v.set(q[0] - inn[0], q[1] - inn[1], q[2] - inn[2]).normalize(); n.setXYZ(i, v.x, v.y, v.z); a.setXYZ(i, inn[0] + v.x * e, inn[1] + v.y * e, inn[2] + v.z * e);
      }
      return g;
    };
    const box = (x, y, z, w, h, d, c, o = {}, e = Math.min(.09, Math.min(w, h, d) * .3)) => push(soft(w, h, d, e), M.makeTranslation(x, y + h / 2, z), c, o);
    const rod = (a, b, r, c, o = {}, r2 = r, seg = 24) => { /* cylinder or cone from a to b */
      const s = new T.Vector3(...a), e = new T.Vector3(...b), d = e.clone().sub(s), L = d.length();
      Q.setFromUnitVectors(UP, d.normalize()); push(new T.CylinderGeometry(r2, r, L, seg), M.compose(s.add(e).multiplyScalar(.5), Q, X1), c, o);
    };
    const hoop = (at, dir, R, r, c, o, seg = 28) => { Q.setFromUnitVectors(new T.Vector3(0, 0, 1), dir); push(new T.TorusGeometry(R, r, 8, seg), M.compose(at, Q, X1), c, o); };

    /* flanged joint: two bolted faces with a weld bead on each neck */
    const flange = (at, dir, r, p) => {
      const t = r * .3, a = at.clone().addScaledVector(dir, -t * 1.06), b = at.clone().addScaledVector(dir, t * 1.06), g = .04 * r, R = r * 1.5, o = { p, l: [.55, .4] }, seg = r > .3 ? 32 : 18;
      rod(a.toArray(), at.clone().addScaledVector(dir, -g).toArray(), R, 0xe3e8ea, o, R, seg); rod(at.clone().addScaledVector(dir, g).toArray(), b.toArray(), R, 0xe3e8ea, o, R, seg);
      if (r > .3) { const u = new T.Vector3(0, 1, 0); if (Math.abs(dir.y) > .9) u.set(1, 0, 0); const s = new T.Vector3().crossVectors(dir, u).normalize(), w = new T.Vector3().crossVectors(s, dir), n = 10;
        for (let i = 0; i < n; i++) { const f = i / n * TAU, c = at.clone().addScaledVector(s, Math.cos(f) * r * 1.26).addScaledVector(w, Math.sin(f) * r * 1.26); rod(c.clone().addScaledVector(dir, -t * 1.5).toArray(), c.clone().addScaledVector(dir, t * 1.5).toArray(), r * .085, 0x5a6266, { p, l: [1, .4] }, r * .085, 6); } }
      if (p) { const j = { at: at.clone(), dir: dir.clone(), r, p }; joints.push(j); [a, b].forEach((q, i) => (j[i] = q.addScaledVector(dir, (i ? 1 : -1) * r * .05))); }
    };

    /* a pipe through the given points, in the direction the water runs; corners become swept elbows with a joint at each end */
    const pipe = (pts, r, { p = 0, k = 1, bend = r * 1.9, seg = r > .3 ? 28 : r > .15 ? 16 : 10, join = true, ends = true, every = 0, u0 = 0 } = {}) => {
      const q = pts.map(a => new T.Vector3(...a)), line = [];
      const add = (at, dir) => line.push({ at, dir });
      q.forEach((c, i) => {
        if (!i) return add(c, q[1].clone().sub(c).normalize());
        const a = c.clone().sub(q[i - 1]).normalize(); if (i === q.length - 1) return add(c, a);
        const b = q[i + 1].clone().sub(c).normalize(), th = a.angleTo(b), t = bend * Math.tan(th / 2), s = c.clone().addScaledVector(a, -t), o = b.clone().sub(a).normalize(), cen = c.clone().addScaledVector(o, bend / Math.cos(th / 2)), ax = new T.Vector3().crossVectors(a, b).normalize(), arm = s.clone().sub(cen), n = Math.max(5, Math.round(th / .17));
        for (let j = 0; j <= n; j++) { const f = th * j / n; add(cen.clone().add(arm.clone().applyAxisAngle(ax, f)), a.clone().applyAxisAngle(ax, f)); if (join && (j === 0 || j === n)) line[line.length - 1].j = 1; }
      });
      const g = new T.BufferGeometry(), gp = [], gn = [], gu = [], gi = []; let u = u0, nrm = new T.Vector3(0, 1, 0); if (Math.abs(line[0].dir.y) > .9) nrm.set(1, 0, 0);
      nrm.addScaledVector(line[0].dir, -nrm.dot(line[0].dir)).normalize();
      line.forEach((s, i) => {
        if (i) { u += s.at.distanceTo(line[i - 1].at); nrm.applyQuaternion(Q.setFromUnitVectors(line[i - 1].dir, s.dir)); }
        const bi = new T.Vector3().crossVectors(s.dir, nrm);
        for (let j = 0; j <= seg; j++) { const f = j / seg * TAU; v.copy(nrm).multiplyScalar(Math.cos(f)).addScaledVector(bi, Math.sin(f)); gn.push(v.x, v.y, v.z); gp.push(s.at.x + v.x * r, s.at.y + v.y * r, s.at.z + v.z * r); gu.push(u, j / seg); if (i && j < seg) { const e = i * (seg + 1) + j, w = e - seg - 1; gi.push(w, w + 1, e, w + 1, e + 1, e); } }
        const jn = s.j || (ends && (i === 0 || i === line.length - 1)); if (jn) flange(s.at, s.dir, r, p);
        if (every && i) { const a = line[i - 1].at, L = a.distanceTo(s.at), n = Math.floor(L / every); for (let m = 1; m <= n; m++) if (L * m / (n + 1) > r * 4) flange(a.clone().lerp(s.at, m / (n + 1)), s.dir, r, p); }
      });
      g.setAttribute("position", new T.Float32BufferAttribute(gp, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(gn, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(gu, 2)); g.setIndex(gi);
      push(g, M.identity(), 0xa9b1b6, { p, k, l: [1, .3] }); return u;
    };
    const wheel = (x, y, z, r, axis = "y") => { const d = axis === "y" ? UP.clone() : new T.Vector3(0, 0, 1), at = new T.Vector3(x, y, z); hoop(at, d, r, r * .12, INK, { l: SATIN }, 20); rod(at.toArray(), at.clone().addScaledVector(d, -r * 1.6).toArray(), r * .12, GREY, { l: METAL }, r * .12, 8);
      for (let i = 0; i < 2; i++) { const s = axis === "y" ? [i ? r : 0, 0, i ? 0 : r] : [i ? r : 0, i ? 0 : r, 0]; rod([x - s[0], y - s[1], z - s[2]], [x + s[0], y + s[1], z + s[2]], r * .08, INK, { l: SATIN }, r * .08, 6); } };
    /* welded base frame: two long beams, cross members */
    const frame = (x, z, w, d, h, n, y = 0) => { const o = { p: 10, l: [.55, .42] }, b = h * .72, c = 0x4a5257; for (const s of [-1, 1]) box(x, y, z + s * (d - b) / 2, w, h, b, c, o, .03); for (let i = 0; i < n; i++) { const X = x - w / 2 + b / 2 + (w - b) * i / (n - 1); box(X, y + .02, z, b, h - .04, d - 2 * b, c, o, .03); if (i === 0 || i === n - 1) for (const s of [-1, 1]) joints.push({ at: new T.Vector3(X, y + h, z + s * (d / 2 - b)), dir: new T.Vector3(0, 1, 0), r: b * .5, p: 10, flat: 1 }); } };

    const Y = 3.2; /* height of the mains */
    /* ---- ground ---- */
    box(-.2, -.7, .1, 53, .7, 34.8, 0x2b3236, { l: [.1, .5] }, .16); box(-.2, -1.1, .1, 52, .4, 33.8, 0x0d1012, {}, .1);
    box(5.4, 0, 7.8, 27.4, .22, 15.6, 0x59646a, { l: [.1, .45] }, .08); /* server hall floor */
    box(-15.8, 0, -12.7, 18.4, .14, 7.6, 0x475156, {}, .05); box(17.6, 0, -13.1, 15.8, .14, 6.6, 0x475156, {}, .05); box(-18.6, 0, 10, 12.4, .14, 8.4, 0x475156, {}, .05); box(5.4, 0, -12.4, 7.4, .14, 7, 0x475156, {}, .05);

    /* ---- chillers ---- */
    [-20.6, -15.7, -10.8].forEach(cx => {
      frame(cx, -12.7, 3.7, 6.4, .34, 3, .14);
      [-.92, .92].forEach((dx, i) => { const x = cx + dx, y = 1.42; rod([x, y, -15.4], [x, y, -10], .84, i ? 0xdfe4e6 : WHITE, { l: PAINT }, .84, 40); rod([x, y, -15.8], [x, y, -15.4], .9, DARK, { l: SATIN }, .9, 40); rod([x, y, -10], [x, y, -9.72], .9, DARK, { l: SATIN }, .9, 40); [-14, -11.4].forEach(z => box(x, .46, z, 1.3, .5, .3, GREY, { l: SATIN })); });
      rod([cx, 2.72, -14.6], [cx, 2.72, -12.2], .56, DARK, { l: SATIN }, .56, 32); rod([cx, 2.72, -12.2], [cx, 2.72, -11.5], .72, PALE, { l: PAINT }, .5, 32); rod([cx - .4, 2.2, -11.9], [cx - .92, 2, -11.9], .2, GREY, { l: METAL }); rod([cx + .3, 2.72, -14.2], [cx + .92, 2.1, -14.2], .22, GREY, { l: METAL });
      box(cx + 1.98, 1.3, -11.2, .34, 1.5, 1.1, WHITE, { l: PAINT }); box(cx + 2.16, 2.05, -11.2, .03, .5, .7, BLUE, { k: 5, l: SATIN }, .005);
      /* part 1: reducers into the supply main */
      rod([cx - .92, 1.42, -9.72], [cx - .92, 1.42, -9.3], .6, STEEL, { p: 1, l: METAL }, .6, 28); flange(new T.Vector3(cx - .92, 1.42, -9.22), new T.Vector3(0, 0, 1), .56, 1);
      rod([cx - .92, 1.42, -9.05], [cx - .92, 1.42, -8.4], .56, STEEL, { p: 1, l: METAL }, .36, 28);
      pipe([[cx - .92, 1.42, -8.36], [cx - .92, 1.42, -7], [cx - .92, Y - .62, -7]], .36, { p: 1, k: 1, bend: .62 });
      rod([cx + .92, 4.2, -8.7], [cx + .92, 3.84, -8.7], .46, 0xa9b1b6, { p: 1, l: METAL }, .46, 28); flange(new T.Vector3(cx + .92, 3.76, -8.7), new T.Vector3(0, -1, 0), .46, 1); rod([cx + .92, 3.64, -8.7], [cx + .92, 2.94, -8.7], .46, STEEL, { p: 1, l: METAL }, .33, 28);
      pipe([[cx + .92, 2.9, -8.7], [cx + .92, 1.42, -8.7], [cx + .92, 1.42, -9.72]], .33, { p: 1, k: 2, bend: .6 });
    });

    /* ---- part 3: main headers ---- */
    pipe([[-23, Y, -7], [21.9, Y, -7], [21.9, Y, -.6]], .62, { p: 3, k: 1, every: 7.4 });
    pipe([[20.7, Y, -.6], [20.7, Y, -5], [-11, Y, -5], [-11, Y, 10], [-11, 1.5, 10], [-13.2, 1.5, 10]], .62, { p: 3, k: 2, bend: .84, every: 7.4 });
    pipe([[-24.6, 4.4, 4.2], [-24.6, 4.4, -8.7], [-9, 4.4, -8.7]], .5, { p: 3, k: 2, every: 6.4 });
    /* pipe rack */
    const post = (x, z, h, w = .2) => box(x, 0, z, w, h, w, PALE, { l: SATIN }, .03);
    [-19, -13, -7.8, -1, 8.4, 14.6, 19.4].forEach(x => { post(x, -7.9, Y - .74); post(x, -4.1, Y - .74); box(x, Y - .86, -6, .26, .22, 4.1, PALE, { l: SATIN }, .03); });
    [0, 5.4].forEach(z => { post(-11.9, z, Y - .74); post(-10.1, z, Y - .74); box(-11, Y - .86, z, 2, .22, .26, PALE, { l: SATIN }, .03); });
    [2, -3].forEach(z => { post(-24.6, z, 3.86, .24); }); [-22.8, -18.2, -13.2].forEach(x => post(x, -8.7, 3.86, .2));
    [-2.6].forEach(z => { post(21.9, z, Y - .7); post(20.7, z, Y - .7); });

    /* ---- part 2: plate heat exchangers and their double-flanged spools ---- */
    [-4.8, -1.2].forEach(x => {
      frame(x, -12.2, 1.9, 4.2, .26, 2, .0); box(x, .26, -10.5, 1.7, 3.7, .26, WHITE, { l: PAINT }); box(x, .26, -14, 1.7, 3.7, .26, WHITE, { l: PAINT });
      for (let i = 0; i < 22; i++) box(x, .5, -13.7 + i * .142, 1.36, 3.1, .08, i % 2 ? 0x9aa3a8 : 0x5f686d, { l: [.9, .32] }, .02);
      [[-.72, 3.7], [.72, 3.7], [-.72, .5], [.72, .5]].forEach(([dx, y]) => rod([x + dx, y, -14.3], [x + dx, y, -10.1], .06, GREY, { l: METAL }, .06, 8));
      flange(new T.Vector3(x - .4, Y, -10.2), new T.Vector3(0, 0, 1), .3, 2); rod([x - .4, Y, -10.1], [x - .4, Y, -9.3], .3, STEEL, { p: 2, l: METAL }, .4, 26); flange(new T.Vector3(x - .4, Y, -9.2), new T.Vector3(0, 0, 1), .4, 2); pipe([[x - .4, Y, -7.4], [x - .4, Y, -9.1]].reverse(), .4, { p: 2, k: 1, ends: false }); flange(new T.Vector3(x - .4, Y, -7.86), new T.Vector3(0, 0, 1), .4, 2);
      flange(new T.Vector3(x + .4, 1.1, -10.2), new T.Vector3(0, 0, 1), .3, 2); pipe([[x + .4, 2.5, -5], [x + .4, 1.1, -5], [x + .4, 1.1, -10.1]], .3, { p: 2, k: 2, bend: .55 });
    });

    /* ---- part 7: mechanical room routing ---- */
    [3, 4.75, 6.5].forEach((x, i) => pipe([[x, Y, -7.5], [x, Y, -10.6], [x, .95, -10.6], [x, .95, -13.4], [x, 4.1, -13.4], [x + .9, 4.1, -13.4], [x + .9, 4.1, -11.6], [x + .9, 1.05, -11.6], [x + .9, 1.05, -5], [x + .9, 2.5, -5]], .23, { p: 7, k: i === 1 ? 2 : 1, bend: .42 }));
    [[2.1, -15.5], [8.7, -15.5], [2.1, -9.3], [8.7, -9.3]].forEach(([x, z]) => box(x, 0, z, .16, 4.8, .16, WHITE, { l: SATIN }, .03)); [-15.5, -9.3].forEach(z => box(5.4, 4.7, z, 6.76, .16, .16, WHITE, { l: SATIN }, .03)); [2.1, 8.7].forEach(x => box(x, 4.7, -12.4, .16, .16, 6.36, WHITE, { l: SATIN }, .03));

    /* ---- cooling towers and part 5: condenser headers ---- */
    [12.6, 17.6, 22.6].forEach(x => {
      box(x, .14, -13.3, 4.5, 5.5, 5.4, WHITE, { l: PAINT }, .1); for (let i = 0; i < 9; i++) box(x, .55 + i * .24, -10.56, 3.9, .1, .16, i % 1 ? GREY : 0x59636a, { l: SATIN }, .02); box(x, .4, -10.62, 4.1, 2.4, .06, INK, {}, .01);
      for (let i = 0; i < 9; i++) box(x - 2.24, .55 + i * .24, -13.3, .16, .1, 4.6, 0x59636a, { l: SATIN }, .02); box(x - 2.2, .4, -13.3, .06, 2.4, 4.8, INK, {}, .01);
      const g = new T.LatheGeometry([[1.72, 0], [1.6, .7], [1.7, 1.5], [1.82, 1.5], [1.74, .7], [1.9, 0]].map(a => new T.Vector2(...a)), 48); push(g, M.makeTranslation(x, 5.64, -13.3), 0xdde2e4, { l: PAINT }); rod([x, 5.65, -13.3], [x, 5.68, -13.3], 1.7, INK, {}, 1.7, 40); fans.push([x, 6.66, -13.3, 1.52, 1]);
      pipe([[x - 1, 4.8, -9.2], [x - 1, 4.8, -10.6]], .34, { p: 5, k: 2 }); pipe([[x + 1, .95, -10.6], [x + 1, .95, -9.2]], .34, { p: 5, k: 1 });
    });
    pipe([[9.9, .1, -9.2], [9.9, 4.8, -9.2], [24.2, 4.8, -9.2]], .5, { p: 5, k: 2, every: 6 }); pipe([[24.2, .95, -9.2], [11.1, .95, -9.2]], .5, { p: 5, k: 1, every: 6 });
    /* the condenser loop crosses to the chillers in a floor channel */
    box(-6.2, 0, -8.06, 31.6, .05, .74, 0x12171a, { l: [.2, .3] }, .01); pipe([[-21.6, .1, -7.92], [9.5, .1, -7.92]], .085, { p: 5, k: 2, ends: false }); pipe([[9.5, .1, -8.2], [-21.6, .1, -8.2]], .085, { p: 5, k: 1, ends: false });
    rod([9.9, 0, -9.2], [9.9, .16, -9.2], .82, 0xe3e8ea, { p: 5, l: [.55, .4] }, .82, 28); rod([11.1, .1, -9.2], [11.1, .6, -9.2], .4, 0xa9b1b6, { p: 5, l: METAL }, .4, 24); rod([11.1, 0, -9.2], [11.1, .16, -9.2], .7, 0xe3e8ea, { p: 5, l: [.55, .4] }, .7, 28);
    [13.9, 18.9, 24].forEach(x => post(x, -9.2, 4.24, .2));

    /* ---- server hall ---- */
    const F = .22; box(-8.2, F, 7.8, .18, 2.9, 15.4, WHITE, {}, .04); box(5.4, F, .18, 27.2, 2.9, .18, WHITE, {}, .04);
    for (let i = 0; i < 6; i++) { const x = -5.6 + i * 4.1; if (i < 6) { box(x, F, 1.36, 3.3, 2.45, 1.5, 0xdfe4e6, { l: PAINT }); box(x, F + .3, 2.13, 2.9, 1.7, .04, DARK, { l: SATIN }, .01); for (let j = 0; j < 7; j++) box(x, F + .42 + j * .22, 2.16, 2.8, .06, .05, GREY, { l: SATIN }, .01); rod([x, F + 2.44, 1.36], [x, F + 2.5, 1.36], .58, INK, {}, .58, 28); hoop(new T.Vector3(x, F + 2.5, 1.36), UP, .6, .05, PALE, { l: SATIN }); fans.push([x, F + 2.53, 1.36, .54, 2]); } }
    const face = new T.PlaneGeometry(1, 1), RM = new T.Matrix4();
    [4.4, 7.6, 10.8, 14].forEach((z, row) => { for (let i = 0; i < 27; i++) { const x = -4.2 + i * .76, h = 2.25; box(x, F, z, .7, h, 1.3, i % 9 === 8 ? 0x2d3336 : 0x1c2023, { l: SATIN }, .035); M.compose(new T.Vector3(x, F + h / 2, z + .656), Q.identity(), new T.Vector3(.58, h - .2, 1)); push(face, M, 0x08090a, { k: 3, l: SATIN, b: null }); const s = B.length - 12; for (let j = 0; j < 4; j++) B[s + j * 3 + 2] = row * 31 + i + 1; } });

    /* ---- part 4: branched distribution headers over the racks ---- */
    pipe([[-6.4, Y + .5, -7], [-6.4, 4.8, -7], [-6.4, 4.8, 14.3]], .32, { p: 4, k: 1, bend: .6, every: 5.6 }); pipe([[18.4, 4.8, 15.1], [18.4, 4.8, -5], [18.4, Y + .5, -5]], .32, { p: 4, k: 2, bend: .6, every: 5.6 });
    [1.5, 4.4, 7.6, 10.8, 14].forEach((z, row) => { const a = z - .42, b = z + .42, n = row ? 7 : 6, foot = F + (row ? 2.3 : 2.45); /* cold in at the back of each row, warm out at the front */
      pipe([[-6.4, 4.8, a], [16.4, 4.8, a]], .17, { p: 4, k: 1, every: 7.6 }); pipe([[-4.9, 4.8, b], [18.4, 4.8, b]], .17, { p: 4, k: 2, every: 7.6 });
      for (let j = 0; j < n; j++) { const x = row ? -3.6 + j * 3.1 : -5.6 + j * 4.1; [[x - .3, a, 1], [x + .3, b, 2]].forEach(([X, Z, k]) => { pipe(k === 1 ? [[X, 4.7, Z], [X, foot, Z]] : [[X, foot, Z], [X, 4.7, Z]], .075, { p: 4, k, ends: false }); rod([X, 4.5, Z], [X, 4.6, Z], .13, 0xe3e8ea, { p: 4, l: [.55, .4] }, .13, 12); }); } });
    [2.6, 9.2, 15].forEach(z => { box(-6.4, F, z, .16, 4.26, .16, PALE, { l: SATIN }, .03); box(18.4, F, z, .16, 4.26, .16, PALE, { l: SATIN }, .03); });

    /* ---- coolant distribution units and part 6: their headers ---- */
    [2.2, 5.6, 9, 12.4].forEach(z => {
      frame(21.4, z, 2.7, 2.7, .2, 2, .0); box(21.4, .2, z, 2.5, 2.3, 2.5, WHITE, { l: PAINT }, .1); box(20.13, .5, z, .04, 1.7, 2, 0x31383b, { l: SATIN }, .01); box(20.1, 1.62, z + .5, .03, .34, .56, BLUE, { k: 5, l: SATIN }, .005); for (let j = 0; j < 5; j++) box(20.1, .62 + j * .16, z, .04, .05, 1.8, GREY, { l: SATIN }, .01);
      box(21.4, .5, z + 1.27, 2, 1.7, .04, 0x31383b, { l: SATIN }, .01);
      [21.9, 20.9].forEach((x, i) => { pipe(i ? [[x, 2.5, z - .4], [x, Y, z - .4]] : [[x, Y, z + .4], [x, 2.5, z + .4]], .11, { p: 6, k: i ? 2 : 1 }); wheel(x + (i ? -.3 : .3), 2.86, z + (i ? -.4 : .4), .13, "z"); });
    });
    rod([21.9, Y, -.5], [21.9, Y, .3], .62, STEEL, { p: 6, l: METAL }, .2, 26); rod([20.9, Y, .3], [20.7, Y, -.5], .2, STEEL, { p: 6, l: METAL }, .62, 26);
    pipe([[21.9, Y, .3], [21.9, Y, 14.2]], .2, { p: 6, k: 1, every: 3.3 }); pipe([[20.9, Y, 14.2], [20.9, Y, .3]], .2, { p: 6, k: 2, every: 3.3 });

    /* ---- pump skid: frame (10), pumps, part 8: suction and discharge manifolds ---- */
    frame(-18.4, 10, 10.6, 7.2, .42, 5, .14);
    [8.2, 11.8].forEach(z => {
      const y = 1.5; box(-19.2, .56, z, 6, .16, 1.7, 0x4a5257, { p: 10, l: [.55, .42] }, .03); box(-21, .72, z, 1.8, .2, 1.3, GREY, { l: SATIN }); box(-17.5, .72, z, .8, .3, 1, GREY, { l: SATIN });
      rod([-22.4, y, z], [-19.6, y, z], .66, BLUE, { l: PAINT }, .66, 36); for (let i = 0; i < 12; i++) rod([-22.1 + i * .2, y, z], [-22.05 + i * .2, y, z], .74, 0x1a5ae0, { l: PAINT }, .74, 28); rod([-22.7, y, z], [-22.4, y, z], .5, DARK, { l: SATIN }, .68, 32); box(-21, y + .62, z, .8, .36, .6, 0x1a5ae0, { l: PAINT });
      rod([-19.6, y, z], [-18.5, y, z], .16, GREY, { l: METAL }, .16, 16); box(-19.05, y - .36, z, .8, .72, .8, 0xffffff, { l: PAINT }, .1);
      rod([-18.3, y, z], [-17, y, z], .34, 0x1a5ae0, { l: PAINT }, .34, 24); rod([-17.95, y, z], [-17.25, y, z], .86, BLUE, { l: PAINT }, .86, 40); hoop(new T.Vector3(-17.6, y, z), new T.Vector3(1, 0, 0), .78, .2, BLUE, { l: PAINT }, 36);
      pipe([[-14.4, y, z], [-16.9, y, z]], .36, { p: 8, k: 2 }); wheel(-15.6, y + .95, z, .32);
      pipe([[-17.6, y + .8, z], [-17.6, 4, z]], .32, { p: 8, k: 2 }); wheel(-17.6 - .72, 3.1, z, .28, "z");
    });
    pipe([[-13.2, 1.5, 10], [-14.4, 1.5, 10]], .5, { p: 8, k: 2, ends: false }); pipe([[-14.4, 1.5, 10], [-14.4, 1.5, 7.2]], .46, { p: 8, k: 2 }); pipe([[-14.4, 1.5, 10], [-14.4, 1.5, 12.8]], .46, { p: 8, k: 2 });
    pipe([[-17.6, 4.4, 12.8], [-17.6, 4.4, 4.2], [-24.6, 4.4, 4.2]], .46, { p: 8, k: 2, bend: .9, every: 3.4 }); post(-20.8, 4.2, 3.9, .22);

    /* ---- part 9: instrument lines, gauges and the panel ---- */
    [0, 1, 2].forEach(i => pipe([[-12.4, .42 + i * .24, 16.2], [25, .42 + i * .24, 16.2], [25, .42 + i * .24, 14.6 - i * .3]], .075, { p: 9, k: i === 1 ? 2 : 1, bend: .3, ends: false, join: false }));
    for (let i = 0; i < 9; i++) { const x = -10 + i * 4.2; box(x, 0, 16.42, .12, 1.02, .12, GREY, { l: SATIN }, .02); box(x, .3, 16.34, .3, .72, .06, PALE, { l: SATIN }, .01); for (let j = 0; j < 3; j++) joints.push({ at: new T.Vector3(x + 1.1, .42 + j * .24, 16.2), dir: new T.Vector3(1, 0, 0), r: .085, p: 9 });
      if (i % 2 === 0) { const g = x + 2.1; rod([g, .9, 16.2], [g, 1.5, 16.2], .04, STEEL, { p: 9, l: METAL }, .04, 8); rod([g, 1.74, 16.1], [g, 1.74, 16.32], .3, STEEL, { p: 9, l: METAL }, .3, 28); rod([g, 1.74, 16.32], [g, 1.74, 16.33], .25, 0xffffff, { p: 9 }, .25, 28); rod([g, 1.74, 16.34], [g + .13, 1.88, 16.34], .022, 0xd8321f, { p: 9 }, .012, 6); } }
    box(-13.2, 0, 16.2, 1.5, 2, .5, WHITE, { p: 9, l: PAINT }, .06); box(-13.2, 1.1, 16.46, 1.1, .6, .03, BLUE, { p: 9, k: 5, l: SATIN }, .005);

    /* order the joints of each part so the weld runs along it; then lay the beads */
    for (let p = 1; p <= 10; p++) { const l = joints.filter(j => j.p === p); l.forEach(j => { j.o = j.at.x * .8 + j.at.z * .35 - j.at.y * .4; }); l.sort((a, b) => a.o - b.o).forEach((j, i) => { j.w = l.length > 1 ? i / (l.length - 1) : 0; }); }
    joints.forEach(j => { const o = { p: j.p, k: 4, l: [1, .3], b: [0, 0, j.w] }; if (j.flat) box(j.at.x, j.at.y - .03, j.at.z, j.r * 2.1, .07, .1, 0xdadfe2, o, .02); else (j[0] ? [j[0], j[1]] : [j.at]).forEach(q => hoop(q, j.dir, j.r * 1.03, Math.max(.022, j.r * .085), 0xe6eaec, o, j.r > .3 ? 28 : 14)); });

    const g = new T.BufferGeometry(); const at = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s));
    at("position", P, 3); at("normal", N, 3); at("color", C, 3); at("aA", A, 4); at("aB", B, 3); g.setIndex(I);

    /* one fan rotor */
    const f = []; const fp = P.length, fi = I.length; const n0 = [P.length, N.length, C.length, A.length, B.length];
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; const w = new T.PlaneGeometry(.78, .3); w.rotateX(-Math.PI / 2 + .42); w.translate(.58, 0, 0); push(w, M.makeRotationY(a), 0xb9c1c5, { l: SATIN }); } rod([0, -.06, 0], [0, .08, 0], .2, 0x2a3033, { l: SATIN }, .2, 20);
    const r = new T.BufferGeometry(), o = n0[0] / 3; r.setAttribute("position", new T.Float32BufferAttribute(P.slice(n0[0]), 3)); r.setAttribute("normal", new T.Float32BufferAttribute(N.slice(n0[1]), 3)); r.setAttribute("color", new T.Float32BufferAttribute(C.slice(n0[2]), 3)); r.setAttribute("aA", new T.Float32BufferAttribute(A.slice(n0[3]), 4)); r.setAttribute("aB", new T.Float32BufferAttribute(B.slice(n0[4]), 3)); r.setIndex(I.slice(fi).map(i => i - o));
    return model = { world: g, rotor: r, fans, joints };
  };

  const init = ({ canvas, calm, onFrame }) => {
    const T = window.THREE; if (!T) return null;
    let gl; try { gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" }); } catch (e) { return null; }
    if (!gl.capabilities.isWebGL2) { gl.dispose(); return null; }
    gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
    const { world, rotor, fans, joints } = build(T), scene = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, 10, 400);

    /* light: a cool studio with long softboxes, and one sun for the shadows */
    { const s = new T.Scene(); s.background = new T.Color(0x1b2024); const l = (w, h, x, y, z, k, c = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
      l(16, 5, 0, 11, 2, 5); l(5, 14, -11, 4, 5, 3.2); l(18, 2, 2, 5, 12, 2.6); l(6, 10, 11, 3, -4, 1.6, 0xbfd6ff); l(20, 6, 0, -9, 0, .25);
      const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(s, .03).texture; pm.dispose(); }
    const sun = new T.DirectionalLight(0xffffff, 2.5); sun.position.set(-26, 40, 24); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; sun.shadow.radius = 3; Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 30, bottom: -30, near: 5, far: 110 }); scene.add(sun, sun.target);

    const U = { uT: { value: 0 }, uFlow: { value: 0 }, uOn: { value: new Float32Array(11) }, uDim: { value: 0 }, uSel: { value: 0 }, uIgn: { value: 9 }, uCut: { value: 1e3 }, uReg: { value: new T.Vector4(-26, -17, 26, 17) }, uRegOn: { value: 0 }, uTone: { value: 0 }, uAir: { value: .3 } };
    const cutter = "float cut=uCut-length(vW.xz-vec2(-20.,12.))*.42;";
    const patch = mat => { mat.onBeforeCompile = s => { Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aA;attribute vec3 aB;varying vec4 vA;varying vec3 vB,vW;").replace("#include <project_vertex>", "#include <project_vertex>\nvA=aA;vB=aB;vec4 wp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;\n#endif\nvW=(modelMatrix*wp).xyz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
        uniform float uT,uFlow,uDim,uSel,uIgn,uCut;uniform float uOn[11];uniform vec4 uReg;uniform float uRegOn,uTone;varying vec4 vA;varying vec3 vB,vW;
        float h1(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}`)
        .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n" + cutter + "if(vW.y>cut)discard;float k=floor(vA.w+.5);float lit=uOn[int(vA.x+.5)];vec2 r0=smoothstep(vec2(-.5),vec2(.5),vW.xz-uReg.xy),r1=smoothstep(vec2(-.5),vec2(.5),uReg.zw-vW.xz);float reg=r0.x*r0.y*r1.x*r1.y;if(k==1.)reg*=1.-.7*max(0.,-uTone);if(k==2.)reg*=1.-.7*max(0.,uTone);")
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor=vA.z;").replace("#include <metalnessmap_fragment>", "float metalnessFactor=vA.y;")
        .replace("#include <emissivemap_fragment>", `
        { float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
          if(k==1.||k==2.){                                   /* coolant: light runs through the pipe in the direction of flow */
            vec3 tint=k==1.?vec3(.0,.24,1.):vec3(1.,.09,.03);
            float s=fract(uT*.42-vB.x*.145),s2=fract(uT*.42-vB.x*.145+.5);
            float run=exp(-s*7.)*smoothstep(0.,.03,s)+.45*exp(-s2*9.)*smoothstep(0.,.03,s2);
            float core=pow(nv,1.6);
            diffuseColor.rgb*=mix(vec3(1.),k==1.?vec3(.5,.66,.9):vec3(.9,.6,.55),uFlow*core);
            totalEmissiveRadiance+=tint*core*uFlow*(.22+run*2.4)*(1.+lit*.2)+mix(tint,vec3(1.),.4)*pow(nv,8.)*run*uFlow*(.7-lit*.3);
          } else if(k==3.){                                   /* server lights */
            vec2 g=vec2(2.,13.),c=floor(vB.xy*g),q=fract(vB.xy*g);
            float r=h1(c+vB.z*7.),on=step(.55,r),bl=.55+.45*step(.35,h1(c+floor(uT*(1.+r*3.)+r*9.)+vB.z));
            float d=smoothstep(.34,.12,abs(q.y-.5))*smoothstep(.5,.4,abs(q.x-.5));
            totalEmissiveRadiance+=mix(vec3(.05,.42,1.),vec3(.75,.92,1.),step(.86,r))*d*on*bl*1.25*uFlow;
            diffuseColor.rgb+=.02*step(.5,q.y);
          } else if(k==5.)totalEmissiveRadiance+=vec3(.05,.35,1.)*(.7+.3*sin(uT*1.3+vW.x))*uFlow;
          else if(k==4.&&abs(vA.x-uSel)<.5){                  /* weld beads: arc, then cooling metal */
            float t=uIgn-vB.z*1.7;
            float on=step(0.,t);
            totalEmissiveRadiance+=on*(vec3(3.4,3.9,4.6)*exp(-t*7.)+vec3(3.2,.75,.12)*exp(-t*1.15)+vec3(.9,.16,.03)*.55);
          }
          totalEmissiveRadiance+=lit*uDim*pow(1.-nv,3.)*vec3(.35,.55,.8)*(k==1.||k==2.?.16:.5);
          float e=cut-vW.y;totalEmissiveRadiance+=exp(-max(e,0.)*7.)*vec3(.35,.75,1.5)*3.;
        }`)
        .replace("#include <opaque_fragment>", "outgoingLight*=mix(1.,mix(.13,1.12,lit),uDim)*mix(1.,mix(.15,1.06,reg),uRegOn);\n#include <opaque_fragment>"); }; return mat; };
    const mat = patch(new T.MeshStandardMaterial({ vertexColors: true, envMapIntensity: .8 }));
    const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); depth.onBeforeCompile = s => { s.uniforms.uCut = U.uCut; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <project_vertex>", "#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uCut;varying vec3 vW;").replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n" + cutter + "if(vW.y>cut)discard;"); };
    const mesh = new T.Mesh(world, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = depth; mesh.frustumCulled = false; scene.add(mesh);
    const spin = new T.InstancedMesh(rotor, patch(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, envMapIntensity: .8 })), fans.length); spin.frustumCulled = false; scene.add(spin);

    /* glass round the hall and the mechanical room */
    const glass = new T.MeshStandardMaterial({ color: 0xbfd8ea, metalness: .1, roughness: .05, transparent: true, opacity: .1, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.4 });
    const pane = (x, y, z, w, h, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), glass); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
    const panes = [pane(5.4, 1.67, 15.5, 27.2, 2.9, 0), pane(19, 1.67, 7.8, 15.4, 2.9, Math.PI / 2), pane(5.4, 2.4, -9.3, 6.5, 4.6, 0), pane(2.1, 2.4, -12.4, 6.1, 4.6, Math.PI / 2), pane(8.7, 2.4, -12.4, 6.1, 4.6, Math.PI / 2)];

    /* sparks at each joint, and vapour over the towers */
    const pt = (n, fill, vs, fs) => { const g = new T.BufferGeometry(), p = [], a = [], b = []; for (let i = 0; i < n; i++) fill(i, p, a, b); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("a", new T.Float32BufferAttribute(a, 4)); g.setAttribute("b", new T.Float32BufferAttribute(b, 3));
      const m = new T.Points(g, new T.ShaderMaterial({ uniforms: Object.assign({ uPx: { value: 1 } }, U), vertexShader: "uniform float uT,uSel,uIgn,uPx,uFlow,uDim,uRegOn,uAir;attribute vec4 a;attribute vec3 b;varying vec3 vC;" + vs, fragmentShader: "varying vec3 vC;" + fs, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); m.frustumCulled = false; scene.add(m); return m; };
    const PER = 9, rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(11);
    const sparks = pt(joints.length * PER, (i, p, a, b) => { const j = joints[i / PER | 0]; p.push(j.at.x, j.at.y, j.at.z); a.push(j.p, j.w, rnd(), .45 + rnd() * .5); const f = rnd() * TAU, s = 1.2 + rnd() * 2.6; b.push(Math.cos(f) * s, 1.4 + rnd() * 3.2, Math.sin(f) * s); },
      "void main(){float t=uIgn-a.y*1.7-a.z*.3;float on=step(abs(a.x-uSel),.5)*step(0.,t)*step(t,a.w);vec3 p=position+b*t+vec3(0.,-4.6,0.)*t*t;float f=1.-t/a.w;vC=mix(vec3(1.,.35,.05),vec3(1.,.95,.85),f)*f*on;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=on*uPx*(1.6+3.*f);}",
      "void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC,1.)*smoothstep(.5,.1,d);}");
    const mist = pt(54, (i, p, a, b) => { p.push([12.6, 17.6, 22.6][i % 3] + (rnd() - .5) * 1.6, 7.1, -13.3 + (rnd() - .5) * 1.6); a.push(rnd(), rnd(), rnd(), .8 + rnd() * .5); b.push((rnd() - .3) * 1.6, 5.2, (rnd() - .5) * 1.2); },
      "void main(){float t=fract(uT*.11*a.w+a.x);vec3 p=position+b*t+vec3(sin(uT*.5+a.y*9.)*.3*t,0.,0.);vC=vec3(.62,.72,.8)*sin(t*3.1416)*.05*uFlow*(1.-uDim*.8);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=uPx*(26.+90.*t)*(90./-m.z);}",
      "void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*pow(max(0.,1.-d*d),2.),1.);}");

    /* air in the hall: cool from the CRAH units along the floor, warm off the racks and back over the top */
    const rows = [4.4, 7.6, 10.8, 14], air = pt(300, (i, p, a, b) => { const hot = i % 3 > 0; if (hot) { p.push(-4.4 + rnd() * 20.4, 2.5, rows[i % 4] + .5 + rnd() * .5); b.push((rnd() - .5) * .8, 2.4 + rnd() * .9, -1.2 - rnd() * 1.6); } else { p.push(-6.4 + rnd() * 22.6, .55 + rnd() * .3, 2.4); b.push((rnd() - .5) * 1.4, .25, 11.5 + rnd() * 1.5); } a.push(rnd(), hot ? 1 : 0, .6 + rnd() * .8, .7 + rnd() * .6); },
      "void main(){float t=fract(uT*(a.y>.5?.24:.13)*a.z+a.x);vec3 p=position+b*t+vec3(sin(uT*.8+a.x*30.)*.25*t,0.,0.);vC=(a.y>.5?mix(vec3(1.,.2,.05),vec3(1.,.42,.22),t):vec3(.1,.42,1.))*sin(t*3.1416)*uAir*.3*uFlow*(1.-uDim*.9);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=uPx*a.w*(a.y>.5?15.+22.*t:20.)*(90./-m.z);}",
      "void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*pow(max(0.,1.-d*d),1.6),1.);}");

    /* ---- camera ---- */
    const now = { at: new T.Vector3(...HOME.at), d: 120, az: HOME.az, el: HOME.el }, from = {}, to = {}; let k = 1, dur = 1.6, sel = 0, beat = 0, homeD = 120, W = 1, H = 1, off = 0, turn = { az: 0, el: 0, vaz: 0 }, alive = true, raf = 0, last = 0, live = false, slow = 0, ratio = Math.min(devicePixelRatio || 1, 2), intro = null, swing = 0;
    const eye = new T.Vector3(), q = new T.Vector3(), copy = (a, b) => { a.at = b.at.clone(); a.d = b.d; a.az = b.az; a.el = b.el; };
    const aim = s => { const az = s.az + turn.az + swing, el = Math.max(.16, Math.min(1.25, s.el + turn.el)); eye.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(s.d).add(s.at); cam.position.copy(eye); cam.lookAt(s.at); cam.updateMatrixWorld(); };
    const corners = []; for (const x of [-26.7, 26.3]) for (const z of [-17.3, 17.5]) for (const y of [-1.5, 3]) corners.push([x, y, z]); corners.push([12.6, 7.6, -13.3], [24.6, 7.6, -13.3], [-22, 5, -15]);
    /* the whole site always fits the free part of the stage */
    const fit = () => { let lo = 40, hi = 900; const fw = W - off, s = { at: new T.Vector3(...HOME.at), az: HOME.az, el: HOME.el }, sw = swing, t = turn; swing = 0; turn = { az: 0, el: 0 };
      cam.clearViewOffset(); cam.aspect = fw / H; cam.updateProjectionMatrix();
      for (let i = 0; i < 18; i++) { s.d = (lo + hi) / 2; aim(s); corners.every(c => { q.set(...c).project(cam); return Math.abs(q.x) < .97 && Math.abs(q.y) < .94; }) ? hi = s.d : lo = s.d; }
      homeD = hi; swing = sw; turn = t; cam.aspect = fw / H; cam.setViewOffset(fw, H, -off, 0, W, H); cam.updateProjectionMatrix(); };
    const goal = i => { if (beat) { const p = BEATS[beat - 1], f = Math.max(1, 1.02 / Math.min(1.02, (W - off) / H)); to.at = new T.Vector3(...p.at); to.d = p.d * f * 1.18; to.az = p.az; to.el = p.el; } else if (!i) { to.at = new T.Vector3(...HOME.at); to.d = homeD; to.az = HOME.az; to.el = HOME.el; } else { const p = PINS[i - 1], f = Math.max(1, .92 / Math.min(1, (W - off) / H)); to.at = new T.Vector3(...p.at); to.d = p.d * f * 1.18; to.az = p.az; to.el = p.el; } };
    const size = shift => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; W = w; H = h; off = shift || 0; gl.setPixelRatio(ratio); gl.setSize(w, h, false); fit(); goal(sel); if (k >= 1) { copy(now, to); } sparks.material.uniforms.uPx.value = mist.material.uniforms.uPx.value = air.material.uniforms.uPx.value = ratio * Math.max(.75, Math.min(1.3, h / 640)); if (!live) draw(); };
    const settle = f => { const B = beat && BEATS[beat - 1], go = (u, v) => { u.value += (v - u.value) * f; }; if (B) { if (U.uRegOn.value < .02) U.uReg.value.set(...B.reg); else ['x', 'y', 'z', 'w'].forEach((c, i) => { U.uReg.value[c] += (B.reg[i] - U.uReg.value[c]) * f; }); } go(U.uRegOn, B ? 1 : 0); go(U.uTone, B ? B.tone : 0); go(U.uAir, B ? B.air : .3); };
    const select = (i, jump, b = 0) => { sel = i; beat = b; goal(i); turn.vaz = 0; if (jump || calm.matches) { copy(now, to); k = 1; turn.az = turn.el = 0; U.uDim.value = i ? 1 : 0; settle(1); U.uOn.value.fill(0); U.uOn.value[i] = i ? 1 : 0; U.uSel.value = i; U.uIgn.value = 9; if (!live) draw(); return; }
      /* fold any turn the viewer made into the start of the flight */
      from.at = now.at.clone(); from.d = now.d; from.az = now.az + turn.az; from.el = now.el + turn.el; turn.az = turn.el = 0; k = 0; dur = b ? 2 : i ? 1.7 : 1.5; U.uSel.value = i; U.uIgn.value = -.75; };

    const m4 = new T.Matrix4(), qt = new T.Quaternion(), up = new T.Vector3(0, 1, 0), sc = new T.Vector3(), ps = new T.Vector3();
    const pose = t => { fans.forEach(([x, y, z, r, s], i) => spin.setMatrixAt(i, m4.compose(ps.set(x, y, z), qt.setFromAxisAngle(up, t * (s === 1 ? 3.4 : 7) * U.uFlow.value + i), sc.set(r, r, r)))); spin.instanceMatrix.needsUpdate = true; };
    const project = a => { q.set(...a).project(cam); return [(q.x * .5 + .5) * W, (-q.y * .5 + .5) * H]; };
    const draw = () => { if (!alive) return; aim(now); pose(U.uT.value); glass.opacity = .1 * (1 - .8 * Math.max(U.uDim.value, U.uRegOn.value)) * U.uFlow.value; gl.render(scene, cam); onFrame && onFrame({ pins: PINS.map(p => project(p.at)), places: PLACES.map(p => project(p[1])), W, H }); };
    const ease = t => t * t * t * (t * (6 * t - 15) + 10);
    const tick = ms => {
      raf = 0; if (!canvas.isConnected) return free(); if (!live) return;
      const dt = Math.min(.1, (ms - last) / 1000 || .016);
      /* keep it smooth on slower machines: drop the resolution step by step */
      if (last && ms - last < 400) { slow = slow * .95 + (ms - last) * .05; if (slow > 34 && ratio > .8) { ratio = Math.max(.8, ratio * .8); slow = 16; gl.setPixelRatio(ratio); gl.setSize(W, H, false); } } last = ms;
      advance(dt); draw(); raf = requestAnimationFrame(tick);
    };
    const advance = dt => {
      U.uT.value += dt; U.uIgn.value += dt;
      if (intro) { intro.t += dt; const a = Math.min(1, intro.t / 2.6); U.uCut.value = -1.6 + 31 * ease(a) ; U.uFlow.value = Math.max(0, Math.min(1, (intro.t - 1.9) / 1.3)); gl.shadowMap.needsUpdate = true; if (intro.t > 3.3) { U.uCut.value = 1e3; U.uFlow.value = 1; const d = intro.done; intro = null; d && d(); } }
      if (k < 1) { k = Math.min(1, k + dt / dur); const e = ease(k), dip = Math.sin(k * Math.PI) * .12; now.at.lerpVectors(from.at, to.at, e); now.d = (from.d + (to.d - from.d) * e) * (1 + dip); now.az = from.az + (to.az - from.az) * e; now.el = from.el + (to.el - from.el) * e; }
      const f = 1 - Math.exp(-dt * 4.5), on = U.uOn.value; for (let i = 1; i <= 10; i++) on[i] += ((i === sel ? 1 : 0) - on[i]) * f; U.uDim.value += ((sel ? 1 : 0) - U.uDim.value) * f; settle(1 - Math.exp(-dt * 2.6));
      if (!drag) { turn.az += turn.vaz * dt; turn.vaz *= Math.exp(-dt * 3); } swing = Math.sin(U.uT.value * .22) * (sel ? .05 : .07);
    };

    /* drag to turn: sideways on touch, both ways with a mouse */
    let drag = null; const down = e => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, t: e.timeStamp }; canvas.setPointerCapture(e.pointerId); canvas.classList.add("held"); }, move = e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, dt = Math.max(8, e.timeStamp - drag.t) / 1000; const a = Math.max(-1.1, Math.min(1.1, turn.az - dx * .0052)); turn.vaz = (a - turn.az) / dt * .5; turn.az = a; if (e.pointerType === "mouse") turn.el = Math.max(-.35, Math.min(.5, turn.el + dy * .0035)); drag = { x: e.clientX, y: e.clientY, t: e.timeStamp }; if (!live) draw(); }, up_ = () => { drag = null; canvas.classList.remove("held"); };
    canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerup", up_); canvas.addEventListener("pointercancel", up_);
    const free = () => { if (!alive) return; alive = live = false; cancelAnimationFrame(raf); canvas.removeEventListener("pointerdown", down); mat.dispose(); depth.dispose(); glass.dispose(); panes.forEach(p => p.geometry.dispose()); scene.environment.dispose(); gl.dispose(); gl.forceContextLoss(); };
    U.uFlow.value = 1;
    return {
      size, select, free, draw, PLACES,
      intro(done) { U.uCut.value = -2; U.uFlow.value = 0; intro = { t: 0, done }; },
      play(on) { if (!alive || on === live) return; live = on; last = 0; if (on) raf = requestAnimationFrame(tick); else cancelAnimationFrame(raf); },
      step(s) { for (let i = 0; i < s * 30; i++) advance(1 / 30); draw(); },
      still(t) { U.uT.value = t; U.uIgn.value = 2.4; draw(); }, get lost() { return gl.getContext().isContextLost(); }
    };
  };
  return { init, PLACES, BEATS };
})();
