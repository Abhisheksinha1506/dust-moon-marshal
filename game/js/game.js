'use strict';
(function () {
  const cv = document.getElementById('game');
  RENDER.init(cv);
  const s = SIM.create();
  const inp = { up: false, down: false, left: false, right: false, fire: false, mouseFire: false, weaponKey: false, aimX: 0, aimY: 0 };
  const keys = {};
  function sync() {
    inp.up = !!(keys.KeyW || keys.ArrowUp); inp.down = !!(keys.KeyS || keys.ArrowDown);
    inp.left = !!(keys.KeyA || keys.ArrowLeft); inp.right = !!(keys.KeyD || keys.ArrowRight);
    inp.fire = !!keys.Space; inp.mouseFire = mouse.down;
  }
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'KeyQ') inp.weaponKey = true;
    if (e.code === 'Enter') {
      if (s.phase === 'title' || s.phase === 'win' || s.phase === 'lose') SIM.start(s);
      else if (s.phase === 'chapterclear') SIM.loadChapter(s, s.chapter + 1);
    }
    sync();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; sync(); });
  const mouse = { down: false };
  cv.addEventListener('mousemove', (e) => {
    const r = cv.getBoundingClientRect();
    inp.aimX = (e.clientX - r.left) * (480 / r.width);
    inp.aimY = (e.clientY - r.top) * (640 / r.height);
  });
  cv.addEventListener('mousedown', () => { mouse.down = true; sync(); });
  window.addEventListener('mouseup', () => { mouse.down = false; sync(); });
  function overlay(title, sub, color) {
    RENDER.draw({ s: null }, 0);
    const ctx = cv.getContext('2d');
    ctx.fillStyle = 'rgba(10,8,4,0.78)'; ctx.fillRect(0, 0, 480, 640);
    FX.panel(ctx, 60, 250, 360, 140, { radius: 16, fill: 'rgba(20,14,8,0.92)', border: color });
    FX.text(ctx, title, 240, 292, 24, color, { bold: true, stroke: true });
    FX.text(ctx, sub, 240, 322, 12, '#ffcc80');
    FX.text(ctx, 'ENTER', 240, 352, 14, '#ffd54f', { bold: true });
  }
  function title() {
    RENDER.draw({ s: null }, 0);
    const ctx = cv.getContext('2d');
    ctx.fillStyle = 'rgba(10,8,4,0.8)'; ctx.fillRect(0, 0, 480, 640);
    FX.panel(ctx, 40, 96, 400, 380, { radius: 20, fill: 'rgba(24,16,10,0.9)', border: 'rgba(255,150,80,0.5)' });
    FX.text(ctx, 'DUST MOON MARSHAL', 240, 158, 30, '#ff8a50', { bold: true, stroke: true });
    FX.text(ctx, '— keep the peace on a lawless moon —', 240, 188, 11, '#d7a86e');
    FX.text(ctx, 'WASD move · mouse aim · SPACE/click fire', 240, 262, 11, '#eceff1');
    FX.text(ctx, 'Q switch weapon: sidearm / rifle / blaster', 240, 284, 11, '#eceff1');
    FX.text(ctx, '3 chapters — survive the Ward', 240, 306, 11, '#eceff1');
    FX.text(ctx, 'raiders · robots · scouts · the Warlord', 240, 336, 10, '#9ab0c0');
    FX.text(ctx, 'PRESS ENTER', 240, 424, 15, '#ffd54f', { bold: true });
  }
  let last = performance.now();
  function frame(now) {
    const dt = (now - last) / 1000; last = now;
    if (s.phase === 'title') title();
    else if (s.phase === 'chapterclear') { SIM.step(s, inp, dt); RENDER.draw(s, dt); overlay('CHAPTER CLEAR', s.s.ch.name, '#66bb6a'); }
    else if (s.phase === 'win' || s.phase === 'lose') { SIM.step(s, inp, dt); RENDER.draw(s, dt); overlay(s.phase === 'win' ? 'THE WARD IS QUIET' : 'K.I.A.', `SCORE ${s.score}`, s.phase === 'win' ? '#66bb6a' : '#ef5350'); }
    else { SIM.step(s, inp, dt); RENDER.draw(s, dt); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
