/* Samiul Islam portfolio: motion and play.
   One idea runs through it: things arrive in a mess, and design tidies them up. */
(() => {
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const clamp = (a, v, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const SPRING = 'linear(0,0.043,0.157,0.314,0.493,0.673,0.839,0.981,1.092,1.17,1.216,1.233,1.227,1.204,1.169,1.127,1.085,1.045,1.011,0.983,0.964,0.951,0.946,0.946,0.951,0.959,0.968,0.978,0.988,0.996,1.003,1.008,1.011,1.012,1.013,1.012,1.01,1.008,1.006,1.003,1)';
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; };

/* Small burst of paper for things that go right. */
function burst(x, y, n = 16) {
  if (calm) return;
  const colors = ['#2340e6', '#0b6a50', '#ffc629', '#17110e', '#e6e3ff', '#fff'];
  for (let i = 0; i < n; i++) {
    const p = el('i', 'bit'); p.style.cssText = `left:${x}px;top:${y}px;background:${colors[i % 6]};border-radius:${i % 3 ? '3px' : '50%'}`;
    document.body.append(p);
    const a = rand(-Math.PI, 0), v = rand(70, 190), dx = Math.cos(a) * v, up = Math.sin(a) * v - 40;
    p.animate([
      { transform: 'translate(0,0) rotate(0) scale(.6)' },
      { transform: `translate(${dx * .7}px,${up}px) rotate(${rand(-200, 200)}deg) scale(1)`, easing: 'cubic-bezier(.4,0,.8,.6)', opacity: 1, offset: .4 },
      { opacity: 1, offset: .8 },
      { transform: `translate(${dx * 1.2}px,${up + rand(180, 320)}px) rotate(${rand(-600, 600)}deg) scale(.8)`, opacity: 0 }
    ], { duration: rand(800, 1300), easing: 'cubic-bezier(.15,.7,.4,1)' }).finished.then(() => p.remove(), () => p.remove());
  }
}

/* Form fields with real weight: take() lets one fall, back() returns it to its place. */
class Heap {
  constructor(sec, signal) {
    const M = this.M = window.Matter; this.sec = sec; this.signal = signal; this.items = new Map(); this.raf = 0; this.seen = false;
    this.engine = M.Engine.create({ enableSleeping: true }); this.engine.gravity.y = 1.15; this.size();
    const ro = new ResizeObserver(() => { if (sec.clientWidth !== this.W || sec.clientHeight !== this.H) { this.size(); this.wake(); } }); ro.observe(sec);
    const io = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; if (this.seen) this.wake(); }); io.observe(sec);
    signal.addEventListener('abort', () => { ro.disconnect(); io.disconnect(); cancelAnimationFrame(this.raf); });
  }
  size() {
    const { M } = this, W = this.W = this.sec.clientWidth, H = this.H = this.sec.clientHeight, T = 200, o = { isStatic: true, friction: .6 };
    if (this.walls) M.Composite.remove(this.engine.world, this.walls);
    this.walls = [M.Bodies.rectangle(W / 2, H + T / 2, W + 800, T, o), M.Bodies.rectangle(-T / 2, H / 2 - 1500, T, H + 4000, o), M.Bodies.rectangle(W + T / 2, H / 2 - 1500, T, H + 4000, o)];
    M.Composite.add(this.engine.world, this.walls); this.items.forEach(t => M.Sleeping.set(t.b, false));
  }
  take(c) {
    if (this.items.has(c)) return;
    const { M } = this, s = this.sec.getBoundingClientRect(), g = c.parentNode, f = g.getBoundingClientRect(), w = c.offsetWidth, h = c.offsetHeight;
    const hx = f.left - s.left + c.offsetLeft - g.offsetLeft + w / 2, hy = f.top - s.top + c.offsetTop - g.offsetTop + h / 2;
    const b = M.Bodies.rectangle(hx, hy, w, h, { restitution: .42, friction: .3, frictionAir: .013, density: .0012, chamfer: { radius: 12 } });
    M.Body.setVelocity(b, { x: rand(-5, 5), y: rand(-7, -2) }); M.Body.setAngularVelocity(b, rand(-.09, .09));
    const t = { c, b, hx, hy, off: new AbortController() }; c.classList.add('loose');
    M.Composite.add(this.engine.world, b); this.items.set(c, t); this.hold(t); this.wake();
  }
  drop(c) { const t = this.items.get(c); this.M.Composite.remove(this.engine.world, t.b); t.off.abort(); this.items.delete(c); const from = c.style.transform; c.style.transform = ''; return from; }
  back(c) { if (!this.items.has(c)) return; const from = this.drop(c); c.animate([{ transform: from }, { transform: 'none' }], { duration: 750, easing: SPRING }).finished.then(() => { if (!this.items.has(c)) c.classList.remove('loose'); }, () => {}); }
  hold(t) {
    const { M } = this, o = { signal: t.off.signal }; let k = null;
    const at = e => { const r = this.sec.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    t.c.addEventListener('pointerdown', e => {
      if (e.button) return; e.preventDefault(); t.c.setPointerCapture(e.pointerId); const p = at(e); t.held = true;
      k = M.Constraint.create({ pointA: p, bodyB: t.b, pointB: { x: p.x - t.b.position.x, y: p.y - t.b.position.y }, stiffness: .18, damping: .14, length: 0 });
      M.Composite.add(this.engine.world, k); this.items.forEach(i => M.Sleeping.set(i.b, false)); this.wake();
    }, o);
    t.c.addEventListener('pointermove', e => { if (k) { k.pointA = at(e); this.wake(); } }, o);
    const up = () => { if (k) M.Composite.remove(this.engine.world, k); k = null; t.held = false; this.wake(); };
    t.c.addEventListener('pointerup', up, o); t.c.addEventListener('pointercancel', up, o);
  }
  wake() { if (this.seen) this.raf ||= requestAnimationFrame(n => { this.t = n; this.loop(n); }); }
  loop(now) {
    const { M } = this; let busy = false; this.acc = Math.min(50, (this.acc || 0) + now - this.t); this.t = now;
    while (this.acc >= 1000 / 60) { this.acc -= 1000 / 60; M.Engine.update(this.engine, 1000 / 60); }
    this.items.forEach(({ c, b, hx, hy, held }) => {
      const v = b.velocity, sp = Math.hypot(v.x, v.y); if (sp > 38) M.Body.setVelocity(b, { x: v.x / sp * 38, y: v.y / sp * 38 });
      if (b.position.y > this.H + 150 || b.position.x < -150 || b.position.x > this.W + 150) M.Body.setPosition(b, { x: this.W * rand(.2, .8), y: 0 });
      c.style.transform = `translate(${(b.position.x - hx).toFixed(2)}px,${(b.position.y - hy).toFixed(2)}px) rotate(${b.angle.toFixed(4)}rad)`;
      if (!b.isSleeping || held) busy = true;
    });
    this.raf = this.seen && busy ? requestAnimationFrame(n => this.loop(n)) : 0;
  }
}

function mount() {
  const ac = new AbortController(), { signal } = ac, root = document.documentElement;
  const on = (t, e, f, o) => t && t.addEventListener(e, f, { ...o, signal });
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const seen = (nodes, f, o = { threshold: .35 }) => { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); f(e.target); } }), o); nodes.forEach(n => io.observe(n)); signal.addEventListener('abort', () => io.disconnect()); };

  /* One scroll clock. Everything that reacts to scrolling reads its speed from here. */
  const watchers = []; let last = scrollY, vel = 0, tick = 0;
  const run = () => {
    const y = scrollY, d = y - last; last = y; vel += (d - vel) * .22; if (Math.abs(vel) < .05) vel = 0;
    let more = vel !== 0 || d !== 0; for (const w of watchers) if (w(vel, y)) more = true;
    tick = more && !signal.aborted ? requestAnimationFrame(run) : 0;
  };
  const stir = () => { tick ||= requestAnimationFrame(run); };
  on(window, 'scroll', stir, { passive: true }); on(window, 'resize', stir);

  /* Headlines: letters widen under the pointer while the rest of the line gives way. */
  const stretchy = (h, sweepOnSight) => {
    h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim()); let n = 0;
    const lines = $$('.l', h).map(l => { const t = l.textContent; l.textContent = '';
      return [...t].map(c => { const s = el('span', 'ch'); s.ariaHidden = 'true'; s.textContent = c; s.style.setProperty('--i', n++); l.append(s); return { s, w: 100, x: 0, y: 0 }; }); });
    h.classList.add('split');
    let mx = -999, my = -999, power = 0, goal = 0, raf = 0;
    const measure = () => { const top = h.getBoundingClientRect(); lines.forEach(line => { line.forEach(c => { c.x = c.s.offsetLeft + c.s.offsetWidth / 2; c.y = c.s.offsetTop + c.s.offsetHeight / 2; }); }); return top; };
    const frame = () => {
      power += (goal - power) * .12; let busy = Math.abs(goal - power) > .01;
      for (const line of lines) {
        const bump = line.map(c => 62 * power * Math.exp(-(((c.x - mx) / 130) ** 2) - ((c.y - my) / 90) ** 2)), mean = bump.reduce((a, b) => a + b, 0) / bump.length;
        line.forEach((c, i) => { const to = clamp(55, 100 + bump[i] - mean, 150); if (Math.abs(to - c.w) > .3) { c.w += (to - c.w) * .2; c.s.style.fontStretch = c.w.toFixed(1) + '%'; busy = true; } });
      }
      raf = busy && !signal.aborted ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => { raf ||= requestAnimationFrame(frame); };
    const point = e => { const r = h.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; goal = 1; wake(); };
    const area = h.closest('section') || h;
    if (fine) { on(area, 'pointermove', point); on(area, 'pointerleave', () => { goal = 0; wake(); }); }
    const sweep = () => { measure(); const t0 = performance.now(), W = h.offsetWidth, mid = h.offsetHeight / 2;
      const go = t => { if (signal.aborted) return; const p = (t - t0) / 1300; if (p > 1) { goal = 0; return wake(); } mx = W * (p * 1.15 - .08); my = mid; goal = 1; wake(); requestAnimationFrame(go); }; requestAnimationFrame(go); };
    on(window, 'resize', measure); measure();
    return sweep;
  };

  /* Headings pop up word by word, like jelly. */
  const words = h => { let n = 0; const walk = node => [...node.childNodes].forEach(c => {
      if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w => { if (!w.trim()) return f.append(w); const s = el('span', 'w'); s.textContent = w; s.style.setProperty('--i', n++); f.append(s); }); c.replaceWith(f); }
      else walk(c); }); walk(h); h.classList.add('pop'); };

  const h1 = $('.hero h1'), endH = $('.end h2');
  if (!calm) {
    $$('h2,.panel h3,.case h1').filter(h => h !== endH).forEach(words);
    seen($$('.pop'), h => h.classList.add('in'), { threshold: .2, rootMargin: '0px 0px -8% 0px' });
    const ups = $$('.facts>div,.who p,.panel li,.two>div>*,.seo li,.serv details,.faq details,.path li>*,.rail a');
    ups.forEach(n => { n.classList.add('up'); n.style.setProperty('--i', [...n.parentNode.children].indexOf(n) % 6); });
    seen(ups, n => n.classList.add('in'), { threshold: 0, rootMargin: '0px 200px -6% 200px' });
    if (h1) { const sweep = stretchy(h1); const go = () => { if (signal.aborted) return; root.classList.add('ready'); setTimeout(sweep, 950); }; Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))]).then(go); }
    if (endH) { const sweep = stretchy(endH); seen([endH], () => { endH.classList.add('in'); setTimeout(sweep, 700); }, { threshold: .3 }); }
  } else root.classList.add('ready');
  $$('.next span').forEach(s => { const near = e => { const r = s.closest('.next').getBoundingClientRect(); s.style.fontStretch = (70 + 75 * (e.clientX - r.left) / r.width).toFixed(1) + '%'; }; if (fine && !calm) { on(s.closest('.next'), 'pointermove', near); on(s.closest('.next'), 'pointerleave', () => { s.style.fontStretch = ''; }); } });

  /* Hero: project cards in a loose pile, and one button that puts them in order. */
  const hero = $('.hero'), pile = $('.pile');
  let cards = null;
  if (pile) {
    let z = 10, raf = 0, t0 = 0, px = 0, py = 0, neat = false;
    const depth = [16, -12, 22, -16];
    const list = $$('.card', pile).map((n, i) => ({ n, i, r0: parseFloat(n.style.getPropertyValue('--r')), x: 0, y: 0, r: 0, s: 1, vx: 0, vy: 0, vr: 0, vs: 0, ox: 0, oy: 0, held: false }));
    list.forEach(c => { c.r = c.r0; });
    const paint = c => { c.n.style.transform = `translate(${c.x.toFixed(2)}px,${c.y.toFixed(2)}px) rotate(${c.r.toFixed(2)}deg) scale(${c.s.toFixed(4)})`; };
    /* two justified rows: pictures keep their proportions and share one height per row */
    const grid = () => { const W = pile.clientWidth, g = 14, plan = [[0, 2], [1, 3]]; let y = 0; const hs = plan.map(r => (W - g) / r.reduce((a, i) => a + list[i].n.offsetWidth / list[i].n.offsetHeight, 0)), fit = Math.min(1, pile.clientHeight / (hs[0] + hs[1] + g));
      plan.forEach((r, k) => { const h = hs[k] * fit; let x = (W - (W - g) * fit - g) / 2; r.forEach(i => { const c = list[i], w = h * c.n.offsetWidth / c.n.offsetHeight; c.g = { x: x + w / 2 - c.n.offsetLeft - c.n.offsetWidth / 2, y: y + h / 2 - c.n.offsetTop - c.n.offsetHeight / 2, s: h / c.n.offsetHeight }; x += w + g; }); y += h + g; }); };
    const goal = c => neat ? { x: c.g.x, y: c.g.y, r: 0, s: c.g.s } : { x: c.ox + px * depth[c.i], y: c.oy + py * depth[c.i], r: c.r0, s: c.over ? 1.035 : 1 };
    const frame = now => {
      const dt = Math.min(.04, (now - t0) / 1000 || .016); t0 = now; let busy = false;
      for (const c of list) {
        const g = goal(c), k = neat ? 150 : 170, d = neat ? 17 : 16;
        if (c.held) { g.x = c.x; g.y = c.y; g.r = (neat ? 0 : c.r0) + clamp(-16, c.dx * 1.1, 16); g.s = (neat ? c.g.s : 1) * 1.04; c.dx *= .85; busy = true; }
        for (const [p, v, kk] of [['x', 'vx', 1], ['y', 'vy', 1], ['r', 'vr', 1], ['s', 'vs', 1]]) { if (c.held && (p === 'x' || p === 'y')) continue; for (let q = 0; q < 2; q++) { c[v] += (-k * kk * (c[p] - g[p]) - d * c[v]) * dt / 2; c[p] += c[v] * dt / 2; } }
        if (Math.abs(c.x - g.x) + Math.abs(c.y - g.y) + Math.abs(c.r - g.r) + Math.abs(c.s - g.s) * 200 + Math.abs(c.vx) * .02 + Math.abs(c.vy) * .02 > .1) busy = true;
        paint(c);
      }
      raf = busy && !signal.aborted ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => { if (calm) { list.forEach(c => { const g = goal(c); if (!c.held) Object.assign(c, g); paint(c); }); return; } if (!raf) { t0 = performance.now(); raf = requestAnimationFrame(frame); } };
    cards = { tidy() { grid(); neat = true; wake(); }, mess() { neat = false; list.forEach(c => { c.ox = c.oy = 0; if (!calm) { c.vr += rand(-160, 160); c.vy -= rand(200, 600); } }); wake(); } };
    on(window, 'resize', () => { if (neat) { grid(); wake(); } });
    if (fine && !calm) { on(hero, 'pointermove', e => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; wake(); }); on(hero, 'pointerleave', () => { px = py = 0; wake(); }); }
    list.forEach(c => {
      const n = c.n; let sx, sy, lx, ly, lt, vx = 0, vy = 0, moved = 0; paint(c);
      n.dataset.cursor = 'Drag or open';
      on(n, 'dragstart', e => e.preventDefault());
      on(n, 'pointerenter', () => { if (fine) { c.over = true; wake(); } }); on(n, 'pointerleave', () => { c.over = false; wake(); });
      on(n, 'pointerdown', e => { if (e.button) return; n.setPointerCapture(e.pointerId); n.style.animation = 'none'; n.style.zIndex = ++z; c.held = true; c.dx = c.vx = c.vy = vx = vy = moved = 0; sx = lx = e.clientX; sy = ly = e.clientY; lt = e.timeStamp; wake(); });
      on(n, 'pointermove', e => { if (!c.held) return; const dx = e.clientX - lx, dy = e.clientY - ly, dt = Math.max(6, e.timeStamp - lt); c.x += dx; c.y += dy; c.dx = c.dx * .6 + dx * .8; vx = vx * .5 + dx / dt * .5; vy = vy * .5 + dy / dt * .5; lx = e.clientX; ly = e.clientY; lt = e.timeStamp; moved = Math.max(moved, Math.hypot(lx - sx, ly - sy)); wake(); });
      const drop = e => { if (!c.held) return; c.held = false; if (e.timeStamp - lt > 90 || calm) vx = vy = 0;
        const L = pile.clientWidth * .34, T = pile.clientHeight * .3; c.ox = clamp(-L, c.x + vx * 190, L); c.oy = clamp(-T, c.y + vy * 190, T); c.vx = vx * 1000; c.vy = vy * 1000; wake(); };
      on(n, 'pointerup', drop); on(n, 'pointercancel', drop);
      on(n, 'click', e => { if (moved > 6 && e.detail) { e.preventDefault(); e.stopImmediatePropagation(); } moved = 0; });
    });
  }
  const tidy = $('.tidy');
  if (tidy && cards) {
    tidy.hidden = false; let neat = false;
    on(tidy, 'click', () => { neat = !neat; tidy.setAttribute('aria-pressed', neat); tidy.querySelector('span').textContent = neat ? 'Mess it up' : 'Tidy up'; neat ? cards.tidy() : cards.mess(); });
  }

  /* Portrait: press it for a new frame */
  const face = $('.face');
  if (face) { const shapes = ['22px', '50%', '50% 50% 22px 22px', '62% 38% 46% 54% / 48% 60% 40% 52%', '22px 50% 50% 50%']; let i = 0;
    on(face, 'click', () => { i = (i + 1) % shapes.length; face.style.setProperty('--shape', shapes[i]); if (!calm) face.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.08,.88)' }, { transform: 'scale(1,1)' }], { duration: 700, easing: SPRING }); }); }

  /* Case study panels: the one being covered sinks back into the stack. */
  const panels = $$('.panel');
  if (panels.length && !calm) { const wide = matchMedia('(min-width:1000px) and (min-height:720px)');
    watchers.push(() => { if (!wide.matches) { panels.forEach(p => { p.style.transform = ''; }); return; }
      for (let i = 0; i < panels.length - 1; i++) { const top = panels[i + 1].getBoundingClientRect().top, p = clamp(0, 1 - (top - 64) / (innerHeight - 64), 1); panels[i].style.transform = p > 0 && p < 1 ? `scale(${1 - p * .08})` : ''; } }); }

  /* Project pictures: tilt toward the pointer, and each one plays its own idea. */
  const box100 = (n, x, y, w, h, W, H) => { n.style.left = x / W * 100 + '%'; n.style.top = y / H * 100 + '%'; n.style.width = w / W * 100 + '%'; n.style.height = h / H * 100 + '%'; return n; };
  $$('.live').forEach(l => {
    const t = $('.tilt', l); if (!fine || calm) return;
    on(l, 'pointermove', e => { const r = l.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; t.style.transform = `rotateX(${(-y * 9).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg)`; $$('.tile', t).forEach((n, i) => { const d = 10 + i * 5; n.style.translate = `${(-x * d).toFixed(1)}px ${(-y * d).toFixed(1)}px`; }); });
    on(l, 'pointerleave', () => { t.style.transform = ''; $$('.tile', t).forEach(n => { n.style.translate = ''; }); });
  });
  const hint = (t, label, f) => { const b = el('button', 'hot'); b.type = 'button'; b.textContent = label; t.parentNode.append(b); on(b, 'click', f); return b; };
  const plays = {
    agrani(t) { const W = 1360, H = 760, cover = box100(el('div', 'veil', '<span>Tap for balance</span>'), 813, 187, 228, 36, W, H); cover.ariaHidden = 'true'; t.append(cover);
      let shown = true; const btn = hint(t, 'Hide balance', () => set(!shown)); const set = v => { shown = v; cover.classList.toggle('off', v); btn.textContent = v ? 'Hide balance' : 'Show balance'; };
      set(calm); return () => { setTimeout(() => !signal.aborted && set(true), 1100); }; },
    keel(t) { const W = 1600, H = 903, tops = [711, 703, 689, 677, 667, 657, 648], dark = [752, 754, 753, 756, 759, 759, 760], xs = [507, 560, 612, 664, 717, 769, 822];
      const c = box100(el('div', 'bars'), 497, 640, 376, 129, W, H); c.ariaHidden = 'true';
      xs.forEach((x, i) => { const b = el('i'); b.style.cssText = `left:${(x - 497) / 376 * 100}%;width:${27 / 376 * 100}%;height:${(769 - tops[i]) / 129 * 100}%;--i:${i};--d:${(769 - dark[i]) / (769 - tops[i]) * 100}%`; c.append(b); });
      const play = () => { if (calm) return; t.append(c); c.classList.remove('go'); c.offsetWidth; c.classList.add('go'); clearTimeout(c.t); c.t = setTimeout(() => c.remove(), 1700); };
      hint(t, 'Replay the week', play); if (!calm) t.append(c); return () => setTimeout(play, 350); },
    cove(t) { const W = 1130, H = 800, done = new Set(); const names = ['Confirm the address', 'Confirm delivery', 'Confirm the card'];
      const pay = box100(el('button', 'pay'), 899.5, 696, 112, 40, W, H); pay.type = 'button'; pay.ariaLabel = 'Pay in the demo'; pay.innerHTML = '<span>Paid</span>';
      const ticks = [215, 273, 331].map((y, i) => { const b = box100(el('button', 'tick', '<svg viewBox="0 0 24 24"><path pathLength="1" d="M5 12.5l4.600 4.700L19 7.400"/></svg>'), 728, y, 283, 52, W, H); b.type = 'button'; b.ariaLabel = names[i]; b.ariaPressed = 'false'; t.append(b);
        on(b, 'click', () => mark(i, !done.has(i))); return b; });
      const mark = (i, v) => { v ? done.add(i) : done.delete(i); ticks[i].ariaPressed = v; pay.classList.toggle('ready', done.size === 3); pay.classList.remove('paid'); more.textContent = 'Press pay'; };
      t.append(pay); const more = hint(t, 'Press pay', () => press()); on(pay, 'click', () => press());
      const press = () => { if (pay.classList.contains('paid')) return [0, 1, 2].forEach(i => mark(i, false)); [0, 1, 2].forEach(i => mark(i, true)); pay.classList.add('paid'); more.textContent = 'Start again'; const r = pay.getBoundingClientRect(); burst(r.left + r.width / 2, r.top, 26); };
      return () => [0, 1, 2].forEach(i => setTimeout(() => !signal.aborted && mark(i, true), calm ? 0 : 600 + i * 380)); },
    video(t) { const W = 1446, H = 717, src = $('img', t).getAttribute('src'); if (calm) return () => {};
      const back = box100(el('div', 'dark'), 757, 44, 616, 650, W, H); t.append(back);
      const tiles = [[769, 55, 225, 383, 30], [1012, 55, 350, 196, 12], [1012, 270, 350, 196, 12], [769, 457, 225, 225, 10], [1012, 486, 350, 196, 12]].map(([x, y, w, h, r], i) => { const n = box100(el('div', 'tile'), x, y, w, h, W, H); n.style.cssText += `;background-image:url("${src}");background-size:${W / w * 100}% ${H / h * 100}%;background-position:${x / (W - w) * 100}% ${y / (H - h) * 100}%;border-radius:${r / W * 100}cqw;--i:${i}`; t.append(n); return n; });
      [back, ...tiles].forEach(n => { n.ariaHidden = 'true'; });
      const play = () => { tiles.forEach(n => n.classList.remove('in')); t.offsetWidth; tiles.forEach(n => n.classList.add('in')); };
      hint(t, 'Shuffle the frames', play); return () => tiles.forEach(n => n.classList.add('in')); }
  };
  $$('.live[data-live]').forEach(l => { const t = $('.tilt', l), start = plays[l.dataset.live](t); seen([l], start, { threshold: .55 }); signal.addEventListener('abort', () => $$('.hot,.veil,.bars,.tick,.pay,.dark,.tile', l).forEach(n => n.remove())); });

  /* Checkout: 23 fields down to 9. The ones you cut really fall out of the form. */
  const range = $('#cut');
  if (range) {
    const sec = range.closest('.toy'), fields = $('.fields', sec), cells = $$('i', fields), out = $('#count'); let now = 23, heap = null;
    if (window.Matter && !calm) {
      heap = new Heap(sec, signal); let w = innerWidth;
      on(window, 'resize', () => { if (Math.abs(w - innerWidth) < 3) return; w = innerWidth; cells.forEach(c => { if (heap.items.has(c)) { heap.drop(c); c.classList.remove('loose'); } }); cells.forEach((c, i) => { if (i >= now) heap.take(c); }); });
    }
    const draw = () => { const n = 32 - range.value; if (n === now && draw.done) return; draw.done = true;
      out.textContent = n; out.style.fontStretch = (55 + (n - 9) / 14 * 80).toFixed(0) + '%'; range.setAttribute('aria-valuetext', n + ' form fields'); now = n;
      cells.forEach((c, i) => { const cut = i >= n; if (heap) cut ? heap.take(c) : heap.back(c); else c.classList.toggle('out', cut); });
      if (!calm) out.animate([{ transform: 'scale(1.06,.9)' }, { transform: 'none' }], { duration: 500, easing: SPRING }); };
    on(range, 'input', draw); draw();
    signal.addEventListener('abort', () => cells.forEach(c => { c.style.transform = ''; c.classList.remove('loose', 'out'); }));
  }

  /* Gallery: drag with the mouse, throw it, and the cards lean into the movement. */
  const rail = $('.rail');
  if (rail) {
    const step = d => rail.scrollBy({ left: d * rail.firstElementChild.offsetWidth, behavior: calm ? 'auto' : 'smooth' });
    $$('[data-go]').forEach(b => on(b, 'click', () => step(+b.dataset.go)));
    if (fine) { let down = false, sx, sl, lx, lt, v = 0, moved = 0, raf = 0;
      on(rail, 'dragstart', e => e.preventDefault());
      on(rail, 'pointerdown', e => { if (e.button || e.pointerType !== 'mouse') return; down = true; cancelAnimationFrame(raf); sx = lx = e.clientX; sl = rail.scrollLeft; lt = e.timeStamp; v = moved = 0; });
      on(window, 'pointermove', e => { if (!down) return; moved = Math.max(moved, Math.abs(e.clientX - sx)); if (moved < 5) return; rail.classList.add('dragging'); rail.scrollLeft = sl - (e.clientX - sx); v = v * .6 + (e.clientX - lx) / Math.max(6, e.timeStamp - lt) * 16 * .4; lx = e.clientX; lt = e.timeStamp; });
      on(window, 'pointerup', e => { if (!down) return; down = false; if (e.timeStamp - lt > 90 || calm) v = 0; const go = () => { rail.scrollLeft -= v; v *= .94; if (Math.abs(v) > .6) raf = requestAnimationFrame(go); else rail.classList.remove('dragging'); }; go(); });
      on(rail, 'click', e => { if (moved > 5) { e.preventDefault(); e.stopPropagation(); } }, { capture: true }); }
    if (!calm) { let l0 = 0, lean = 0, raf = 0; const f = () => { const d = rail.scrollLeft - l0; l0 = rail.scrollLeft; lean += (clamp(-7, d * -.35, 7) - lean) * .16; rail.style.setProperty('--lean', lean.toFixed(2) + 'deg'); raf = Math.abs(lean) > .03 || d ? requestAnimationFrame(f) : 0; }; on(rail, 'scroll', () => { raf ||= requestAnimationFrame(f); }, { passive: true }); }
  }

  /* Services: a picture of the matching work trails the pointer. */
  const serv = $('.serv .list');
  if (serv && fine && !calm && innerWidth > 1000) {
    const peek = el('div', 'peek'); peek.ariaHidden = 'true'; const pics = ['agrani-smart-banking-app-home-screen', 'keel-dashboard-fleet-overview-detail-800', 'hrplus-recruitment-social-media-design', 'compliance-ai-motion-design-recom-800', 'rank-math-seo-score-90-blog-articles'];
    let made = false, x = 0, y = 0, tx = 0, ty = 0, r = 0, raf = 0, open = false; document.body.append(peek); signal.addEventListener('abort', () => peek.remove());
    const f = () => { const dx = (tx - x) * .14, dy = (ty - y) * .14; x += dx; y += dy; r += (clamp(-12, dy * .9, 12) - r) * .2; peek.style.transform = `translate(${x}px,${y}px) rotate(${r}deg)`; raf = open || Math.abs(dx) + Math.abs(dy) > .1 ? requestAnimationFrame(f) : 0; };
    $$('details', serv).forEach((d, i) => { on(d, 'pointerenter', () => { if (!made) { made = true; pics.forEach(p => { const im = el('img'); im.alt = ''; im.src = (window.PREVIEW_ASSETS?.[`images/${p}.webp`]) || `images/${p}.webp`; peek.append(im); }); } [...peek.children].forEach((im, k) => im.classList.toggle('on', k === i)); }); });
    on(serv, 'pointermove', e => { tx = innerWidth * .755 + (e.clientX / innerWidth - .5) * 24; ty = clamp(80, e.clientY - 100, innerHeight - innerWidth * .13); if (!open) { open = true; x = tx; y = ty; peek.classList.add('on'); } raf ||= requestAnimationFrame(f); });
    const hide = () => { open = false; peek.classList.remove('on'); }; on(serv, 'pointerleave', hide); on(window, 'scroll', () => { if (open) hide(); }, { passive: true });
  }

  /* Score dial counts up with its ring */
  const dial = $('.dial');
  if (dial && !calm) { const num = $('text', dial), end = +num.textContent; const all = [num, ...$$('.seo li b')]; seen([dial], () => { dial.classList.add('go'); const t0 = performance.now(); const f = t => { const p = clamp(0, (t - t0) / 1400, 1), v = Math.round(end * (1 - (1 - p) ** 4)); all.forEach(n => { n.textContent = v; }); if (p < 1 && !signal.aborted) requestAnimationFrame(f); else all.forEach(n => { n.textContent = end; }); }; requestAnimationFrame(f); }, { threshold: .6 }); }

  /* Experience: a ball runs along the timeline as you scroll. */
  const path = $('.path ol');
  if (path && !calm) {
    const ball = el('div', 'ball'); ball.ariaHidden = 'true'; path.append(ball); signal.addEventListener('abort', () => ball.remove()); const R = 13; let cur = 0;
    watchers.push(() => {
      const r = path.getBoundingClientRect(); if (r.bottom < -100 || r.top > innerHeight + 100) return false;
      const want = clamp(0, (innerHeight * .86 - r.top) / (r.height + innerHeight * .22), 1); cur += (want - cur) * .12;
      const lines = [...$$('li', path).map(l => l.offsetTop), path.offsetHeight], n = lines.length, W = path.clientWidth, s = cur * n, i = Math.min(n - 1, Math.floor(s)), p = clamp(0, s - i, 1), roll = clamp(0, (p - (i ? .16 : 0)) / (i ? .84 : 1), 1), fall = i ? clamp(0, p / .16, 1) : 1, even = i % 2 === 0;
      const run = W + R * 0, x = even ? roll * (W - R * 2) : (1 - roll) * (W - R * 2), y = (i ? lines[i - 1] + (lines[i] - lines[i - 1]) * fall * fall : lines[0]) - R * 2;
      ball.style.transform = `translate(${x}px,${y}px) rotate(${(x / R).toFixed(3)}rad)`; return Math.abs(want - cur) > .0004;
    }); stir();
  }

  const copy = $('.copy');
  if (copy) { copy.hidden = false; const live = $('.copied'); on(copy, 'click', async () => { const text = $('.mail').textContent; let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch { const r = document.createRange(); r.selectNodeContents($('.mail')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); try { ok = document.execCommand('copy'); } catch {} if (ok) s.removeAllRanges(); }
    copy.textContent = ok ? 'Copied' : 'Press Ctrl+C'; live.textContent = ok ? 'Email address copied' : 'Email address selected. Copy it with your keyboard.'; if (ok) { const r = copy.getBoundingClientRect(); burst(r.left + r.width / 2, r.top, 16); } clearTimeout(copy.t); copy.t = setTimeout(() => { copy.textContent = 'Copy email'; live.textContent = ''; }, 2200); }); }

  /* A label rides along with the pointer where something can be done. */
  if (fine && !calm) {
    const tag = el('div', 'tag', '<span></span>'); tag.ariaHidden = 'true'; document.body.append(tag); signal.addEventListener('abort', () => tag.remove());
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0, on1 = false; const f = () => { x += (tx - x) * .22; y += (ty - y) * .22; tag.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; raf = Math.abs(tx - x) + Math.abs(ty - y) > .2 ? requestAnimationFrame(f) : 0; };
    on(window, 'pointermove', e => { tx = e.clientX + 16; ty = e.clientY + 18; const t = e.target.closest?.('[data-cursor]'); if (t) { if (!on1) { x = tx; y = ty; } tag.firstChild.textContent = t.dataset.cursor; } on1 = !!t; tag.classList.toggle('on', on1); raf ||= requestAnimationFrame(f); }, { passive: true });
    on(document, 'pointerleave', () => { tag.classList.remove('on'); on1 = false; }); on(window, 'pointerdown', () => tag.classList.add('down')); on(window, 'pointerup', () => tag.classList.remove('down'));
    /* buttons lean toward the pointer */
    $$('main .btn,.head button').forEach(b => { on(b, 'pointermove', e => { const r = b.getBoundingClientRect(); b.style.translate = `${((e.clientX - r.left - r.width / 2) * .16).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * .24).toFixed(1)}px`; }); on(b, 'pointerleave', () => { b.style.translate = ''; }); });
  }
  stir();
  return () => { ac.abort(); cancelAnimationFrame(tick); };
}
window.SamiulSite = { mount };
if (!window.PREVIEW_ASSETS) mount();
})();
