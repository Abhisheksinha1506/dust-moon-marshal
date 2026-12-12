'use strict';
const SIM = (() => {
  const D = DATA, W = D.WORLD;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;

  function create() { return { phase: 'title', chapter: 0, score: 0, msg: '', msgT: 0 }; }
  function loadChapter(s, idx) {
    const ch = D.CHAPTERS[idx];
    s.chapter = idx;
    s.s = {
      ch, wave: 0, waveT: 1.5, kills: 0, time: 0,
      player: { x: W.w / 2, y: W.h - 80, hp: D.PLAYER.maxHp, weapon: 'sidearm',
        ammo: { ...D.PLAYER.ammo }, fireCd: 0, hurtT: 0, dead: false, iframes: 0 },
      enemies: [], bullets: [], parts: [], powerups: [],
      boss: null, shake: 0, cleared: false,
    };
    s.phase = 'play';
    s.msg = ch.name; s.msgT = 3;
  }
  function start(s) { s.score = 0; loadChapter(s, 0); }
  function toast(s, m) { s.msg = m; s.msgT = 2; }
  function burst(s, x, y, color, n) {
    for (let i = 0; i < n; i++) s.s.parts.push({ x, y, vx: rand(-80, 80), vy: rand(-80, 80), t: rand(0.3, 0.6), color });
  }
  function blocked(s, x, y, r) {
    return x < r || x > W.w - r || y < r + 30 || y > W.h - r; // HUD top 30px
  }
  function moveE(s, e, dx, dy) {
    const r = e.r ?? 10;
    if (!blocked(s, e.x + dx, e.y, r)) e.x += dx;
    if (!blocked(s, e.x, e.y + dy, r)) e.y += dy;
  }

  function spawnWave(s) {
    const st = s.s;
    st.wave++;
    const types = st.ch.mix;
    const n = 2 + st.wave;
    const isBossWave = st.ch.boss && st.wave === st.ch.waves;
    for (let i = 0; i < n; i++) {
      const type = isBossWave && i === 0 ? 'boss' : types[Math.floor(Math.random() * types.length)];
      const edge = Math.floor(rand(0, 4));
      let x, y;
      if (edge === 0) { x = rand(40, W.w - 40); y = 50; }
      else if (edge === 1) { x = rand(40, W.w - 40); y = W.h - 20; }
      else if (edge === 2) { x = 20; y = rand(60, W.h - 60); }
      else { x = W.w - 20; y = rand(60, W.h - 60); }
      const t = D.ENEMIES[type];
      st.enemies.push({ type, x, y, hp: t.hp, maxHp: t.hp, fireCd: rand(0.8, 1.8),
        hitT: 0, dead: false, weave: rand(0, TAU), strafe: Math.random() < 0.5 ? 1 : -1,
        bossT: 0, volley: 0 });
      burst(s, x, y, t.color, 8);
    }
    if (isBossWave) toast(s, 'WARNING — WARD DEFENDER INBOUND');
    else toast(s, `WAVE ${st.wave}/${st.ch.waves}`);
  }

  function hurtPlayer(s, dmg) {
    const p = s.s.player;
    if (p.dead || p.iframes > 0) return;
    p.hp -= dmg; p.hurtT = 0.25; p.iframes = 0.4;
    burst(s, p.x, p.y, '#ef5350', 8); s.s.shake = 4;
    if (p.hp <= 0) { p.hp = 0; p.dead = true; s.phase = 'lose'; toast(s, 'K.I.A. — the Ward claims another'); s.msgT = 999; }
  }
  function killEnemy(s, e) {
    const t = D.ENEMIES[e.type];
    e.dead = true; s.score += t.score; s.s.kills++;
    burst(s, e.x, e.y, t.color, 20); burst(s, e.x, e.y, '#ff7043', 12);
    s.s.shake = 6;
    if (Math.random() < 0.3) {
      const pu = D.POWERUPS[Math.floor(Math.random() * D.POWERUPS.length)];
      s.s.powerups.push({ x: e.x, y: e.y, type: pu.type, label: pu.label, color: pu.color, t: 10 });
    }
    toast(s, `${e.type.toUpperCase()} DOWN +${t.score}`);
  }

  function updatePlayer(s, inp, dt) {
    const p = s.s.player, P = D.PLAYER;
    if (p.dead) return;
    if (p.iframes > 0) p.iframes -= dt;
    if (p.hurtT > 0) p.hurtT -= dt;
    if (p.fireCd > 0) p.fireCd -= dt;
    let mx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0), my = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
    const ml = Math.hypot(mx, my) || 1;
    moveE(s, p, (mx / ml) * P.speed * dt, (my / ml) * P.speed * dt);
    p.aimX = inp.aimX ?? p.x; p.aimY = inp.aimY ?? p.y - 60;
    // weapon switch
    if (inp.weaponKey) {
      const order = ['sidearm', 'rifle', 'blaster'];
      const i = order.indexOf(p.weapon);
      p.weapon = order[(i + 1) % order.length];
      toast(s, `WEAPON: ${D.PLAYER.guns[p.weapon].name}`);
      inp.weaponKey = false;
    }
    // fire
    if ((inp.fire || inp.mouseFire) && p.fireCd <= 0) {
      const w = D.PLAYER.guns[p.weapon];
      const ammo = p.ammo[p.weapon];
      if (ammo <= 0) { toast(s, 'OUT OF AMMO'); p.weapon = 'sidearm'; return; }
      if (p.weapon !== 'sidearm') p.ammo[p.weapon]--;
      p.fireCd = 1 / w.rate;
      const a = Math.atan2(p.aimY - p.y, p.aimX - p.x);
      s.s.bullets.push({ x: p.x + Math.cos(a) * 14, y: p.y + Math.sin(a) * 14,
        vx: Math.cos(a + rand(-w.spread, w.spread)) * w.speed,
        vy: Math.sin(a + rand(-w.spread, w.spread)) * w.speed,
        life: 1.4, dmg: w.dmg, friendly: true });
    }
  }

  function updateEnemies(s, dt) {
    const st = s.s, p = st.player;
    for (const e of st.enemies) {
      if (e.dead) continue;
      const t = D.ENEMIES[e.type];
      if (e.hitT > 0) e.hitT -= dt;
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
      e.weave += dt * 2;
      let mx = 0, my = 0;
      if (e.type === 'boss') {
        // boss: approach to 160, strafe, periodic volleys + charge
        e.bossT += dt;
        const want = 160;
        if (d > want + 30) { mx = (dx / d) * t.speed; my = (dy / d) * t.speed; }
        else { mx = (-dy / d) * t.speed * 0.8 * e.strafe; my = (dx / d) * t.speed * 0.8 * e.strafe; }
        if (Math.abs(e.x - 60) < 20 || Math.abs(e.x - (W.w - 60)) < 20 || Math.abs(e.y - 60) < 20 || e.y > W.h - 60) e.strafe *= -1;
        // volley every ~2.5s: 5-round fan
        e.volley -= dt;
        if (e.volley <= 0 && d < 400 && !p.dead) {
          e.volley = 2.5;
          const base = Math.atan2(p.y - e.y, p.x - e.x);
          for (let k = -2; k <= 2; k++) {
            const a = base + k * 0.18;
            st.bullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, life: 2, dmg: t.dmg, friendly: false });
          }
        }
      } else {
        // grunts: approach to range, strafe, shoot
        if (d > t.range * 0.7) { mx = (dx / d) * t.speed; my = (dy / d) * t.speed; }
        else { mx = Math.sin(e.weave) * t.speed * 0.7 + (-dy / d) * t.speed * 0.4 * e.strafe; my = Math.cos(e.weave) * t.speed * 0.4 * e.strafe; }
        if (Math.abs(mx) < 1 && Math.abs(my) < 1) e.strafe *= -1;
        e.fireCd -= dt;
        if (e.fireCd <= 0 && d < t.range && !p.dead) {
          e.fireCd = rand(1.0, 2.0);
          const a = Math.atan2(p.y - e.y, p.x - e.x) + rand(-0.1, 0.1);
          st.bullets.push({ x: e.x + Math.cos(a) * t.r, y: e.y + Math.sin(a) * t.r,
            vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, life: 1.5, dmg: t.dmg, friendly: false });
        }
      }
      moveE(s, e, mx * dt, my * dt);
      // contact damage
      if (!p.dead && d < t.r + D.PLAYER.radius) hurtPlayer(s, t.dmg);
      // separation (cheap)
      for (const o of st.enemies) {
        if (o === e || o.dead) continue;
        const ox = e.x - o.x, oy = e.y - o.y, od = Math.hypot(ox, oy);
        const min = (e.r ?? 10) + (o.r ?? 10) + 4;
        if (od > 0 && od < min) { e.x += (ox / od) * 20 * dt; e.y += (oy / od) * 20 * dt; }
      }
    }
    st.enemies = st.enemies.filter(e => !e.dead);
  }

  function updateBullets(s, dt) {
    const st = s.s, p = st.player;
    for (let i = st.bullets.length - 1; i >= 0; i--) {
      const b = st.bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      let dead = b.life <= 0 || b.x < -10 || b.x > W.w + 10 || b.y < 30 || b.y > W.h + 10;
      if (!dead && b.friendly) {
        for (const e of st.enemies) {
          const t = D.ENEMIES[e.type];
          if (Math.hypot(b.x - e.x, b.y - e.y) < t.r + 4) {
            e.hp -= b.dmg; e.hitT = 0.08;
            if (e.hp <= 0) killEnemy(s, e);
            dead = true; break;
          }
        }
      } else if (!dead && !b.friendly && !p.dead) {
        if (Math.hypot(b.x - p.x, b.y - p.y) < D.PLAYER.radius + 3) { hurtPlayer(s, b.dmg); dead = true; }
      }
      if (dead) st.bullets.splice(i, 1);
    }
  }
  function updatePowerups(s, dt) {
    const st = s.s, p = st.player;
    for (let i = st.powerups.length - 1; i >= 0; i--) {
      const u = st.powerups[i];
      u.t -= dt; u.y += 40 * dt;
      if (u.t <= 0) { st.powerups.splice(i, 1); continue; }
      if (!p.dead && Math.hypot(u.x - p.x, u.y - p.y) < 20) {
        if (u.type === 'hp') { p.hp = Math.min(D.PLAYER.maxHp, p.hp + 30); toast(s, 'MEDKIT +30'); }
        if (u.type === 'ammo') { p.ammo.rifle += 40; p.ammo.blaster += 10; toast(s, 'AMMO RESTOCK'); }
        if (u.type === 'weapon') { p.weapon = 'blaster'; toast(s, 'BLASTER ACQUIRED'); }
        burst(s, u.x, u.y, u.color, 10);
        st.powerups.splice(i, 1);
      }
    }
  }

  function step(s, inp, dt) {
    dt = Math.min(dt, 0.05);
    const st = s.s; if (!st) return;
    if (s.phase === 'title') return;
    if (['win', 'lose'].includes(s.phase)) {
      for (const pt of st.parts) { pt.t -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; }
      st.parts = st.parts.filter(p => p.t > 0);
      if (s.msgT > 0 && s.msgT < 900) s.msgT -= dt;
      return;
    }
    st.time += dt;
    updatePlayer(s, inp, dt);
    if (s.phase === 'play') {
      updateEnemies(s, dt);
      updateBullets(s, dt);
      updatePowerups(s, dt);
      // wave flow
      st.waveT -= dt;
      if (st.waveT <= 0) {
        if (st.enemies.length === 0) {
          if (st.wave < st.ch.waves) { spawnWave(s); st.waveT = 2.5; }
          else if (!st.cleared) {
            st.cleared = true;
            if (s.chapter + 1 < D.CHAPTERS.length) {
              s.phase = 'chapterclear';
              toast(s, 'CHAPTER CLEAR — press ENTER'); s.msgT = 999;
            } else {
              s.phase = 'win'; toast(s, `THE WARD IS QUIET — SCORE ${s.score}`); s.msgT = 999;
            }
          }
        } else st.waveT = 0.5;
      }
    }
    for (const pt of st.parts) { pt.t -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; }
    st.parts = st.parts.filter(p => p.t > 0);
    if (s.msgT > 0 && s.msgT < 900) s.msgT -= dt;
    if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 20);
  }
  return { create, start, loadChapter, step };
})();
if (typeof module !== 'undefined') module.exports = SIM;
