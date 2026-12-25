// Adapted from the project's MotionSites living-portrait reference (section 6).
// The mesh runs at 240 Hz. Each expression is a single, aligned full-face texture.
/** @param {HTMLDivElement} wrap */
export function startPortrait(wrap) {
  const pictures = [
    'left',
    'closed',
    'shock',
    'tongue',
    'right',
    'downleft',
    'upright',
    'up',
    'downright',
    'down',
    'half',
    'cross',
    'angry',
    'scrunch',
    'winkr',
    'winkl',
    'raised',
    'puff',
    'laugh',
    'yawn',
    'grin',
    'kiss',
    'cry',
    'smug',
    'scared',
    'fish',
    'blue',
    'dizzy',
    'blonde',
    'pink',
    'wind',
    'sse',
    'nnw',
    'ese',
    'ene',
    'wnw',
    'ssw',
    'wsw',
    'ouch',
    'deadpan',
    'yawn1',
    'yawn2',
    'whistle1',
    'nne',
    'yawn4',
    'sneeze1',
    'gum1',
    'gum2',
    'whistle2',
    'sneeze2',
    'gum3',
    'gumpop',
    'hearts',
    'stars',
    'snore',
    'shy',
    'sick',
    'rest',
  ];
  const controller = new AbortController();
  const { signal } = controller;
  const listen = (node, type, fn, options = {}) =>
    node.addEventListener(type, fn, { ...options, signal });
  let raf = 0,
    preloadTimer = 0;
  const fallback = wrap.querySelector('img');
  const canvas = wrap.querySelector('canvas');
  const fly = wrap.querySelector('#faceFly'),
    hand = wrap.querySelector('#faceHand');
  // sixteen gaze directions plus half and closed lids: each is a whole picture of her, swapped like any other face
  const RING = [
    'e',
    'ene',
    'ne',
    'nne',
    'n',
    'nnw',
    'nw',
    'wnw',
    'w',
    'wsw',
    'sw',
    'ssw',
    's',
    'sse',
    'se',
    'ese',
  ];
  const EYEFILE = {
    e: 'right',
    ene: 'ene',
    ne: 'upright',
    nne: 'nne',
    n: 'up',
    nnw: 'nnw',
    nw: 'wnw',
    wnw: 'wnw',
    w: 'left',
    wsw: 'wsw',
    sw: 'downleft',
    ssw: 'ssw',
    s: 'down',
    sse: 'sse',
    se: 'downright',
    ese: 'ese',
    half: 'half',
    closed: 'closed',
  };
  const HAIRS = ['pink', 'blue', 'blonde'];

  const OVER = 1.7,
    N = 72,
    M = N + 1,
    SPAN = OVER / N,
    ORIGIN = 0.5 - OVER / 2;
  const WOBBLE = 2.3 * 2 * Math.PI,
    REACH = 0.085 / SPAN,
    C = REACH * WOBBLE,
    GAMMA = 2 * 0.14 * WOBBLE,
    NU = 0.2 * C;

  const gl = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: true,
  });

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = motion.matches;
  listen(motion, 'change', (e) => {
    reduced = e.matches;
    if (reduced) endAct();
  });
  let graphics = !!gl;

  const VS = `attribute vec2 a, d; attribute float s; varying vec2 vUv; varying float vS;
      uniform vec2 lean; uniform float overS;
      void main(){ vUv = a; vS = s; vec2 p = a + d + lean; gl_Position = vec4(vec2(p.x-.5, .5-p.y)*2./overS, 0., 1.); }`;
  const FS = `precision highp float; varying vec2 vUv; varying float vS;
      uniform sampler2D faceA, faceB;
      uniform float fade;
      void main(){
        if(vUv.x<0.||vUv.y<0.||vUv.x>1.||vUv.y>1.){ gl_FragColor = vec4(0.); return; }
        vec4 c = mix(texture2D(faceA,vUv), texture2D(faceB,vUv), fade);
        if(c.a<.004){ gl_FragColor = vec4(0.); return; }
        gl_FragColor = vec4(c.rgb*vS, c.a);
      }`;
  function createProgram() {
    const sh = (t, s) => {
      const o = gl.createShader(t);
      gl.shaderSource(o, s);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS))
        console.error(gl.getShaderInfoLog(o));
      return o;
    };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    gl.useProgram(pr);
    const U = { over_: gl.getUniformLocation(pr, 'overS') };
    for (const n of ['lean', 'faceA', 'faceB', 'fade'])
      U[n] = gl.getUniformLocation(pr, n);
    gl.uniform1f(U.over_, OVER);
    gl.uniform1i(U.faceA, 0);
    gl.uniform1i(U.faceB, 1);

    return { pr, U };
  }
  const { pr, U } = gl ? createProgram() : {};
  // ---- the sheet: a damped wave equation on the displacement of each node ----
  const count = M * M,
    ux = new Float32Array(count),
    uy = new Float32Array(count),
    vx = new Float32Array(count),
    vy = new Float32Array(count);
  const rest = new Float32Array(count * 2),
    dyn = new Float32Array(count * 3);
  const sx = new Float32Array(count),
    sy = new Float32Array(count);
  for (let j = 0, k = 0; j < M; j++)
    for (let i = 0; i < M; i++) {
      rest[k++] = ORIGIN + i * SPAN;
      rest[k++] = ORIGIN + j * SPAN;
    }
  const idx = new Uint16Array(N * N * 6);
  for (let j = 0, k = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const a = j * M + i,
        b = a + 1,
        c = a + M,
        d = c + 1;
      idx[k++] = a;
      idx[k++] = c;
      idx[k++] = b;
      idx[k++] = b;
      idx[k++] = c;
      idx[k++] = d;
    }
  let dynBuf;
  if (gl) {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, rest, gl.STATIC_DRAW);
    const aa = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(aa);
    gl.vertexAttribPointer(aa, 2, gl.FLOAT, false, 0, 0);
    dynBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf);
    gl.bufferData(gl.ARRAY_BUFFER, dyn, gl.DYNAMIC_DRAW);
    const ad = gl.getAttribLocation(pr, 'd'),
      as = gl.getAttribLocation(pr, 's');
    gl.enableVertexAttribArray(ad);
    gl.vertexAttribPointer(ad, 2, gl.FLOAT, false, 12, 0);
    gl.enableVertexAttribArray(as);
    gl.vertexAttribPointer(as, 1, gl.FLOAT, false, 12, 8);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
  }

  // a handful of skin: nodes near the point follow the hand, fully at the centre
  let brush = null;
  function takeHold(u, v, radius = 0.22) {
    const list = [];
    for (let k = 0; k < count; k++) {
      const dx = rest[k * 2] + ux[k] - u,
        dy = rest[k * 2 + 1] + uy[k] - v,
        w = Math.exp(-(dx * dx + dy * dy) / (radius * radius));
      if (w > 0.02) list.push([k, w, ux[k], uy[k]]);
    }
    brush = { u, v, list, px: 0, py: 0 };
  }
  // The sheet must never fold over itself: overlapping triangles draw as a comb of cuts.
  // Every frame, whatever the physics did, each row and column is forced back into order
  // with a minimum gap between neighbours, so the picture can squash but never cross.
  const GAP = SPAN * 0.34,
    lineA = new Float32Array(M),
    lineB = new Float32Array(M),
    lineP = new Float32Array(M);
  function order(start, stride, field, base) {
    for (let i = 0; i < M; i++) {
      const k = start + i * stride;
      lineP[i] = base[k] + field[k];
    }
    lineA[0] = lineP[0];
    for (let i = 1; i < M; i++)
      lineA[i] = Math.max(lineP[i], lineA[i - 1] + GAP);
    lineB[N] = lineP[N];
    for (let i = N - 1; i >= 0; i--)
      lineB[i] = Math.min(lineP[i], lineB[i + 1] - GAP);
    for (let i = 0; i < M; i++) {
      const k = start + i * stride;
      field[k] = (lineA[i] + lineB[i]) / 2 - base[k];
    }
  }
  const restX = new Float32Array(count),
    restY = new Float32Array(count);
  for (let k = 0; k < count; k++) {
    restX[k] = rest[k * 2];
    restY[k] = rest[k * 2 + 1];
  }
  function untangle() {
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < M; j++) order(j * M, 1, sx, restX);
      for (let i = 0; i < M; i++) order(i, M, sy, restY);
    }
  }

  const H = 1 / 240;
  let simLeft = 0;
  function step(dt) {
    const c2 = C * C,
      wo2 = WOBBLE * WOBBLE;
    for (let j = 1; j < N; j++)
      for (let i = 1; i < N; i++) {
        const k = j * M + i,
          l = k - 1,
          r = k + 1,
          t = k - M,
          b = k + M;
        const lx = ux[l] + ux[r] + ux[t] + ux[b] - 4 * ux[k],
          ly = uy[l] + uy[r] + uy[t] + uy[b] - 4 * uy[k];
        const lvx = vx[l] + vx[r] + vx[t] + vx[b] - 4 * vx[k],
          lvy = vy[l] + vy[r] + vy[t] + vy[b] - 4 * vy[k];
        vx[k] += (c2 * lx - wo2 * ux[k] - GAMMA * vx[k] + NU * lvx) * dt;
        vy[k] += (c2 * ly - wo2 * uy[k] - GAMMA * vy[k] + NU * lvy) * dt;
      }
    if (brush)
      for (const [k, w, u0, v0] of brush.list) {
        const K = 3000 * w,
          D = 90 * w;
        vx[k] += ((u0 + brush.px * w - ux[k]) * K - vx[k] * D) * dt;
        vy[k] += ((v0 + brush.py * w - uy[k]) * K - vy[k] * D) * dt;
      }
    for (let k = 0; k < count; k++) {
      ux[k] += vx[k] * dt;
      uy[k] += vy[k] * dt;
    }
  }
  // a shove from nowhere: sneezes, jolts, a fly landing
  function poke(u, v, dx, dy, radius = 0.09) {
    for (let k = 0; k < count; k++) {
      const ax = rest[k * 2] - u,
        ay = rest[k * 2 + 1] - v,
        w = Math.exp(-(ax * ax + ay * ay) / (radius * radius));
      vx[k] += dx * w;
      vy[k] += dy * w;
    }
  }

  // ---- pictures ----
  const tex = {};
  const param = () => {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  };
  if (gl) gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const images = new Map();
  const load = (name) => {
    if (!images.has(name))
      images.set(
        name,
        new Promise((resolve) => {
          const img = new Image();
          img.decoding = 'async';
          img.onload = () => {
            if (!signal.aborted) tex[name] = img;
            resolve(img);
          };
          img.onerror = () => {
            images.delete(name);
            resolve(null);
          };
          img.src = '/portrait/' + name + '.webp';
        }),
      );
    return images.get(name);
  };
  // Only recent expressions need GPU storage. Never evict a frame during its blend.
  const gpu = new Map();
  function texture(name) {
    if (!gpu.has(name)) {
      if (gpu.size >= 10) {
        const victim = [...gpu.keys()].find((n) => n !== faceA && n !== faceB);
        gl.deleteTexture(gpu.get(victim));
        gpu.delete(victim);
      }
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        tex[name],
      );
      param();
      gpu.set(name, texture);
    }
    return gpu.get(name);
  }
  function hitMap(img) {
    const a = document.createElement('canvas');
    a.width = a.height = 128;
    const ac = a.getContext('2d', { willReadFrequently: true });
    ac.drawImage(img, 0, 0, 128, 128);
    alphaMap = ac.getImageData(0, 0, 128, 128).data;
  }

  // ---- what she does ----
  const SPOT = {
    nose: [0.5, 0.54],
    brow: [0.5, 0.34],
    cheekR: [0.66, 0.57],
    cheekL: [0.34, 0.57],
    mouth: [0.505, 0.645],
  };
  // [picture or eye cell, crossfade ms, hold ms, extras]
  const ACTS = {
    yawn: [
      ['yawn1', 140, 240],
      ['yawn2', 140, 200],
      ['yawn', 170, 900],
      ['yawn2', 150, 130],
      ['yawn4', 180, 700],
    ],
    whistle: [
      ['whistle1', 150, 700],
      ['whistle2', 100, 700],
      ['whistle1', 100, 620],
      ['whistle2', 100, 620],
    ],
    shifty: [
      ['eye:w', 60, 520],
      ['eye:e', 60, 600],
      ['eye:w', 60, 400],
      ['eye:rest', 60, 260],
    ],
    roll: [
      ['eye:w', 70, 200],
      ['eye:wnw', 50, 55],
      ['eye:nw', 50, 55],
      ['eye:nnw', 50, 60],
      ['eye:n', 50, 140],
      ['eye:nne', 50, 60],
      ['eye:ne', 50, 55],
      ['eye:ene', 50, 55],
      ['eye:e', 50, 240],
      ['eye:rest', 90, 200],
      ['deadpan', 120, 700],
    ],
    sneeze: [
      ['sneeze1', 130, 380],
      ['half', 90, 120],
      ['sneeze1', 90, 560],
      ['sneeze2', 50, 300, { jolt: [0.5, 0.6, 0, 1.5, 0.34], lean: [0, 0.03] }],
      ['dizzy', 110, 620],
      ['shy', 140, 650],
    ],
    gum: [
      ['gum1', 130, 800],
      ['gum2', 180, 460],
      ['gum3', 200, 760],
      ['gumpop', 40, 1300, { jolt: [0.5, 0.63, 0, -1.1, 0.3] }],
      ['deadpan', 200, 700],
      ['laugh', 130, 700],
    ],
    doze: [
      ['half', 450, 700, { lean: [0.006, 0.006] }],
      ['closed', 320, 500, { lean: [0.012, 0.012] }],
      ['half', 200, 340],
      ['closed', 400, 1100, { lean: [0.02, 0.02] }],
      ['snore', 260, 3400, { lean: [0.03, 0.03], wake: 1 }],
      ['shock', 50, 650, { jolt: [0.5, 0.5, 0, -0.9, 0.3] }],
    ],
    flirt: [
      ['smug', 130, 520],
      ['winkr', 80, 420],
      ['kiss', 120, 560],
      ['hearts', 120, 900],
      ['shy', 160, 620],
    ],
    cheeky: [
      ['winkl', 90, 340],
      ['tongue', 110, 900],
      ['grin', 120, 620],
    ],
    cross: [
      ['cross', 140, 800],
      ['fish', 130, 800],
      ['puff', 120, 700, { jolt: [0.5, 0.6, 0, -0.25, 0.3] }],
      ['laugh', 90, 800],
    ],
    sad: [
      ['raised', 140, 500],
      ['cry', 240, 1500],
      ['shy', 200, 520],
    ],
    wow: [
      ['stars', 130, 1000],
      ['grin', 140, 640],
    ],
    fly: 'fly',
    tug: 'tug',
    hair: 'hair',
  };
  const ROTATION = [
    'yawn',
    'shifty',
    'gum',
    'fly',
    'flirt',
    'roll',
    'sneeze',
    'hair',
    'tug',
    'cross',
    'whistle',
    'doze',
    'cheeky',
    'wow',
    'sad',
  ];
  // what each part of her answers to
  const ZONES = {
    hover: { eyeL: 'winkl', eyeR: 'winkr', nose: 'cross', mouth: 'kiss' },
    tap: {
      brow: 'angry',
      eyeL: 'ouch',
      eyeR: 'ouch',
      nose: 'act:sneeze',
      mouth: 'tongue',
      cheek: 'puff',
      chin: 'laugh',
    },
  };
  const zoneAt = (u, v) => {
    const a = (u - 0.505) / 0.225,
      b = (v - 0.485) / 0.33;
    if (a * a + b * b > 1 || v < 0.23) return 'hair';
    if (v < 0.385) return 'brow';
    if (Math.abs(v - 0.455) < 0.05 && u > 0.33 && u < 0.455) return 'eyeL';
    if (Math.abs(v - 0.455) < 0.05 && u > 0.545 && u < 0.67) return 'eyeR';
    if (Math.abs(u - 0.5) < 0.055 && v < 0.6) return 'nose';
    if (v > 0.6 && v < 0.71 && Math.abs(u - 0.5) < 0.1) return 'mouth';
    return v > 0.71 ? 'chin' : 'cheek';
  };

  // state
  let ready = false,
    alphaMap = null,
    tStart = 0,
    last = performance.now();
  let mx = 0,
    my = 0,
    pu = 0.5,
    pv = 0.5,
    onHead = false,
    zone = null,
    zoneSince = 0;
  let wakeUntil = 0,
    activePointer = null,
    hasPosition = false;
  let lastInput = -1e9,
    awake = false,
    pressed = false,
    downAt = 0,
    downU = 0,
    downV = 0,
    lastX = 0,
    lastY = 0,
    speed = 0,
    shake = 0;
  let moodFace = null,
    moodUntil = 0,
    pulls = [],
    lookAt = null;
  let act = null,
    actI = 0,
    actT = 0,
    rotation = [],
    nextIdle = 30000;
  let faceA = 'rest',
    faceB = 'rest',
    fadeT = 0,
    fadeMs = 1;
  let logical = 'rest',
    logicalMs = 70,
    eyeNow = 'rest',
    eyeNowMs = 40;
  let nextBlink = 0,
    blinkStep = -1,
    blinkT = 0;
  let leanX = 0,
    leanY = 0,
    lvX = 0,
    lvY = 0,
    wantLean = [0, 0];
  let hairI = -1; // -1 is her own hair, then each colour in turn
  const pullNow = [0, 0];

  const fileOf = (cell) => (cell === 'rest' ? 'rest' : EYEFILE[cell]);
  const setFace = (n, ms) => {
    logical = n;
    logicalMs = ms;
  };
  const setEye = (cell, ms) => {
    if (!tex[fileOf(cell)]) void load(fileOf(cell));
    else {
      eyeNow = cell;
      eyeNowMs = ms;
    }
  };
  // one picture on screen at a time, always
  function show(n, ms, now) {
    if (!tex[n]) {
      if (pictures.includes(n)) void load(n);
      return;
    }
    if (n === faceB) return;
    wrap.dataset.expression = n;
    if (!graphics) fallback.src = tex[n].src;
    faceA = (now - fadeT) / fadeMs > 0.5 ? faceB : faceA;
    faceB = n;
    fadeT = now;
    fadeMs = Math.min(70, Math.max(1, ms));
  }
  function compose(now) {
    if (logical !== 'rest') show(logical, logicalMs, now);
    else if (hairI >= 0)
      show(HAIRS[hairI], 70, now); // no gaze pictures exist in colour, so she faces front
    else show(fileOf(eyeNow), eyeNowMs, now);
  }
  const ringFor = (dx, dy) =>
    RING[
      Math.round(
        ((Math.atan2(-dy, dx) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 8),
      ) % 16
    ];

  function startAct(name, now) {
    endAct();
    const a = ACTS[name];
    if (a === 'fly') act = flyAct();
    else if (a === 'tug') act = tugAct();
    else if (a === 'hair') act = hairAct();
    else act = a;
    actI = -1;
    actT = now;
    advance(now);
  }
  function endAct() {
    act = null;
    wantEyes = null;
    wantLean = [0, 0];
    handGrip = false;
    fly.style.opacity = 0;
    hand.style.opacity = 0;
    lookAt = null;
    if (handHeld) {
      handHeld = false;
      brush = null;
      pullNow[0] = pullNow[1] = 0;
    }
  }
  function advance(now) {
    actI++;
    if (!act || actI >= act.length) {
      endAct();
      return;
    }
    const [show, fade, , x] = act[actI];
    actT = now;
    if (show.startsWith('eye:')) {
      setFace('rest', fade, now);
      setEye(show.slice(4), fade, now);
      wantEyes = show.slice(4);
    } else if (show === 'half' || show === 'closed') {
      setFace('rest', fade, now);
      setEye(show, fade, now);
      wantEyes = show;
    } else {
      wantEyes = null;
      setFace(show, fade, now);
    }
    if (x) {
      if (x.jolt) poke(...x.jolt);
      wantLean = x.lean || [0, 0];
      if (x.call) x.call(now);
    } else wantLean = [0, 0];
  }
  let wantEyes = null,
    handHeld = false,
    handFrom = [1.4, 0.9],
    handTo = [1.4, 0.9],
    flyFrom = [1.4, 0],
    flyTo = [1.4, 0],
    moveT = 0,
    moveMs = 1;
  const place = (el, u, v) => {
    el.style.left = (u - 0.5) * 100 + 50 + '%';
    el.style.top = (v - 0.5) * 100 + 50 + '%';
  };
  const moveHand = (u, v, ms) => (now) => {
    handFrom = handTo;
    handTo = [u, v];
    moveT = now;
    moveMs = ms;
  };
  const moveFly = (u, v, ms) => (now) => {
    flyFrom = flyTo;
    flyTo = [u, v];
    moveT = now;
    moveMs = ms;
  };

  function flyAct() {
    flyTo = [1.35, 0.02];
    fly.style.opacity = 1;
    lookAt = () => flyPos;
    const hop = (u, v, ms) => [
      'rest',
      40,
      ms,
      { call: moveFly(u, v, ms * 0.9) },
    ];
    return [
      hop(0.92, 0.2, 620),
      hop(0.1, 0.32, 680),
      hop(0.9, 0.66, 640),
      hop(0.16, 0.62, 600),
      hop(...SPOT.nose, 520),
      ['cross', 110, 950, { jolt: [0.5, 0.54, 0, 0.28, 0.05] }],
      ['whistle1', 90, 340, { call: moveFly(0.5, 0.3, 280) }],
      ['deadpan', 110, 480, { call: moveFly(...SPOT.nose, 320) }],
      ['cross', 90, 560, { jolt: [0.5, 0.54, 0, 0.28, 0.05] }],
      ['whistle2', 90, 620, { call: moveFly(1.5, -0.35, 600) }],
      ['smug', 120, 600],
    ];
  }
  function tugAct() {
    handTo = [1.3, 0.86];
    hand.style.opacity = 1;
    hand.classList.remove('shut');
    const g = (u, v, ms, face, grip) => [
      face,
      90,
      ms,
      {
        call: (now) => {
          moveHand(u, v, ms * 0.8)(now);
          handGrip = grip;
        },
      },
    ];
    return [
      g(...SPOT.cheekR, 760, 'eye:se', false),
      g(...SPOT.cheekR, 240, 'shock', 'on'),
      g(0.95, 0.5, 620, 'ouch', 'pull'),
      g(0.86, 0.56, 240, 'ouch', 'pull'),
      g(0.98, 0.48, 240, 'ouch', 'pull'),
      g(0.9, 0.52, 260, 'ouch', 'pull'),
      g(1.4, 0.22, 1000, 'dizzy', 'off'),
      ['angry', 120, 620],
    ];
  }
  let handGrip = false;
  function hairAct() {
    return [
      ['pink', 70, 950],
      ['blue', 70, 850],
      ['blonde', 70, 950],
      ['rest', 70, 200],
    ];
  }

  // ---- input ----
  const toUv = (x, y) => {
    const r = canvas.getBoundingClientRect();
    return [
      ((x - r.left) / r.width - 0.5) * OVER + 0.5,
      ((y - r.top) / r.height - 0.5) * OVER + 0.5,
    ];
  };
  const solid = (u, v) =>
    alphaMap &&
    u >= 0 &&
    v >= 0 &&
    u < 1 &&
    v < 1 &&
    alphaMap[(((v * 128) | 0) * 128 + ((u * 128) | 0)) * 4 + 3] > 40;
  function wake(now) {
    lastInput = now;
    if (!awake) {
      awake = true;
      wakeUntil = now + 105;
      nextBlink = now + 2200 + Math.random() * 3400;
    }
    nextIdle = 30000 + Math.random() * 15000;
  }
  listen(window, 'pointermove', (e) => {
    if (!e.isPrimary || !visible) return;
    const now = performance.now();
    const dx = e.clientX - lastX,
      dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    mx = e.clientX;
    my = e.clientY;
    [pu, pv] = toUv(mx, my);
    if (hasPosition && !reduced) speed += Math.hypot(dx, dy) * 0.004;
    hasPosition = true;
    wake(now);
    if (act && !pressed) endAct();
    onHead = solid(pu, pv);
    const z = onHead ? zoneAt(pu, pv) : null;
    if (z !== zone) {
      zone = z;
      zoneSince = now;
    }
    wrap.style.cursor = pressed ? 'grabbing' : onHead ? 'grab' : '';
    // a cursor on the skin rubs it along
    if (!reduced && onHead && !pressed && dx * dx + dy * dy < 40000)
      poke(pu, pv, dx * 0.00035, dy * 0.00035, 0.07);
    if (pressed && brush) {
      let px = pu - brush.u,
        py = pv - brush.v;
      const L = Math.hypot(px, py),
        lim = 0.24;
      if (L > 0) {
        const k = (lim * (1 - Math.exp(-L / lim))) / L;
        px *= k;
        py *= k;
      }
      brush.px = px;
      brush.py = py;
    }
  });
  listen(wrap, 'pointerdown', (e) => {
    const now = performance.now(),
      [u, v] = toUv(e.clientX, e.clientY);
    if (!ready || !e.isPrimary || e.button !== 0 || !solid(u, v)) return;
    activePointer = e.pointerId;
    wake(now);
    endAct();
    pressed = true;
    downAt = now;
    downU = u;
    downV = v;
    takeHold(u, v);
    moodFace = null;
    wrap.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  function release(e) {
    if (activePointer !== e.pointerId) return;
    activePointer = null;
    if (!pressed) return;
    if (e.pointerType !== 'mouse') zone = null;
    const now = performance.now(),
      L = Math.hypot(brush.px, brush.py),
      z = zoneAt(downU, downV),
      held = now - downAt;
    pressed = false;
    brush = null;
    wrap.style.cursor = onHead ? 'grab' : '';
    if (e.type === 'pointercancel' || e.type === 'lostpointercapture') return;
    pulls = pulls.filter((t) => now - t < 14000);
    if (L < 0.03 && held < 380) {
      // a tap
      if (z === 'hair') hairI = hairI + 1 >= HAIRS.length ? -1 : hairI + 1;
      else {
        const r = ZONES.tap[z];
        if (r.startsWith('act:')) startAct(r.slice(4), now);
        else {
          moodFace = r;
          moodUntil = now + 1100;
        }
        poke(downU, downV, 0, 0.5, 0.06);
      }
      return;
    }
    pulls.push(now);
    const n = pulls.length;
    moodFace =
      n >= 8
        ? 'cry'
        : n >= 5
          ? 'angry'
          : L > 0.22
            ? 'dizzy'
            : L > 0.1
              ? 'scrunch'
              : 'deadpan';
    moodUntil = now + (n >= 5 ? 2600 : 700 + L * 2800);
  }
  listen(window, 'pointerup', release);
  listen(window, 'pointercancel', release);
  listen(wrap, 'lostpointercapture', release);
  listen(wrap, 'pointerleave', () => {
    zone = null;
  });
  listen(window, 'blur', () => {
    pressed = false;
    brush = null;
    activePointer = null;
    zone = null;
  });
  document.querySelectorAll('.contact-btn').forEach((b) => {
    listen(b, 'pointerenter', () => {
      wake(performance.now());
      endAct();
      moodFace = 'hearts';
      moodUntil = performance.now() + 1e7;
    });
    listen(b, 'pointerleave', () => {
      moodFace = 'grin';
      moodUntil = performance.now() + 700;
    });
  });
  let lastScroll = scrollY,
    scrollUntil = 0;
  listen(
    window,
    'scroll',
    () => {
      const n = performance.now();
      if (Math.abs(scrollY - lastScroll) > 2) {
        scrollUntil = n + 500;
        lastScroll = scrollY;
      }
      zone = null;
      if (act) endAct();
      wake(n);
    },
    { passive: true },
  );

  let flyPos = [1.4, 0],
    visible = true;
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && ready && !raf) raf = requestAnimationFrame(frame);
  });
  visibility.observe(wrap);
  const resize = new ResizeObserver(() => {
    if (!graphics) return;
    const bounds = canvas.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 2, 1900 / bounds.width);
    canvas.width = Math.round(bounds.width * ratio);
    canvas.height = Math.round(bounds.height * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
  });
  resize.observe(canvas);
  listen(canvas, 'webglcontextlost', () => {
    graphics = false;
    fallback.src = tex[faceB]?.src || '/portrait/rest.webp';
    fallback.style.visibility = 'visible';
  });
  // ---- frame ----
  function frame(now) {
    if (signal.aborted || !visible) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    if (!ready || !visible) return;
    const f = (r) => 1 - Math.exp(-dt * r);

    speed *= Math.exp(-dt * 6);
    shake += ((speed > 1.5 ? 1 : 0) - shake) * f(speed > 1.5 ? 1.2 : 0.9);

    // acts when the page goes quiet
    if (act) {
      if (now - actT > act[actI][2]) advance(now);
    } else if (
      !reduced &&
      !pressed &&
      tStart &&
      now - Math.max(lastInput, tStart) > nextIdle
    ) {
      if (!rotation.length) rotation = [...ROTATION];
      startAct(rotation.shift(), now);
      lastInput = now;
      nextIdle = 30000 + Math.random() * 15000;
      if (!awake) wake(now);
    }

    // moving props
    const mk = Math.min(1, (now - moveT) / moveMs),
      me = mk * mk * (3 - 2 * mk);
    flyPos = [
      flyFrom[0] +
        (flyTo[0] - flyFrom[0]) * me +
        Math.sin(now * 0.02) * 0.012 * (1 - (mk >= 1 ? 0.85 : 0)),
      flyFrom[1] +
        (flyTo[1] - flyFrom[1]) * me +
        Math.cos(now * 0.027) * 0.012 * (1 - (mk >= 1 ? 0.85 : 0)),
    ];
    place(fly, flyPos[0], flyPos[1]);
    const hp = [
      handFrom[0] + (handTo[0] - handFrom[0]) * me,
      handFrom[1] + (handTo[1] - handFrom[1]) * me,
    ];
    place(hand, hp[0], hp[1]);
    if (handGrip === 'on' && !handHeld) {
      takeHold(hp[0], hp[1], 0.22);
      handHeld = true;
      hand.classList.add('shut');
      handGrip = 'pull';
    }
    if (handHeld && brush) {
      brush.px = hp[0] - brush.u;
      brush.py = hp[1] - brush.v;
    }
    if (handGrip === 'off' && handHeld) {
      handHeld = false;
      brush = null;
      hand.classList.remove('shut');
      handGrip = false;
    }

    // which picture
    let want = 'rest';
    const pull = brush ? Math.hypot(brush.px, brush.py) : 0;
    if (act) want = null;
    else if (pressed)
      want =
        pull > 0.21
          ? 'scared'
          : pull > 0.1
            ? 'ouch'
            : pull > 0.02 || zoneAt(downU, downV) !== 'hair'
              ? 'shock'
              : 'rest';
    else if (moodFace && now < moodUntil) want = moodFace;
    else if (shake > 0.55) want = shake > 0.92 ? 'sick' : 'wind';
    else if (zone && now - zoneSince > 80 && ZONES.hover[zone])
      want = ZONES.hover[zone];
    if (want) setFace(want, want === 'rest' ? 110 : 90, now);

    // eyes: only over the resting face, and they go shut when she is left alone
    const neutral = logical === 'rest';
    if (neutral) {
      if (now < wakeUntil) setEye('half', 40);
      else if (wantEyes) setEye(wantEyes, 60, now);
      else if (!awake) setEye('closed', 200, now);
      else if (blinkStep >= 0) {
        const s = ((now - blinkT) / 62) | 0;
        if (s !== blinkStep) {
          blinkStep = s;
          if (s === 0) setEye('half', 20, now);
          else if (s === 1) setEye('closed', 20, now);
          else if (s === 2) setEye('half', 20, now);
          else blinkStep = -1;
        }
      } else {
        let target;
        if (lookAt) {
          const p = lookAt();
          target = [p[0] - 0.5, p[1] - 0.46];
        } else if (now < scrollUntil) target = [0, 1];
        else target = [pu - 0.5, pv - 0.46];
        setEye(
          Math.hypot(target[0], target[1]) < 0.13
            ? 'rest'
            : ringFor(target[0], target[1]),
          50,
          now,
        );
        if (!reduced && now > nextBlink) {
          blinkStep = 0;
          blinkT = now;
          setEye('half', 20, now);
          nextBlink = now + 2200 + Math.random() * 3400;
        }
      }
    }

    compose(now);

    if (!graphics) return;
    // the head leans toward the pull, the cursor, and whatever the act asks
    const tx =
      (pressed || handHeld
        ? brush
          ? brush.px * 0.16
          : 0
        : awake
          ? (pu - 0.5) * 0.012
          : 0) +
      wantLean[0] +
      Math.sin(now * 0.0009) * 0.0015;
    const ty =
      (pressed || handHeld
        ? brush
          ? brush.py * 0.16
          : 0
        : awake
          ? (pv - 0.46) * 0.008
          : 0) +
      wantLean[1] +
      Math.sin(now * 0.0013) * 0.0022;
    lvX += ((tx - leanX) * 70 - lvX * 8) * dt;
    lvY += ((ty - leanY) * 70 - lvY * 8) * dt;
    leanX += lvX * dt;
    leanY += lvY * dt;

    // skin
    simLeft += dt;
    let steps = 0;
    while (simLeft >= H && steps < 9) {
      step(H);
      simLeft -= H;
      steps++;
    }
    if (steps === 9) simLeft = 0;
    for (let j = 0; j < M; j++)
      for (let i = 0; i < M; i++) {
        const k = j * M + i,
          edge = i === 0 || j === 0 || i === N || j === N;
        sx[k] = edge
          ? ux[k]
          : (ux[k] * 4 + ux[k - 1] + ux[k + 1] + ux[k - M] + ux[k + M]) / 8;
        sy[k] = edge
          ? uy[k]
          : (uy[k] * 4 + uy[k - 1] + uy[k + 1] + uy[k - M] + uy[k + M]) / 8;
      }
    untangle();
    for (let k = 0, o = 0; k < count; k++) {
      dyn[o++] = sx[k];
      dyn[o++] = sy[k];
      const r = k % M,
        c = (k / M) | 0;
      let sh = 1;
      if (r > 0 && r < N && c > 0 && c < N)
        sh = Math.max(
          0.86,
          Math.min(
            1.16,
            1 - (sx[k + 1] - sx[k - 1] + (sy[k + M] - sy[k - M])) * 1.8,
          ),
        );
      dyn[o++] = sh;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, dyn);

    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture(faceA));
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, texture(faceB));
    gl.uniform1f(U.fade, Math.min(1, (now - fadeT) / fadeMs));
    gl.uniform2f(U.lean, reduced ? 0 : leanX, reduced ? 0 : leanY);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
  }

  async function init() {
    const [base, closed] = await Promise.all(
      ['rest', 'closed', 'half'].map(load),
    );
    if (signal.aborted || !base) return;
    hitMap(base);
    eyeNow = closed ? 'closed' : 'rest';
    faceA = faceB = eyeNow;
    wrap.dataset.expression = faceB;
    if (graphics) fallback.style.visibility = 'hidden';
    ready = true;
    tStart = performance.now();
    raf = requestAnimationFrame(frame);
    // Prime gaze and taps before background acts, with bounded concurrency.
    const idleFrames = /^(yawn|gum|whistle|snore|stars|fish|smug|raised|shy)/;
    const queue = pictures.filter((n) => !images.has(n) && !idleFrames.test(n));
    const worker = async () => {
      while (queue.length && !signal.aborted) await load(queue.shift());
    };
    await Promise.all(Array.from({ length: 4 }, worker));
    if (!signal.aborted && !reduced)
      preloadTimer = setTimeout(() => {
        if (!visible || reduced) return;
        queue.push(...pictures.filter((n) => !images.has(n)));
        void Promise.all([worker(), worker()]);
      }, 18000);
  }
  void init();
  return () => {
    controller.abort();
    cancelAnimationFrame(raf);
    clearTimeout(preloadTimer);
    visibility.disconnect();
    resize.disconnect();
    for (const t of gpu.values()) gl.deleteTexture(t);
    if (gl) gl.deleteProgram(pr);
    fallback.style.visibility = 'visible';
  };
}
