{
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

/* Headline: letters widen under the pointer while the rest of the line gives way. */
const h1 = document.querySelector('.hero h1');
if (h1 && !calm) {
  h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
  const lines = [...h1.querySelectorAll('.l')].map(l => {
    const t = l.textContent; l.textContent = '';
    return [...t].map(c => { const s = document.createElement('span'); s.className = 'ch'; s.ariaHidden = 'true'; s.textContent = c; l.append(s); return { s, w: 100, x: 0, y: 0 }; });
  });
  const measure = () => lines.flat().forEach(c => { const r = c.s.getBoundingClientRect(); c.x = r.left + r.width / 2; c.y = r.top + scrollY + r.height / 2; });
  let mx = -999, my = -999, power = 0, goal = 0, raf = 0;
  const frame = () => {
    power += (goal - power) * .12; let busy = Math.abs(goal - power) > .01;
    for (const line of lines) {
      const bump = line.map(c => 62 * power * Math.exp(-(((c.x - mx) / 130) ** 2) - ((c.y - my) / 90) ** 2));
      const mean = bump.reduce((a, b) => a + b, 0) / bump.length;
      line.forEach((c, i) => { const to = Math.max(55, Math.min(150, 100 + bump[i] - mean)); if (Math.abs(to - c.w) > .3) { c.w += (to - c.w) * .2; c.s.style.fontStretch = c.w.toFixed(1) + '%'; busy = true; } });
    }
    raf = busy ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => { raf ||= requestAnimationFrame(frame); };
  document.fonts.ready.then(() => {
    measure(); addEventListener('resize', measure);
    if (fine) {
      const hero = h1.closest('.hero');
      hero.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY + scrollY; goal = 1; wake(); });
      hero.addEventListener('pointerleave', () => { goal = 0; wake(); });
    }
    /* one sweep on arrival, so touch visitors see it too */
    const t0 = performance.now(), mid = lines[1][0].y;
    const sweep = t => { const p = (t - t0) / 1500; if (p > 1) { goal = 0; wake(); return; } mx = innerWidth * (p * 1.1 - .05); my = mid; goal = 1; wake(); requestAnimationFrame(sweep); };
    requestAnimationFrame(sweep);
  });
}

/* Work cards: drag, throw, spring back into the pile's bounds. A plain click opens the project. */
const pile = document.querySelector('.pile');
if (pile) {
  let z = 10;
  pile.querySelectorAll('.card').forEach(card => {
    let x = 0, y = 0, vx = 0, vy = 0, sx, sy, ox, oy, lt, moved = 0, raf = 0;
    const put = () => { card.style.setProperty('--x', x + 'px'); card.style.setProperty('--y', y + 'px'); };
    const glide = () => {
      x += vx; y += vy; vx *= .93; vy *= .93;
      const L = pile.clientWidth * .3, T = pile.clientHeight * .3;
      const bx = Math.max(-L, Math.min(L, x)), by = Math.max(-T, Math.min(T, y));
      vx += (bx - x) * .06; vy += (by - y) * .06; if (bx !== x) vx *= .8; if (by !== y) vy *= .8; put();
      raf = Math.abs(vx) + Math.abs(vy) + Math.abs(bx - x) + Math.abs(by - y) > .2 ? requestAnimationFrame(glide) : 0;
    };
    card.addEventListener('dragstart', e => e.preventDefault());
    card.addEventListener('pointerdown', e => { if (e.button) return; cancelAnimationFrame(raf); card.setPointerCapture(e.pointerId); card.style.animation = 'none'; card.style.zIndex = ++z; sx = ox = e.clientX; sy = oy = e.clientY; lt = e.timeStamp; vx = vy = moved = 0; });
    card.addEventListener('pointermove', e => {
      if (!card.hasPointerCapture(e.pointerId)) return;
      const dx = e.clientX - ox, dy = e.clientY - oy, dt = Math.max(8, e.timeStamp - lt);
      x += dx; y += dy; vx = dx / dt * 16; vy = dy / dt * 16; ox = e.clientX; oy = e.clientY; lt = e.timeStamp;
      moved = Math.max(moved, Math.hypot(e.clientX - sx, e.clientY - sy)); put();
    });
    const drop = e => { if (e.timeStamp - lt > 80 || calm) vx = vy = 0; raf = requestAnimationFrame(glide); };
    card.addEventListener('pointerup', drop); card.addEventListener('pointercancel', drop);
    card.addEventListener('click', e => { if (moved > 6 && e.detail) e.preventDefault(); moved = 0; });
  });
}

/* Project pictures tilt toward the pointer. */
if (fine && !calm) document.querySelectorAll('.pic').forEach(p => {
  p.addEventListener('pointermove', e => { const r = p.getBoundingClientRect(); p.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 9 + 'deg'); p.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 9 + 'deg'); });
  p.addEventListener('pointerleave', () => { p.style.setProperty('--ry', '0deg'); p.style.setProperty('--rx', '0deg'); });
});

/* Checkout: 23 fields down to 9. */
const range = document.querySelector('#cut');
if (range) {
  const cells = [...document.querySelectorAll('.fields i')], out = document.querySelector('#count');
  const draw = () => { const n = 32 - range.value; out.textContent = n; range.setAttribute('aria-valuetext', n + ' form fields'); cells.forEach((c, i) => c.classList.toggle('out', i >= n)); };
  range.addEventListener('input', draw); draw();
}

/* Gallery buttons */
const rail = document.querySelector('.rail');
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => rail.scrollBy({ left: b.dataset.go * rail.firstElementChild.offsetWidth, behavior: calm ? 'auto' : 'smooth' })));
}
