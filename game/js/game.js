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
    ctx.fillStyle = color; ctx.font = 'bold 26px monospace'; ctx.textAlign = 'center';
    ctx.fillText(title, 240, 260);
    ctx.fillStyle = '#ffcc80'; ctx.font = '12px monospace';
    ctx.fillText(sub, 240, 292);
    ctx.fillStyle = '#ffd54f'; ctx.fillText('ENTER', 240, 340);
  }
  function title() {
    RENDER.draw({ s: null }, 0);
    const ctx = cv.getContext('2d');
    ctx.fillStyle = 'rgba(10,8,4,0.8)'; ctx.fillRect(0, 0, 480, 640);
    ctx.fillStyle = '#ff7043'; ctx.font = 'bold 32px monospace'; ctx.textAlign = 'center';
    ctx.fillText('DUST MOON MARSHAL', 240, 200);
    ctx.fillStyle = '#d7a86e'; ctx.font = '12px monospace';
    ctx.fillText('Keep the peace on a lawless moon', 240, 226);
    ctx.fillStyle = '#eceff1'; ctx.font = '12px monospace';
    ['WASD move · mouse aim · SPACE/click fire', 'Q switch weapon: sidearm / rifle / blaster', '3 chapters — survive the Ward', 'ENTER start'].forEach((l, i) => ctx.fillText(l, 240, 300 + i * 24));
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
