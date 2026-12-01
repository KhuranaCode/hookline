// Halftone vinyl record drawn on a canvas. White dots on the page colour; dot size follows grooves and a moving sheen.
(() => {
  const cv = document.getElementById('vinyl');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, t0 = performance.now(), last = 0, vis = true;

  function size() {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw(now) {
    const t = (now - t0) / 1000;
    const step = W < 700 ? 11 : 14;
    const mobile = W < 900;
    const top = 112, R = mobile ? W * 0.34 : Math.min(W * 0.14, 200);
    const cx = mobile ? W * 0.5 : W * 0.27;
    const cy = top + R + 14;
    const spin = t * 0.5;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    for (let y = step / 2; y < H; y += step) {
      for (let x = step / 2; x < W; x += step) {
        const dx = x - cx, dy = y - cy;
        const r = Math.hypot(dx, dy);
        let v = 0;
        if (r < R) {
          const a = Math.atan2(dy, dx) - spin;
          const sheen = Math.pow(Math.max(0, Math.cos(a * 2)), 10);
          const groove = 0.5 + 0.5 * Math.sin(r * 0.9);
          if (r < R * 0.3) v = 0.95 - 0.35 * Math.sin(r * 0.2);
          else if (r < R * 0.34) v = 0;
          else v = 0.1 + 0.42 * groove + 0.5 * sheen;
          if (r > R * 0.97) v = 0.9;
        } else if (r < R * 1.12) {
          const f = 1 - (r - R) / (R * 0.12);
          v = 0.12 * f;
        }
        // tonearm
        const ax = cx + R * 1.18, ay = cy - R * 0.92;
        const ex = cx + R * 0.38, ey = cy + R * 0.12;
        const l2 = (ex - ax) ** 2 + (ey - ay) ** 2;
        const k = Math.max(0, Math.min(1, ((x - ax) * (ex - ax) + (y - ay) * (ey - ay)) / l2));
        const dd = Math.hypot(x - (ax + k * (ex - ax)), y - (ay + k * (ey - ay)));
        if (dd < step * 0.55) v = Math.max(v, 0.9);
        if (v > 0.04) {
          ctx.beginPath();
          ctx.arc(x, y, Math.min(step * 0.42, step * 0.4 * v + 0.5), 0, 6.2832);
          ctx.fill();
        }
      }
    }
  }

  function loop(now) {
    if (vis && now - last > 40) { draw(now); last = now; }
    if (!still) requestAnimationFrame(loop);
  }
  size(); draw(performance.now());
  if (!still) requestAnimationFrame(loop);
  addEventListener('resize', () => { size(); draw(performance.now()); });
  new IntersectionObserver((e) => { vis = e[0].isIntersecting; }).observe(cv);
})();
