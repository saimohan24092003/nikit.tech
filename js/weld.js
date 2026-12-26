/* Hero scene: an orbital weld on a vertical stainless tube.
   Weld.init({canvas, anchor, onState, onAngle}) -> {run(), stop()}  or null when WebGL is missing.
   The anchor element sets where the tube sits and how wide it is, so CSS stays in charge of layout. */
window.Weld = {
  init({ canvas, anchor, onState, onAngle }) {
    const T = window.THREE;
    if (!T) return null;
    let gl;
    try { gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" }); }
    catch (e) { return null; }
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const LOGO = "data:image/png;base64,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", LOGO_H = 0.3000;
    const TAU = Math.PI * 2, START = 0.56, LAP = 10; /* 360 degrees in 10 s = 36 deg/s, inside the 1-40 deg/s spec */
    gl.toneMapping = T.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.12;

    const scene = new T.Scene();
    const cam = new T.PerspectiveCamera(22, 1, 0.1, 100);
    cam.position.z = 20;

    /* studio: white softboxes, black flags and a yellow surround, so the steel picks up the page colour */
    const studio = new T.Scene();
    const lightBox = (w, h, x, y, z, c, k) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
    };
    studio.background = new T.Color(0x6b5a1c);
    lightBox(5, 16, -9, 2, 5, 0xffffff, 7);
    lightBox(1.2, 16, -3.4, 0, 10, 0xffffff, 2.2);
    lightBox(5, 18, 2.6, 0, 9.5, 0x050505, 1);
    lightBox(2.2, 16, 8, 1, 6, 0xffffff, 5);
    lightBox(6, 16, 10, 0, -3, 0xffc400, 2.4);
    lightBox(7, 16, -9, 0, -5, 0x0a0a0a, 1);
    lightBox(12, 5, 0, 11, 2, 0xffffff, 3);
    const pm = new T.PMREMGenerator(gl);
    scene.environment = pm.fromScene(studio, 0.02).texture;

    const rig = new T.Group(); scene.add(rig);

    /* ---- shared shader state ---- */
    const U = { uDone: { value: 0 }, uHot: { value: 0 }, uStart: { value: START }, uArc: { value: new T.Vector3() } };
    const head = `uniform float uDone,uHot,uStart;uniform vec3 uArc;varying vec3 vP;
      float ang(vec3 p){return mod(atan(p.z,p.x)-uStart,6.2831853);}`;
    const patch = (mat, body) => {
      mat.onBeforeCompile = s => {
        Object.assign(s.uniforms, U);
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP=position;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + head).replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + body);
      };
      return mat;
    };

    /* fine turned lines on the tube */
    const lines = (() => {
      const c = document.createElement("canvas"); c.width = 8; c.height = 1024;
      const x = c.getContext("2d"); let s = 7;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let y = 0; y < 1024; y++) { const v = 206 + rnd() * 34 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(0, y, 8, 1); }
      const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, 9); t.anisotropy = 8; return t;
    })();

    /* ---- tube with a V-groove at y = 0 ---- */
    const prof = [[1, -9], [1, -.13], [1, -.12], [.995, -.117], [.905, -.03], [.9, -.02], [.9, .02], [.905, .03], [.995, .117], [1, .12], [1, .13], [1, 9]];
    const tubeMat = patch(new T.MeshStandardMaterial({ color: 0xd2d5d8, metalness: 1, roughness: .44, roughnessMap: lines }), `
      { float a=ang(vP), behind=uDone-a, d=abs(vP.y);
        float on=smoothstep(.0,.55,behind);
        float n=sin(a*41.)*.006+sin(a*97.+1.)*.004;
        float h=(d+n-.13)/.46;                                   /* heat tint, bead edge outwards */
        vec3 tint=mix(vec3(.50,.56,.66),vec3(.24,.30,.62),smoothstep(.0,.22,h));
        tint=mix(tint,vec3(.52,.26,.50),smoothstep(.2,.4,h));
        tint=mix(tint,vec3(.80,.50,.20),smoothstep(.38,.58,h));
        tint=mix(tint,vec3(.95,.80,.48),smoothstep(.56,.8,h));
        tint=mix(tint,vec3(1.),smoothstep(.78,1.,h));
        diffuseColor.rgb*=mix(vec3(1.),tint,on*.92);
        float da=min(abs(behind),6.2831853-abs(behind));
        float glow=exp(-pow(da/(behind>0.?.5:.1),2.))*exp(-pow(d/.17,2.));
        totalEmissiveRadiance+=uHot*glow*vec3(1.5,.32,.03);
        float r=distance(vP,uArc);
        totalEmissiveRadiance+=uHot*(exp(-r*r*9.)*vec3(1.1,1.3,1.7)+exp(-r*2.)*vec3(.34,.46,.74));
        if(d<.12)diffuseColor.rgb*=.42; }`);
    rig.add(new T.Mesh(new T.LatheGeometry(prof.map(p => new T.Vector2(p[0], p[1])), 220), tubeMat));

    /* ---- bead: overlapping crescents, revealed by draw range ---- */
    const N = 2288, V = 14, DIMES = 104;
    const pos = new Float32Array((N + 1) * (V + 1) * 3), idx = [];
    for (let i = 0, k = 0; i <= N; i++) for (let j = 0; j <= V; j++) {
      const t = i / N, v = j / V * 2 - 1, a = START + t * TAU;
      const ph = t * DIMES - .42 * v * v, s = ph - Math.floor(ph);
      const edge = Math.sqrt(Math.max(0, 1 - v * v));
      const r = .985 + edge * (.056 + .015 * Math.pow(1 - s, 1.5)), y = v * (.142 + .004 * Math.sin(s * Math.PI));
      pos[k++] = Math.cos(a) * r; pos[k++] = y; pos[k++] = Math.sin(a) * r;
      if (i < N && j < V) { const q = i * (V + 1) + j; idx.push(q, q + 1, q + V + 1, q + 1, q + V + 2, q + V + 1); }
    }
    const bg = new T.BufferGeometry();
    bg.setAttribute("position", new T.BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals();
    const beadMat = patch(new T.MeshStandardMaterial({ color: 0xe4e2dd, metalness: 1, roughness: .27, side: T.DoubleSide }), `
      { float behind=uDone-ang(vP);
        float w=sin(ang(vP)*7.)*.5+.5;
        diffuseColor.rgb*=mix(vec3(.93,.84,.66),vec3(.72,.76,.9),w*.6);
        float heat=exp(-max(behind,0.)/.34);
        totalEmissiveRadiance+=uHot*(heat*vec3(1.25,.3,.03)+exp(-max(behind,0.)/.1)*vec3(3.4,2.3,1.1)); }`);
    const bead = new T.Mesh(bg, beadMat); bead.frustumCulled = false; rig.add(bead);

    /* ---- orbital head, true to scale ----
       The tube is 3 inch (88.9 mm), so 1 unit = 44.45 mm. Gas cup 16 mm, torch body 21 mm, ring gear 210 mm, carriage 62 x 58 x 85 mm. */
    const std = (c, m, r) => new T.MeshStandardMaterial({ color: c, metalness: m, roughness: r });
    const black = std(0x17181a, .35, .42), dark = std(0x2b2d31, .85, .34), silver = std(0xb4b9be, .9, .34), yellow = std(0xf2ad00, .0, .5), brass = std(0xc79a45, 1, .3), copper = std(0xc9824a, 1, .3), ceramic = std(0xe9c6ae, 0, .6), white = std(0xf4f4f2, 0, .4);
    const slab = (w, h, d, b, mat) => { /* bevelled box */
      const s = new T.Shape(), x = w / 2 - b, y = h / 2 - b; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
      const g = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 3 }); g.translate(0, 0, -(d - 2 * b) / 2); return new T.Mesh(g, mat);
    };
    const RING = -1.42; /* height of the ring gear below the joint */
    const gear = (() => { /* ring gear the carriage rides on */
      const s = new T.Shape(), n = 96;
      for (let i = 0; i < n; i++) [[0, 2.27], [.45, 2.27], [.55, 2.36], [.95, 2.36]].forEach(([f, r], q) => { const a = (i + f) / n * TAU; s[i || q ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); });
      const h = new T.Path(); h.absarc(0, 0, 1.62, 0, TAU, true); s.holes.push(h);
      const g = new T.ExtrudeGeometry(s, { depth: .22, bevelThickness: .02, bevelSize: .016, bevelSegments: 2, curveSegments: 140 }); g.rotateX(Math.PI / 2); return new T.Mesh(g, dark);
    })();
    gear.position.y = RING + .11; rig.add(gear);
    /* fixed clamp under the ring: housing, guide rail and four self-centring jaws */
    const lathe = (pts, mat, y) => { const m = new T.Mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), 160), mat); m.position.y = y; rig.add(m); return m; };
    lathe([[1.6, -.42], [2.02, -.42], [2.06, -.38], [2.06, -.04], [2.02, 0], [1.6, 0], [1.56, -.04], [1.56, -.38], [1.6, -.42]], black, RING - .12);
    lathe([[1.84, 0], [1.94, 0], [1.94, .05], [1.84, .05], [1.84, 0]], silver, RING + .12);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4, c = Math.cos(a), s = Math.sin(a), arm = (r, w, h, d, y, mat) => { const m = slab(w, h, d, .025, mat); m.position.set(c * r, y, s * r); m.rotation.y = -a; rig.add(m); };
      arm(1.36, .66, .26, .4, RING - .33, silver); arm(1.075, .13, .4, .5, RING - .33, black); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .13, m = new T.Mesh(new T.CylinderGeometry(.05, .05, .05, 16), silver); m.position.set(Math.cos(a) * 1.73, RING + .13, Math.sin(a) * 1.73); rig.add(m); }

    const orb = new T.Group(); rig.add(orb); /* local +x points out through the torch, +z is the direction of travel */
    const put = (m, x, y, z) => { m.position.set(x, y, z); orb.add(m); return m; };
    const tube = (pts, r, mat, n = 48, k = 12) => { const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, k), mat); orb.add(m); return m; };
    /* carriage */
    put(slab(1.4, 1.3, 1.92, .07, black), 2.58, RING - .02, .2);
    put(slab(1.45, .72, 1.97, .06, yellow), 2.58, RING + .17, .2);
    put(slab(.06, .2, 1.3, .015, dark), 3.29, RING - .42, .2);
    for (const z of [-.62, 1.02]) for (const y of [-.05, .4]) { const m = new T.Mesh(new T.CylinderGeometry(.04, .04, .03, 14), dark); m.rotation.z = Math.PI / 2; put(m, 3.31, RING + y, z); }
    { /* nikit lettering on the cover, as on the real machine */
      const tex = new T.Texture(), im = new Image(); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
      const m = new T.Mesh(new T.PlaneGeometry(1.24, 1.24 * LOGO_H), new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.y = Math.PI / 2; m.visible = false; put(m, 3.309, RING + .175, .2);
      im.onload = () => { tex.image = im; tex.needsUpdate = true; m.visible = true; wake(); }; im.src = LOGO; orb.userData.logo = m.material; }
    /* height slide with the arm that holds the torch; it stands ahead of the torch, so the fresh bead stays in view */
    put(slab(.46, 2.1, .46, .05, dark), 2.86, -.02, .8);
    for (const z of [.68, .92]) put(slab(.05, 1.7, .07, .012, silver), 2.61, .1, z);
    put(slab(.4, .32, .38, .04, black), 2.86, 1.17, .8);
    put(slab(.56, .5, .58, .05, silver), 2.74, .54, .78);
    put(slab(.3, .28, .6, .04, silver), 2.6, .53, .32);
    /* wire spool on the carriage */
    const spool = new T.Group(); spool.position.set(2.62, RING + .62, 1.42); orb.add(spool);
    [[.62, .05, -.17, black], [.62, .05, .17, black], [.44, .3, 0, brass], [.13, .46, 0, silver]].forEach(([r, l, z, mat]) => { const g = new T.CylinderGeometry(r, r, l, 48); g.rotateX(Math.PI / 2); const m = new T.Mesh(g, mat); m.position.z = z; spool.add(m); });
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, g = new T.CylinderGeometry(.075, .075, .06, 18); g.rotateX(Math.PI / 2); const m = new T.Mesh(g, yellow); m.position.set(Math.cos(a) * .3, Math.sin(a) * .3, .18); spool.add(m); }
    /* torch */
    const torch = new T.Group(); torch.position.set(1.045, .02, 0); torch.rotation.z = .32; orb.add(torch);
    const cyl = (r1, r2, l, x, mat) => { const g = new T.CylinderGeometry(r1, r2, l, 48); g.rotateZ(-Math.PI / 2); const m = new T.Mesh(g, mat); m.position.x = x + l / 2; torch.add(m); return m; };
    cyl(.03, .003, .2, .035, std(0x9da3ab, 1, .3));           /* tungsten */
    cyl(.19, .13, .6, .19, ceramic);                          /* gas cup */
    cyl(.215, .215, .1, .78, copper);
    cyl(.235, .235, .95, .88, black);
    cyl(.31, .31, .3, 1.46, silver);                          /* clamp */
    cyl(.245, .245, .08, 1.79, yellow);
    cyl(.13, .2, .5, 1.86, black);
    /* wire feed from the leading side, and the torch lead */
    tube([[1.08, .04, .05], [1.22, .13, .24], [1.5, .3, .56]], .014, brass, 24, 8);
    tube([[1.3, .19, .35], [1.62, .36, .68], [1.98, .5, 1.02], [2.3, .2, 1.34], [2.42, -.3, 1.42]], .045, copper);
    tube([[3.2, .74, 0], [3.52, .8, -.04], [3.72, .35, -.12], [3.62, -.4, -.2], [3.1, -.85, -.28]], .095, black, 60);

    /* ---- arc: core, halo, light, sparks ---- */
    const dot = (stops) => { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([o, s]) => g.addColorStop(o, s)); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new T.CanvasTexture(c); };
    const glowMat = (tex) => new T.SpriteMaterial({ map: tex, blending: T.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false });
    const halo = new T.Sprite(glowMat(dot([[0, "rgba(190,220,255,.75)"], [.12, "rgba(140,185,255,.34)"], [.4, "rgba(80,130,255,.09)"], [1, "rgba(40,80,255,0)"]])));
    const core = new T.Sprite(glowMat(dot([[0, "rgba(255,255,255,1)"], [.22, "rgba(255,255,255,1)"], [.42, "rgba(190,215,255,.6)"], [1, "rgba(120,160,255,0)"]])));
    const wash = new T.Sprite(halo.material.clone()); wash.material.depthTest = false; /* wash lies over the tube, halo stays behind it */
    halo.scale.setScalar(7); wash.scale.setScalar(6); core.scale.setScalar(.56); rig.add(halo, wash, core);
    const lamp = new T.PointLight(0xbcd4ff, 0, 11, 1.5); rig.add(lamp);
    const SP = 90, sp = new Float32Array(SP * 3), sv = Array.from({ length: SP }, () => ({ l: 0, v: new T.Vector3() })), sg = new T.BufferGeometry();
    sg.setAttribute("position", new T.BufferAttribute(sp, 3));
    const sparks = new T.Points(sg, new T.PointsMaterial({ size: .035, map: core.material.map, color: 0xffc46b, blending: T.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
    sparks.frustumCulled = false; rig.add(sparks);
    /* soft shadow the tube throws on the page in daylight */
    const sc = document.createElement("canvas"); sc.width = 256; sc.height = 4;
    { const x = sc.getContext("2d"), g = x.createLinearGradient(0, 0, 256, 0); [[0, 0], [.3, .55], [.6, .5], [1, 0]].forEach(([o, a]) => g.addColorStop(o, `rgba(110,70,0,${a})`)); x.fillStyle = g; x.fillRect(0, 0, 256, 4); }
    const wall = new T.Mesh(new T.PlaneGeometry(4.4, 24), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sc), transparent: true, depthWrite: false, toneMapped: false }));
    wall.position.set(1.15, 0, -3); rig.add(wall);
    const key = new T.DirectionalLight(0xffffff, 1.3); key.position.set(-5, 6, 8); scene.add(key);

    /* ---- state ---- */
    let prog = 0, on = false, dim = 0, hot = 0, last = 0, t0 = 0, raf = 0, seen = true, dirty = 3, px = 0, py = 0, tx = 0, ty = 0;
    const mats = [tubeMat, beadMat], headMats = [black, dark, silver, yellow, brass, copper, ceramic, white, orb.userData.logo];
    const tip = new T.Vector3(), back = new T.Vector3(); let face = 1, tilt = -.17;

    const fit = () => {
      const c = canvas.parentElement.getBoundingClientRect(), a = anchor.getBoundingClientRect();
      if (!c.width) return;
      gl.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 800 ? 1.75 : 2)); gl.setSize(c.width, c.height, false);
      cam.aspect = c.width / c.height; cam.updateProjectionMatrix();
      const unit = 2 * cam.position.z * Math.tan(cam.fov * Math.PI / 360) / c.height;
      rig.position.x = (a.left + a.width / 2 - c.left - c.width / 2) * unit;
      rig.position.y = -(a.top + a.height / 2 - c.top - c.height / 2) * unit;
      rig.scale.setScalar(a.width / 2 * unit);
      tilt = parseFloat(getComputedStyle(anchor).getPropertyValue("--tilt")) || -.17;
      dirty = 3;
    };
    const frame = now => {
      raf = 0;
      const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
      if (on) { prog = Math.min(1, prog + dt / LAP); onAngle(prog * 360); if (prog >= 1) { on = false; onState("done"); } }
      dim += ((on ? 1 : 0) - dim) * Math.min(1, dt * (on ? 7 : 2.6));
      hot += ((on ? 1 : 0) - hot) * Math.min(1, dt * (on ? 14 : 2.2));
      px += (tx - px) * Math.min(1, dt * 4); py += (ty - py) * Math.min(1, dt * 4);
      const a = START + prog * TAU, fl = on ? .96 + .04 * Math.sin(now * .017) : 1;
      U.uDone.value = prog * TAU + (prog >= 1 ? .6 : 0); U.uHot.value = hot * fl;
      tip.set(Math.cos(a) * 1.05, .02, Math.sin(a) * 1.05); U.uArc.value.copy(tip);
      bead.visible = prog > 0; bg.setDrawRange(0, Math.floor(prog * N) * V * 6);
      orb.rotation.y = -a;
      core.position.copy(tip).multiplyScalar(1.04);
      back.set(0, 0, -1).applyQuaternion(rig.quaternion.clone().invert()); face = Math.max(0, Math.min(1, -tip.dot(back) * 1.6));
      halo.position.copy(tip).addScaledVector(back, 2.4 + tip.dot(back) * -1); wash.position.copy(core.position); lamp.position.copy(tip).multiplyScalar(2.3);
      halo.material.opacity = hot * fl * .9; wash.material.opacity = hot * fl * .8 * face * face; core.material.opacity = on ? 1 : hot * hot * .5; lamp.intensity = hot * 9 * fl;
      halo.visible = wash.visible = core.visible = hot > .01;
      mats.forEach(m => m.envMapIntensity = 1.05 - .9 * dim); headMats.forEach(m => m.envMapIntensity = 1.05 - .72 * dim); spool.rotation.z = -prog * 9; key.intensity = 1.3 * (1 - .93 * dim);
      for (let i = 0; i < SP; i++) { const s = sv[i];
        if (s.l <= 0) { if (on && Math.random() < .1) { s.l = .35 + Math.random() * .5; sp.set([tip.x, tip.y, tip.z], i * 3); s.v.set(Math.cos(a) * (.6 + Math.random() * 1.6) + (Math.random() - .5) * 1.8, .4 + Math.random() * 1.9, Math.sin(a) * (.6 + Math.random() * 1.6) + (Math.random() - .5) * 1.8); } else sp[i * 3 + 1] = -99; }
        else { s.l -= dt; s.v.y -= 5.2 * dt; sp[i * 3] += s.v.x * dt; sp[i * 3 + 1] += s.v.y * dt; sp[i * 3 + 2] += s.v.z * dt; } }
      sg.attributes.position.needsUpdate = true;
      rig.rotation.set(.3 + py * .07, px * .2, tilt + px * .02);
      wall.material.opacity = .8 * (1 - dim);
      gl.render(scene, cam);
      const busy = on || hot > .004 || dim > .004 || Math.abs(tx - px) + Math.abs(ty - py) > .002;
      if (busy) dirty = 3; else dirty--;
      if (seen && dirty > 0) raf = requestAnimationFrame(frame);
    };
    const wake = () => { dirty = 3; if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    const roFit = new ResizeObserver(() => { fit(); wake(); }); roFit.observe(canvas.parentElement); roFit.observe(anchor);
    const ioSeen = new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) wake(); }); ioSeen.observe(canvas);
    if (matchMedia("(hover:hover)").matches) canvas.parentElement.addEventListener("pointermove", e => { if (calm.matches) return; tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; wake(); });
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); onState("lost"); });
    fit(); wake();
    return {
      run() { if (calm.matches) return this.finish(); prog = 0; on = true; onState("arc"); wake(); },
      stop() { on = false; prog = 1; onAngle(360); onState("done"); wake(); },
      finish() { on = false; prog = 1; hot = dim = 0; onAngle(360); onState("done"); wake(); },
      seek(p) { on = true; prog = p; onState("arc"); wake(); }
    };
  }
};
