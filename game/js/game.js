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
    RENDER.overlay(title, sub, color);
  }
  function title() {
    RENDER.title();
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
