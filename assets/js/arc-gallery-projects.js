(() => {
  const host = document.getElementById('projectsArcGallery');
  if (!host) return;

  const ITEMS = [
    {
      image: 'assets/img/projects/torquepro/tp-logo-white.png',
      fit: 'contain',
      bg: '#FFFFFF',
      pad: 0.24,
      title: 'TORQUEPRO V2',
      caption: 'Full-stack workshop platform · Live at torquepro.software.',
      href: 'work/torquepro.html',
    },
    {
      image: 'assets/img/projects/singgah/singgah-icon.svg',
      fit: 'contain',
      bg: '#E9D7B7',
      pad: 0.30,
      title: 'SINGGAH',
      caption: 'Local business discovery platform.',
      href: 'work/singgah.html',
    },
    {
      image: 'assets/img/projects/pencak/pencak-wordmark.png',
      fit: 'contain',
      bg: '#0A0D0E',
      pad: 0.22,
      title: 'PENCAK VR',
      caption: 'DICE 4.0 First Place · A Living Archive of Silat.',
      href: 'work/pencak.html',
    },
    {
      image: 'assets/img/projects/vaultbreak/vaultbreak-logo.webp',
      fit: 'contain',
      bg: '#FFFFFF',
      pad: 0.24,
      title: 'VAULTBREAK MR',
      caption: 'Unreal Engine 5 mixed-reality system · Meta Quest 3S.',
      href: 'work/vaultbreak.html',
    },
    {
      image: 'assets/img/projects/ipetro/ipetro-thumbnail-card.webp',
      fit: 'cover',
      bg: '#090B0F',
      ay: 0.26,
      title: 'IPETRO VR',
      caption: 'Gold Award industrial flange training simulation.',
      href: 'work/ipetro.html',
    },
    {
      image: 'assets/img/projects/workshop-system/main-login.png',
      fit: 'contain',
      bg: '#090B0F',
      pad: 0.20,
      title: 'TORQUEPRO V1',
      caption: 'C++ & MySQL workshop appointment console system.',
      href: 'work/workshop-system.html',
    },
  ];

  const pane = host.querySelector('[data-arc-pane]');
  const el = host.querySelector('canvas[data-arc-canvas]');
  const dot = host.querySelector('[data-cursor]');
  const prevBtn = host.querySelector('[data-arc-prev]');
  const nextBtn = host.querySelector('[data-arc-next]');
  if (!pane || !el) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = el.getContext('webgl2', { premultipliedAlpha: true, antialias: true });
  if (!gl) {
    host.classList.add('is-fallback');
    return;
  }

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const curve = 1;
  const split = 1;
  const parallax = 1;
  const ratio = 1.48;
  const accent = '#00F0DF';
  const ink = 'rgba(255,255,255,0.72)';

  const VERT = `#version 300 es
in vec2 aPos;
uniform vec2 uView;
uniform vec2 uCenter;
uniform vec2 uSize;
uniform float uBend;
uniform float uDist;
uniform float uReveal;
out vec2 vUv;
out float vBack;
void main() {
  vec2 p = uCenter + aPos * uSize + vec2(0.0, (1.0 - uReveal) * uSize.y * 0.22);
  float nx = p.x / (uView.x * 0.5);
  float g = exp(-pow(nx / 0.5, 2.0));
  float z = uBend * uDist * (0.2 * g - 0.1);
  float s = uDist / (uDist - z);
  gl_Position = vec4(p.x * s / (uView.x * 0.5), -p.y * s / (uView.y * 0.5), 0.0, 1.0);
  vUv = aPos + 0.5;
  vBack = clamp(-z / (uDist * 0.2), 0.0, 1.0);
}`;

  const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uText;
uniform sampler2D uPhoto;
uniform vec2 uSize;
uniform vec4 uImg;
uniform float uRadius;
uniform float uPhotoAspect;
uniform float uPar;
uniform float uSplit;
uniform float uReveal;
in vec2 vUv;
in float vBack;
out vec4 o;

vec2 photoUv(vec2 local) {
  float rect = uImg.z / uImg.w;
  vec2 fit = rect > uPhotoAspect ? vec2(1.0, uPhotoAspect / rect) : vec2(rect / uPhotoAspect, 1.0);
  fit /= 1.38;
  return (local - 0.5) * fit + 0.5 + vec2(uPar * (1.0 - fit.x) * 0.5, 0.0);
}

void main() {
  float edge = 1.0 - uReveal * 1.12;
  float shown = smoothstep(edge - 0.06, edge + 0.06, vUv.y);
  if (shown <= 0.0) discard;
  vec2 splitVec = vec2(uSplit, 0.0);

  vec4 tc = texture(uText, vUv);
  vec4 text = vec4(texture(uText, vUv + splitVec).r, tc.g, texture(uText, vUv - splitVec).b, tc.a);
  text.a = max(text.a, max(text.r, text.b));

  vec2 px = vUv * uSize;
  vec2 hs = uImg.zw * 0.5;
  vec2 q = abs(px - (uImg.xy + hs)) - hs + uRadius;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float inside = 1.0 - smoothstep(-0.75, 0.75, d);
  vec2 local = (px - uImg.xy) / uImg.zw;
  vec2 puv = photoUv(local);
  vec3 photo = vec3(
    texture(uPhoto, puv + splitVec * 1.4).r,
    texture(uPhoto, puv).g,
    texture(uPhoto, puv - splitVec * 1.4).b
  );

  vec4 col = vec4(photo, 1.0) * inside + text * (1.0 - inside);
  col.rgb *= 1.0 - vBack * 0.3;
  o = col * shown;
}`;

  const n = ITEMS.length;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn('ArcGallery shader:', gl.getShaderInfoLog(s));
    }
    return s;
  };

  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);

  const SX = 48;
  const SY = 6;
  const verts = [];
  for (let j = 0; j <= SY; j++) {
    for (let i = 0; i <= SX; i++) verts.push(i / SX - 0.5, j / SY - 0.5);
  }
  const idx = [];
  for (let j = 0; j < SY; j++) {
    for (let i = 0; i < SX; i++) {
      const a = j * (SX + 1) + i;
      idx.push(a, a + 1, a + SX + 1, a + 1, a + SX + 2, a + SX + 1);
    }
  }

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);

  const u = (name) => gl.getUniformLocation(prog, name);
  const U = {
    view: u('uView'),
    center: u('uCenter'),
    size: u('uSize'),
    bend: u('uBend'),
    dist: u('uDist'),
    split: u('uSplit'),
    reveal: u('uReveal'),
    text: u('uText'),
    photo: u('uPhoto'),
    img: u('uImg'),
    radius: u('uRadius'),
    aspect: u('uPhotoAspect'),
    par: u('uPar'),
  };

  const pictures = ITEMS.map((it) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.src = it.image;
    return img;
  });

  const textures = ITEMS.map(() => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    return t;
  });
  const photos = ITEMS.map(() => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([10, 13, 14, 255]));
    return t;
  });
  const photoAspects = ITEMS.map(() => ratio);

  const upload = (i) => {
    const img = pictures[i];
    const it = ITEMS[i];
    const isSvg = /\.svg(\?|$)/i.test(it.image);
    const iw = img.naturalWidth || img.width || (isSvg ? 512 : 0);
    const ih = img.naturalHeight || img.height || (isSvg ? 512 : 0);
    if (!img.complete || !iw || !ih) return;

    // Compose onto a clean 1480x1000 (1.48:1) studio card canvas so logos stay 100% unclipped even during 1.38x WebGL parallax!
    const cw = 1480;
    const ch = 1000;
    const off = document.createElement('canvas');
    off.width = cw;
    off.height = ch;
    const ctx = off.getContext('2d');
    ctx.fillStyle = it.bg || '#0A0D0E';
    ctx.fillRect(0, 0, cw, ch);

    if (it.fit === 'cover') {
      const ir = iw / ih;
      const dr = cw / ch;
      let sx = 0, sy = 0, sw = iw, sh = ih;
      if (ir > dr) { sw = ih * dr; sx = (iw - sw) * (it.ax ?? 0.5); }
      else { sh = iw / dr; sy = (ih - sh) * (it.ay ?? 0.5); }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
    } else {
      const pad = it.pad ?? 0.24;
      const availW = cw * (1 - pad * 2);
      const availH = ch * (1 - pad * 2);
      const sc = Math.min(availW / iw, availH / ih);
      const dw = iw * sc;
      const dh = ih * sc;
      ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    }

    photoAspects[i] = cw / ch;
    gl.bindTexture(gl.TEXTURE_2D, photos[i]);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };

  let W = 0;
  let H = 0;
  let dpr = 1;
  let size = { w: 0, h: 0, img: 0, top: 0, name: 0, cap: 0, wrap: 0 };
  let gap = 0;

  const paint = (i) => {
    const it = ITEMS[i];
    const cw = Math.round(size.w * dpr);
    const ch = Math.round(size.h * dpr);
    if (!cw || !ch) return;
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const g = c.getContext('2d');
    const namePx = size.name * dpr;
    g.font = `700 ${namePx}px "Barlow Condensed", "Archivo", sans-serif`;
    g.fillStyle = accent;
    g.textBaseline = 'top';
    g.fillText(it.title, 0, 0);

    const topPx = size.top * dpr;
    const ihPx = size.img * dpr;
    if (it.caption) {
      const fsz = size.cap * dpr;
      g.font = `400 ${fsz}px "IBM Plex Sans", system-ui, sans-serif`;
      g.fillStyle = ink;
      let line = '';
      let y = topPx + ihPx + fsz * 1.15;
      for (const word of it.caption.split(' ')) {
        const test = line ? `${line} ${word}` : word;
        if (g.measureText(test).width > size.wrap * dpr && line) {
          g.fillText(line, 0, y);
          line = word;
          y += fsz * 1.38;
        } else {
          line = test;
        }
      }
      if (line) g.fillText(line, 0, y);
    }

    gl.bindTexture(gl.TEXTURE_2D, textures[i]);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };

  const paintAll = () => ITEMS.forEach((_, i) => paint(i));

  const layout = () => {
    W = pane.clientWidth;
    H = pane.clientHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    el.width = Math.round(W * dpr);
    el.height = Math.round(H * dpr);
    const phone = W < 640;
    const upright = !phone && W < 1024 && H > W;
    const w = phone
      ? Math.min(W * 0.76, 350)
      : upright
        ? Math.min(W * 0.64, 540)
        : Math.min(W * 0.36, 580, (H * 0.72) / (0.056 * 1.45 + 1 / ratio + 0.032 * 4.8));
    const name = Math.max(w * 0.056, 20);
    const cap = Math.max(w * 0.031, 13.5);
    const wrap = phone ? w * 0.94 : w * 0.76;
    const top = name * 1.35;
    const img = w / ratio;
    size = { w, h: top + img + cap * (1.15 + 1.38 * 3), img, top, name, cap, wrap };
    gap = phone ? 14 : upright ? 20 : 26;
    paintAll();
  };

  let raf = 0;
  let then = performance.now();
  let started = false;
  const pos = { x: 0, v: 0 };
  const bend = { x: 0, v: 0 };
  const drag = { off: 0, vel: 0, down: false, x: 0, t: 0, v: 0, moved: 0, id: -1 };
  let born = Infinity;
  let revealed = false;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0, on: 0, inside: false };
  let hovered = -1;
  const hits = [];

  const frame = (now) => {
    const dt = Math.min(0.05, (now - then) / 1000);
    then = now;

    const stepPx = size.w + gap;
    if (!drag.down) {
      drag.off += drag.vel * dt;
      drag.vel *= Math.exp(-dt * 2.2);
    }
    const goal = drag.off;
    if (!started) {
      pos.x = goal;
      started = true;
    }

    const sub = Math.ceil(dt / 0.008);
    for (let q = 0; q < sub; q++) {
      const h = dt / sub;
      pos.v += (34 * (goal - pos.x) - 2 * Math.sqrt(34) * 0.95 * pos.v) * h;
      pos.x += pos.v * h;
      const target = reduced ? 0 : Math.min(1.4, Math.abs(pos.v) * 0.55) * curve;
      bend.v += (28 * (target - bend.x) - 2 * Math.sqrt(28) * 0.8 * bend.v) * h;
      bend.x += bend.v * h;
    }
    const spl = reduced ? 0 : clamp(pos.v * 0.0022, -0.008, 0.008) * split;

    gl.viewport(0, 0, el.width, el.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(prog);
    gl.bindVertexArray(vao);
    gl.uniform2f(U.view, W, H);
    gl.uniform2f(U.size, size.w, size.h);
    gl.uniform1f(U.bend, bend.x);
    gl.uniform1f(U.dist, Math.max(900, W * 1.1));
    gl.uniform1f(U.split, spl);
    gl.uniform1i(U.text, 0);
    gl.uniform1i(U.photo, 1);
    gl.uniform4f(U.img, 0, size.top, size.w, size.img);
    gl.uniform1f(U.radius, 0);

    const cy = H * 0.085;
    hovered = -1;
    hits.length = 0;
    let cursorMoving = false;
    const since = reduced ? 99 : (performance.now() - born) / 1000;
    const base = Math.floor(pos.x);
    const reach = Math.ceil((W / 2 + size.w) / Math.max(1, stepPx)) + 1;

    for (let k = base - reach; k <= base + reach; k++) {
      const i = ((k % n) + n) % n;
      const x = (k - pos.x) * stepPx;
      if (Math.abs(x) > W / 2 + size.w) continue;
      const t = clamp((since - 0.08 - ((x + W / 2) / Math.max(1, W)) * 0.42) / 0.95);
      const rv = 1 - Math.pow(1 - t, 3);
      if (rv <= 0) continue;

      gl.uniform1f(U.reveal, rv);
      gl.uniform1f(U.par, reduced ? 0 : clamp(x / (W * 0.5), -1.4, 1.4) * parallax);
      gl.uniform1f(U.aspect, photoAspects[i]);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, photos[i]);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textures[i]);
      gl.uniform2f(U.center, x, cy);
      hits.push({ x, i });
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);

      const top = cy - size.h / 2 + size.top;
      if (
        ptr.inside &&
        !drag.down &&
        Math.abs(ptr.tx - x) < size.w / 2 &&
        ptr.ty > top &&
        ptr.ty < top + size.img
      ) {
        hovered = i;
      }
    }

    if (dot) {
      const k = 1 - Math.exp(-dt * 10);
      ptr.x += (ptr.tx - ptr.x) * k;
      ptr.y += (ptr.ty - ptr.y) * k;
      const onGoal = hovered >= 0 && !reduced ? 1 : 0;
      if (Math.abs(ptr.tx - ptr.x) + Math.abs(ptr.ty - ptr.y) > 0.3 || Math.abs(onGoal - ptr.on) > 1e-3) {
        cursorMoving = true;
      }
      ptr.on += (onGoal - ptr.on) * (1 - Math.exp(-dt * 9));
      dot.style.transform = `translate3d(${(W / 2 + ptr.x).toFixed(1)}px, ${(H / 2 + ptr.y).toFixed(1)}px, 0) translate(-50%, -50%) scale(${ptr.on.toFixed(3)})`;
    }
    el.style.cursor = hovered >= 0 && ITEMS[hovered].href ? 'pointer' : drag.down ? 'grabbing' : 'grab';

    const moving =
      (Number.isFinite(since) && since < 2.2) ||
      Math.abs(goal - pos.x) > 1e-4 ||
      Math.abs(pos.v) > 1e-3 ||
      bend.x > 1e-3 ||
      Math.abs(bend.v) > 1e-3 ||
      drag.down ||
      Math.abs(drag.vel) > 1e-3 ||
      cursorMoving;
    if (visible && moving) raf = requestAnimationFrame(frame);
    else running = false;
  };

  let running = false;
  let visible = false;
  const wake = () => {
    if (running || !visible) return;
    running = true;
    then = performance.now();
    raf = requestAnimationFrame(frame);
  };

  let assetsReady = false;
  const tryStartReveal = () => {
    if (!revealed && visible && assetsReady) {
      revealed = true;
      born = performance.now();
      wake();
    }
  };

  const io = new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      if (visible) {
        tryStartReveal();
        wake();
      }
    },
    { rootMargin: '120px' }
  );
  io.observe(pane);

  layout();
  pictures.forEach((img, i) => {
    img.addEventListener('load', () => {
      upload(i);
      wake();
    });
  });

  const markReady = () => {
    paintAll();
    ITEMS.forEach((_, i) => upload(i));
    if (!assetsReady) {
      assetsReady = true;
      tryStartReveal();
    }
    wake();
  };

  Promise.all([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    ...pictures.map((img) => (img.decode ? img.decode().catch(() => undefined) : Promise.resolve())),
  ]).then(markReady);

  // Never keep mobile users staring at a blank strip if an image/SVG decode is slow
  window.setTimeout(() => {
    if (!assetsReady) markReady();
  }, 450);

  let resizeTimer = 0;
  new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      layout();
      wake();
    }, 80);
  }).observe(pane);

  // Dedicated mobile touch state (declared before scroll listener)
  const touch = {
    active: false,
    id: -1,
    startX: 0,
    startY: 0,
    x: 0,
    t: 0,
    v: 0,
    hasVel: false,
    totalMove: 0,
    axis: null,
  };
  let lastTouchEnd = 0;

  // Subtle vertical page-scroll parallax impulse (WITHOUT trapping vertical page scroll!)
  let lastPageY = window.scrollY;
  window.addEventListener(
    'scroll',
    () => {
      const dy = window.scrollY - lastPageY;
      lastPageY = window.scrollY;
      if (!visible || reduced || drag.down || touch.active || Math.abs(dy) > 360) return;
      drag.off += dy * 0.0014;
      wake();
    },
    { passive: true }
  );

  // Horizontal trackpad swipe OR Shift+Wheel moves the infinite arc without blocking normal vertical scroll
  pane.addEventListener(
    'wheel',
    (e) => {
      if (reduced) return;
      const horizontalIntent = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey;
      if (!horizontalIntent) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1;
      const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unit;
      drag.vel = 0;
      drag.off += (d / Math.max(1, size.w + gap)) * 0.95;
      wake();
    },
    { passive: false }
  );

  // Prev / Next crisp optical step buttons
  prevBtn?.addEventListener('click', () => {
    drag.vel = 0;
    drag.off -= 1;
    wake();
  });
  nextBtn?.addEventListener('click', () => {
    drag.vel = 0;
    drag.off += 1;
    wake();
  });

  // Hit-test across the entire card (title + visual + caption) so phone taps never miss
  const hitTest = (clientX, clientY) => {
    const b = pane.getBoundingClientRect();
    const tx = clientX - b.left - b.width / 2;
    const ty = clientY - b.top - b.height / 2;
    const cy = H * 0.085;
    const panelTop = cy - size.h / 2 - 8;
    const panelBottom = cy + size.h / 2 + 8;
    const hit = hits.find(
      (h) => Math.abs(tx - h.x) <= size.w * 0.52 && ty >= panelTop && ty <= panelBottom
    );
    return hit ? hit.i : -1;
  };

  // Dedicated mobile touch engine with smart axis-lock:
  // horizontal/diagonal thumb swipes control the WebGL arc smoothly while vertical swipes scroll the page naturally.
  const findTouch = (list, id) => {
    for (let i = 0; i < list.length; i++) {
      if (list[i].identifier === id) return list[i];
    }
    return null;
  };

  pane.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1 || e.target.closest('button, a')) return;
      const pt = e.touches[0];
      touch.active = true;
      touch.id = pt.identifier;
      touch.startX = pt.clientX;
      touch.startY = pt.clientY;
      touch.x = pt.clientX;
      touch.t = performance.now();
      touch.v = 0;
      touch.hasVel = false;
      touch.totalMove = 0;
      touch.axis = null;
      drag.vel = 0;
      wake();
    },
    { passive: true }
  );

  pane.addEventListener(
    'touchmove',
    (e) => {
      if (!touch.active) return;
      const pt = findTouch(e.touches, touch.id);
      if (!pt) return;

      const dxStart = pt.clientX - touch.startX;
      const dyStart = pt.clientY - touch.startY;
      const dist = Math.hypot(dxStart, dyStart);
      if (dist > touch.totalMove) touch.totalMove = dist;

      if (touch.axis === null && dist >= 6) {
        if (Math.abs(dxStart) >= Math.abs(dyStart) * 0.72) {
          touch.axis = 'x';
          drag.down = true;
          touch.x = pt.clientX;
          touch.t = performance.now();
        } else {
          touch.axis = 'y';
          drag.down = false;
        }
      }

      if (touch.axis === 'x') {
        if (e.cancelable) e.preventDefault();
        const now = performance.now();
        const dx = pt.clientX - touch.x;
        const step = Math.max(1, size.w + gap);
        const deltaCards = (-dx / step) * 1.15;
        drag.off += deltaCards;
        const v = deltaCards / Math.max(0.008, (now - touch.t) / 1000);
        touch.v = touch.hasVel ? touch.v + (v - touch.v) * 0.52 : v;
        touch.hasVel = true;
        touch.x = pt.clientX;
        touch.t = now;
        wake();
      }
    },
    { passive: false }
  );

  const finishTouch = (e) => {
    if (!touch.active) return;
    const pt = findTouch(e.changedTouches, touch.id);
    if (!pt) return;
    const now = performance.now();
    lastTouchEnd = now;
    const wasTap = e.type === 'touchend' && touch.axis === null && touch.totalMove < 14;
    if (touch.axis === 'x') {
      drag.down = false;
      const stale = now - touch.t > 110;
      drag.vel = stale ? 0 : clamp(touch.v, -7.5, 7.5);
    } else {
      drag.down = false;
    }
    touch.active = false;
    touch.id = -1;
    touch.axis = null;
    wake();

    if (wasTap) {
      const at = hitTest(pt.clientX, pt.clientY);
      const href = at >= 0 ? ITEMS[at].href : undefined;
      if (href) window.location.assign(href);
    }
  };
  pane.addEventListener('touchend', finishTouch, { passive: true });
  pane.addEventListener('touchcancel', finishTouch, { passive: true });

  // Desktop mouse / trackpad / pen pointer controls
  pane.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const b = pane.getBoundingClientRect();
    ptr.tx = e.clientX - b.left - b.width / 2;
    ptr.ty = e.clientY - b.top - b.height / 2;
    if (!ptr.inside) {
      ptr.x = ptr.tx;
      ptr.y = ptr.ty;
    }
    ptr.inside = true;
    wake();
    if (!drag.down || e.pointerId !== drag.id) return;
    const now = performance.now();
    const dx = e.clientX - drag.x;
    drag.moved += Math.abs(dx);
    if (drag.moved > 6 && !pane.hasPointerCapture(e.pointerId)) {
      try {
        pane.setPointerCapture(e.pointerId);
      } catch {
        // ignore if pointer already released
      }
    }
    const step = Math.max(1, size.w + gap);
    drag.off -= dx / step;
    const v = -dx / step / Math.max(0.008, (now - drag.t) / 1000);
    drag.v += (v - drag.v) * 0.35;
    drag.x = e.clientX;
    drag.t = now;
  });

  pane.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'touch') return;
    ptr.inside = false;
    wake();
  });

  pane.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button !== 0 || e.target.closest('button, a')) return;
    drag.down = true;
    drag.id = e.pointerId;
    drag.x = e.clientX;
    drag.t = performance.now();
    drag.v = 0;
    drag.vel = 0;
    drag.moved = 0;
    wake();
  });

  const endDrag = (e) => {
    if (e.pointerType === 'touch' || !drag.down || e.pointerId !== drag.id) return;
    drag.down = false;
    drag.vel = clamp(drag.v, -6, 6);
    wake();
  };
  pane.addEventListener('pointerup', endDrag);
  pane.addEventListener('pointercancel', endDrag);

  pane.addEventListener('click', (e) => {
    if (performance.now() - lastTouchEnd < 500) return;
    if (drag.moved > 6 || e.target.closest('button, a')) return;
    const at = hovered >= 0 ? hovered : hitTest(e.clientX, e.clientY);
    const href = at >= 0 ? ITEMS[at].href : undefined;
    if (href) window.location.assign(href);
  });
})();
