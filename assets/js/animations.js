// Decorative animations: fireworks, rocket, paper plane, lanyard. Needs `calm` (reduced motion) from main.js.

let bumpCard = () => {}; // set by the lanyard below: gives the ID card a push

// Small thin fireworks in the site's colours: one burst, then two little ones beside it
const sparks = (x, y) => {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), d = Math.min(2, devicePixelRatio || 1);
  cv.className = 'sparks'; cv.width = cv.height = 360 * d; cv.style.left = `${x}px`; cv.style.top = `${y}px`;
  document.getElementById('to-top').parentElement.append(cv); g.scale(d, d); g.lineCap = 'round'; g.lineWidth = 1.6; // in the page wrapper, so the body clips it on phones
  const colors = ['#3D72AD', '#E9A23B', '#8FB4DC', '#F2A595'], rays = [];
  [[180, 180, 105, 20, 0], [250, 105, 52, 12, 200], [95, 125, 44, 10, 340]].forEach(([cx, cy, R, n, wait]) => {
    for (let i = 0; i < n; i++) rays.push({ cx, cy, wait, a: i / n * 6.283 + Math.random() * .12, R: R * (i % 2 ? .62 : 1) * (.9 + Math.random() * .2), color: colors[i % 4], star: i % 4 === 1 });
  });
  const t0 = performance.now();
  const draw = now => {
    g.clearRect(0, 0, 360, 360);
    let alive = false;
    for (const r of rays) {
      const k = (now - t0 - r.wait) / 1100;
      if (k < 1) alive = true;
      if (k <= 0 || k >= 1) continue;
      const e = 1 - (1 - k) ** 3, tail = Math.max(0, e - .28 * (1 - k)), fall = 22 * k * k, c = Math.cos(r.a), s = Math.sin(r.a);
      const px = r.cx + c * r.R * e, py = r.cy + s * r.R * e + fall;
      g.globalAlpha = Math.min(1, (1 - k) * 1.6); g.strokeStyle = g.fillStyle = r.color; g.beginPath();
      if (r.star) { const z = 4.5 * (1 - k * .5); g.moveTo(px, py - z); g.quadraticCurveTo(px, py, px + z, py); g.quadraticCurveTo(px, py, px, py + z); g.quadraticCurveTo(px, py, px - z, py); g.quadraticCurveTo(px, py, px, py - z); g.fill(); }
      else { g.moveTo(r.cx + c * r.R * tail, r.cy + s * r.R * tail + fall); g.lineTo(px, py); g.stroke(); }
    }
    if (alive) requestAnimationFrame(draw); else cv.remove();
  };
  requestAnimationFrame(draw);
};

// Back to top: shows once you're past the hero; click = rocket shakes, puffs smoke, flies up as the page scrolls and bumps into the ID card
(() => {
  const btn = document.getElementById('to-top'), rocket = btn.querySelector('.rocket');
  const toggle = () => btn.classList.toggle('show', scrollY > innerHeight * 0.8);
  addEventListener('scroll', toggle, { passive: true });
  toggle();

  btn.addEventListener('click', () => {
    if (btn.classList.contains('launch')) return;
    if (calm) { scrollTo({ top: 0, behavior: 'auto' }); return; }
    btn.classList.add('launch');
    for (let i = 0; i < 6; i++) { // smoke puffs
      const s = document.createElement('span');
      s.className = 'smoke';
      s.style.setProperty('--dx', `${(Math.random() * 2 - 1) * 22}px`);
      s.style.animationDelay = `${i * 60}ms`;
      s.addEventListener('animationend', () => s.remove());
      btn.append(s);
    }
    setTimeout(() => { // liftoff after a short rumble
      const start = scrollY, t0 = performance.now(), D = Math.min(1500, 700 + start * 0.12);
      const root = document.documentElement;
      root.style.scrollBehavior = 'auto'; // we drive the scroll ourselves
      // the rocket leaves its button, climbs, then dives into the ID card
      const T = D + 500, box = rocket.getBoundingClientRect(), x0 = box.left + box.width / 2, y0 = box.top + box.height / 2;
      const hit = document.querySelector('#card .hit'), ship = rocket.cloneNode(true);
      ship.classList.add('fly'); document.body.append(ship); rocket.style.visibility = 'hidden';
      let x = x0, y = y0, turn = 0;
      const tick = now => {
        const t = Math.max(0, now - t0), k = Math.min(1, t / D), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
        if (root.style.scrollBehavior) { scrollTo(0, start * (1 - e)); if (k === 1) root.style.scrollBehavior = ''; }
        const c = hit.getBoundingClientRect(), up = k < 1 ? scrollY : 0; // while scrolling: aim where the card will be
        const x3 = c.right - c.width * .1, y3 = c.top + up + c.height * .3, u = Math.min(1, t / T) ** 1.5, v = 1 - u;
        const nx = v ** 3 * x0 + 3 * v * v * u * x0 + 3 * v * u * u * (x3 + 60) + u ** 3 * x3, ny = v ** 3 * y0 + u ** 3 * y3;
        if (Math.hypot(nx - x, ny - y) > .5) turn = Math.atan2(nx - x, y - ny);
        x = nx; y = ny;
        ship.style.transform = `translate(${x}px, ${y}px) rotate(${turn}rad) scale(${1 + u * .5})`;
        if (t < T) return requestAnimationFrame(tick);
        ship.animate([{ opacity: 1 }, { opacity: 0, transform: `${ship.style.transform} scale(.3)` }], { duration: 180, fill: 'forwards' }).onfinish = () => ship.remove();
        bumpCard(-4); sparks(x + scrollX, y + scrollY);
        rocket.style.visibility = ''; btn.classList.remove('launch');
      };
      requestAnimationFrame(tick);
    }, 380);
  });
})();

// Paper plane: an endless little world (like the offline T-Rex game). The plane follows the terrain and leaves a fading dashed trail.
(() => {
  const cv = document.getElementById('plane'), g = cv.getContext('2d');
  const SPEED = 70, DASH = 4; // world px per second, trail sample distance
  let W = 0, H = 0, x = 0, y = 0, vy = 0, tilt = 0, trail = [];
  const rnd = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); }; // same place, same scenery
  const ground = wx => H - 34 - 13 * Math.sin(wx / 95) - 7 * Math.sin(wx / 41 + 1);
  const CELL = 74;
  const thing = i => { // what stands in cell i: nothing, a pine or a small warehouse
    const r = rnd(i), wx = i * CELL + rnd(i + .5) * 34;
    return r < .3 ? null : { wx, h: r > .86 ? 20 : 18 + r * 22, house: r > .86 };
  };
  const top = wx => { // highest point the plane has to clear around wx
    let t = ground(wx);
    for (let i = Math.floor((wx - 60) / CELL); i <= (wx + 60) / CELL; i++) {
      const o = thing(i);
      if (o) { const near = Math.max(0, 1 - Math.abs(o.wx - wx) / 60); t = Math.min(t, ground(wx) - o.h * near * near * (3 - 2 * near)); }
    }
    return t;
  };
  const px = () => W * .7; // where the plane sits on screen

  const step = dt => {
    x += SPEED * dt;
    const goal = top(x + px() + 22) - Math.max(30, H * .2) + 5 * Math.sin(x / 60);
    vy += ((goal - y) * 14 - vy * 6) * dt; // soft spring, so it glides instead of snapping
    y += vy * dt;
    tilt += (Math.atan2(vy, SPEED) * .8 - tilt) * Math.min(1, dt * 8);
    const tx = x + px() - 12;
    if (!trail.length || tx - trail.at(-1).x >= DASH) trail.push({ x: tx, y: y + 1, n: Math.floor(tx / DASH) });
    while (trail.length && trail[0].x < x - 10) trail.shift();
  };

  const poly = (pts, fill) => { g.beginPath(); pts.forEach(p => g.lineTo(p[0], p[1])); g.closePath(); g.fillStyle = fill; g.fill(); g.stroke(); };
  const draw = () => {
    g.clearRect(0, 0, W, H);
    g.lineJoin = g.lineCap = 'round';
    // clouds and far hills move slower than the ground
    g.fillStyle = '#fff';
    for (let i = Math.floor((x * .25 - 60) / 130); i * 130 < x * .25 + W + 60; i++) {
      const cx = i * 130 + rnd(i + 7) * 60 - x * .25, cy = 16 + rnd(i + 9) * H * .28;
      g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.arc(cx + 11, cy - 5, 10, 0, 7); g.arc(cx + 24, cy, 8, 0, 7); g.rect(cx, cy, 24, 8); g.fill();
    }
    g.fillStyle = '#DCE6F1'; g.beginPath(); g.moveTo(0, H);
    for (let sx = 0; sx <= W + 6; sx += 6) g.lineTo(sx, H - 54 - 16 * Math.sin((sx + x * .5) / 70) - 8 * Math.sin((sx + x * .5) / 31));
    g.lineTo(W, H); g.fill();
    // things on the ground
    g.lineWidth = 1.4;
    for (let i = Math.floor((x - 30) / CELL); i * CELL < x + W + 30; i++) {
      const o = thing(i); if (!o) continue;
      const sx = o.wx - x, b = ground(o.wx) + 2;
      g.strokeStyle = '#3D72AD';
      if (o.house) {
        poly([[sx - 13, b], [sx - 13, b - 12], [sx, b - o.h], [sx + 13, b - 12], [sx + 13, b]], '#FFEEDD');
        g.fillStyle = '#E9A23B'; g.fillRect(sx - 5, b - 9, 10, 9);
      } else {
        g.beginPath(); g.moveTo(sx, b); g.lineTo(sx, b - 6); g.stroke();
        poly([[sx - 7, b - 5], [sx, b - o.h], [sx + 7, b - 5]], '#EAF1FF');
      }
    }
    // ground line with little marks
    g.beginPath(); g.moveTo(0, H);
    for (let sx = 0; sx <= W + 4; sx += 4) g.lineTo(sx, ground(sx + x));
    g.lineTo(W, H); g.globalCompositeOperation = 'destination-out'; g.fill(); g.globalCompositeOperation = 'source-over'; // cut the far hills off below the ground, keeping the page background
    g.strokeStyle = '#3D72AD'; g.lineWidth = 1.8; g.beginPath();
    for (let sx = 0; sx <= W + 4; sx += 4) g.lineTo(sx, ground(sx + x));
    g.stroke();
    g.strokeStyle = '#A9BFD6'; g.lineWidth = 1.5; g.beginPath();
    for (let i = Math.floor(x / 23); i * 23 < x + W; i++) {
      const wx = i * 23 + rnd(i) * 14, d = 7 + rnd(i + 3) * 14;
      g.moveTo(wx - x, ground(wx) + d); g.lineTo(wx - x + 2 + rnd(i + 5) * 6, ground(wx) + d);
    }
    g.stroke();
    // trail: dashes stay where they were flown and fade with age
    g.strokeStyle = '#28609A'; g.lineWidth = 2;
    for (let k = 1; k < trail.length; k++) {
      if (trail[k].n % 4 > 1) continue;
      g.globalAlpha = Math.max(0, 1 - (trail.at(-1).x - trail[k].x) / (px() * .92)) ** 1.4;
      g.beginPath(); g.moveTo(trail[k - 1].x - x, trail[k - 1].y); g.lineTo(trail[k].x - x, trail[k].y); g.stroke();
    }
    g.globalAlpha = 1;
    // plane
    g.save(); g.translate(px(), y); g.rotate(tilt); g.strokeStyle = '#28609A'; g.lineWidth = 1.5;
    poly([[20, 0], [-13, 10], [-6, 1]], '#BFD4EC');
    poly([[20, 0], [-15, -12], [-6, 1]], '#fff');
    g.restore();
  };

  const fit = () => {
    const r = cv.parentElement.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    if (!r.width) return;
    W = cv.parentElement.clientWidth; H = cv.parentElement.clientHeight;
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    y = H * .4; vy = tilt = 0; trail = [];
    for (let i = 0; i < 400; i++) step(1 / 60); // start mid-flight, trail included
    draw();
  };
  new ResizeObserver(fit).observe(cv.parentElement);
  if (calm) return; // reduced motion: one still picture
  let raf = 0, t0 = 0;
  const frame = t => { step(Math.min(.05, (t - t0) / 1000)); t0 = t; draw(); raf = requestAnimationFrame(frame); };
  new IntersectionObserver(es => { // only runs while you can see it
    cancelAnimationFrame(raf);
    if (es.at(-1).isIntersecting) { t0 = performance.now(); raf = requestAnimationFrame(frame); }
  }).observe(cv);
})();

// Lanyard: one braided Verlet cord + rigid card. Swings away from the cursor and can be dragged.
(() => {
  const stage = document.getElementById('badge');
  const svg = stage.querySelector('svg'), card = document.getElementById('card');
  const cord = [...stage.querySelectorAll('[data-cord] path')];
  const LEN = 350, MID = 0.55, SEGS = 20, ITER = 14, GRAV = 0.45, DAMP = 0.988;
  const PUSH_R = 210, PUSH = 1.6;
  const pt = (x, y, w) => ({ x, y, px: x, py: y, w });
  let C, B, rope, free, anchor, reach, w = 0, K = 1, size = '', last = '', still = 0;

  const init = () => {
    const r = stage.getBoundingClientRect();
    K = Math.min(1, r.height / 400, r.width / 250); // the card shrinks on small screens
    w = r.width / K;
    if (!w) return; // hidden below the lg breakpoint
    const h = r.height / K, ext = (r.top + scrollY + 40) / K;
    const sl = Math.min(240, r.left / K), sr = Math.min(240, (document.documentElement.clientWidth - r.right) / K);
    Object.assign(svg.style, { left: `${-sl * K}px`, top: `${-ext * K}px`, width: `${(w + sl + sr) * K}px`, height: `${(h + ext) * K}px` });
    svg.setAttribute('viewBox', `${-sl} ${-ext} ${w + sl + sr} ${h + ext}`);
    Object.assign(card.style, { width: `${350 * K}px`, height: `${450 * K}px`, transformOrigin: `${175 * K}px ${20 * K}px` }); // origin = the clip
    still = 0;
    const ay = -ext - 200; // anchor above the top edge of the page
    const cx = w / 2, cy = Math.max(30, h / 2 - LEN * MID);
    C = pt(cx, cy, 0.3);
    B = pt(cx, cy + LEN, 0.3);
    B.px -= 16; // initial swing
    const len = (cy - ay) * 1.03;
    const pts = Array.from({ length: SEGS }, (_, i) => pt(cx, ay + (cy - ay) * i / SEGS, i ? 1 : 0));
    pts.push(C);
    rope = { pts, seg: len / SEGS };
    free = [...pts.slice(1, -1), C, B];
    anchor = { x: cx, y: ay };
    reach = len;
  };

  const solve = (a, b, len, slack) => {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6;
    if (slack && d <= len) return; // the cord only pulls when taut
    const ws = a.w + b.w;
    if (!ws) return;
    const k = (d - len) / d / ws;
    a.x += dx * k * a.w; a.y += dy * k * a.w;
    b.x -= dx * k * b.w; b.y -= dy * k * b.w;
  };

  const m = { x: -1e4, y: -1e4 };
  let drag = null;
  const local = e => { const r = stage.getBoundingClientRect(); m.x = (e.clientX - r.left) / K; m.y = (e.clientY - r.top) / K; still = 0; };
  addEventListener('pointermove', local, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { m.x = m.y = -1e4; });
  card.addEventListener('pointerdown', e => {
    e.preventDefault(); local(e);
    drag = { ox: C.x - m.x, oy: C.y - m.y };
    card.classList.add('drag'); card.setPointerCapture(e.pointerId);
  });
  const up = () => { drag = null; card.classList.remove('drag'); };
  card.addEventListener('pointerup', up);
  card.addEventListener('pointercancel', up);

  const step = () => {
    for (const p of free) {
      const vx = (p.x - p.px) * DAMP, vy = (p.y - p.py) * DAMP;
      p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + GRAV;
    }
    if (!drag && !calm) { // push the card away from the cursor
      const dx = C.x + (B.x - C.x) * MID - m.x, dy = C.y + (B.y - C.y) * MID - m.y, d = Math.hypot(dx, dy);
      if (d < PUSH_R && d > 1e-3) { const f = (1 - d / PUSH_R) ** 2 * PUSH; B.x += dx / d * f; C.x += dx / d * f * 0.35; }
    }
    for (let it = 0; it < ITER; it++) {
      for (let j = 0; j < SEGS; j++) solve(rope.pts[j], rope.pts[j + 1], rope.seg, true);
      solve(C, B, LEN, false);
      if (drag) {
        let tx = m.x + drag.ox, ty = m.y + drag.oy;
        const dx = tx - anchor.x, dy = ty - anchor.y, d = Math.hypot(dx, dy);
        if (d > reach) { const k = Math.min(reach + (d - reach) * 0.12, reach * 1.08) / d; tx = anchor.x + dx * k; ty = anchor.y + dy * k; }
        C.x = tx; C.y = ty;
      }
    }
  };

  const f1 = v => v.toFixed(1);
  const path = pts => {
    let d = `M${f1(pts[0].x)} ${f1(pts[0].y)}`;
    for (let i = 1; i < pts.length - 1; i++) d += ` Q${f1(pts[i].x)} ${f1(pts[i].y)} ${f1((pts[i].x + pts[i + 1].x) / 2)} ${f1((pts[i].y + pts[i + 1].y) / 2)}`;
    const l = pts.at(-1);
    return `${d} L${f1(l.x)} ${f1(l.y)}`;
  };
  const render = () => {
    const ux = (B.x - C.x) / LEN, uy = (B.y - C.y) / LEN;
    const t = `translate(${((C.x - 175) * K).toFixed(2)}px, ${((C.y - 20) * K).toFixed(2)}px) rotate(${(Math.atan2(-ux, uy) * 180 / Math.PI).toFixed(3)}deg)`, d = path(rope.pts);
    if (t + d === last) return; // at rest: nothing to repaint
    last = t + d;
    card.style.transform = t;
    cord.forEach(p => p.setAttribute('d', d));
  };

  const fit = () => { // phones fire resize when the address bar hides: only rebuild if the stage really changed
    const s = `${innerWidth} ${stage.clientHeight}`;
    if (s !== size) { size = s; init(); }
  };
  fit();
  addEventListener('resize', fit);
  if (calm) { if (w) { for (let i = 0; i < 300; i++) step(); render(); } return; }
  bumpCard = v => { B.px -= v; C.px -= v * .35; still = 0; };
  let raf = 0;
  const frame = () => {
    if (still < 40) { // come to a full stop once the swing is too small to see
      step(); render();
      still = !drag && Math.hypot(B.x - B.px, B.y - B.py) < 0.02 && Math.hypot(C.x - C.px, C.y - C.py) < 0.02 ? still + 1 : 0;
    }
    raf = requestAnimationFrame(frame);
  };
  new IntersectionObserver(es => { // no work at all once the card is off screen
    cancelAnimationFrame(raf);
    if (es.at(-1).isIntersecting && w) frame();
  }).observe(stage);
})();
