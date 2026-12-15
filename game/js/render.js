'use strict';
/* Dust Moon Marshal renderer: a top-down sci-fi western on a dusty moon.
   Each chapter has its own ground (outpost sand, red canyon, the Ward's
   steel deck). The marshal, raiders, scout bikes, robots and the Ward
   Defender are drawn as shaded sprites with muzzle flashes, tracers,
   explosions and scorch marks. Reads the state and draws it; it never
   changes the rules.

   The stage stays 480 x 640 at a fixed shape, because game.js turns mouse
   positions into stage positions with that size. */
const RENDER = (() => {
  const D = DATA, W = D.WORLD.w, H = D.WORLD.h;
  const TAU = Math.PI * 2;
  const INK = '#140c06';
  const FONT = "'Trebuchet MS',Verdana,sans-serif";
  const WEST = "Georgia,'Times New Roman',serif";
  const rnd = n => FX.rnd(n);
  const SPRITE_SCALE = 1.3; // sprites drawn a little larger than their hit circles, for readability
  const calmQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const THEMES = [
    { sand: ['#e0a764', '#c98d4e', '#a86f37'], rock: '#8a5a33', dust: '#f3cf9a', accent: '#ffb74d' },
    { sand: ['#c9724a', '#a9553a', '#7e3a28'], rock: '#5e2b1f', dust: '#f0a585', accent: '#ff8a65' },
    { sand: ['#4c4a63', '#38364d', '#24223a'], rock: '#1b1a2c', dust: '#b39ddb', accent: '#ea80fc' },
  ];
  const look = { last: 0, world: null, enemies: new Set(), bullets: new WeakSet(), decals: [], hp: 0, hurt: 0, flash: 0 };
  let ctx;

  function init(cv) { ctx = cv.getContext('2d'); }

  /** Sizes the canvas to its CSS box (kept at the stage's shape) and maps the 480 x 640 stage onto it. */
  function begin() {
    const c = ctx.canvas, ratio = Math.min(2, window.devicePixelRatio || 1), r = c.getBoundingClientRect();
    const pw = Math.max(1, Math.round((r.width || W) * ratio)), ph = Math.max(1, Math.round((r.height || H) * ratio));
    if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
    const v = FX.view, now = performance.now() / 1000;
    v.dt = Math.min(0.05, look.last ? now - look.last : 0); look.last = now;
    v.t += v.dt; v.calm = calmQuery.matches;
    v.k = Math.min(pw / W, ph / H); v.x = 0; v.y = 0; v.w = W; v.h = H;
    ctx.setTransform(v.k, 0, 0, v.k, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    return v;
  }

  /** One cached canvas per key; rebuilt, and the old one dropped, when the scale changes. */
  const layers = {};
  function layer(key, w, h, paint) {
    const scale = FX.view.k, hit = layers[key];
    if (hit && hit.k === scale) return hit.canvas;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale);
    const g = c.getContext('2d'); g.scale(scale, scale); g.lineJoin = 'round'; g.lineCap = 'round';
    paint(g, w, h);
    layers[key] = { k: scale, canvas: c };
    return c;
  }

  // ---------- ground (painted once per chapter) ----------
  function paintGround(g, idx) {
    const th = THEMES[idx] || THEMES[0];
    g.fillStyle = FX.fade(g, 0, 0, W * 0.3, H, th.sand); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { // grain
      g.fillStyle = rnd(i) > 0.5 ? 'rgba(255,240,210,.10)' : 'rgba(40,20,10,.10)';
      g.fillRect(rnd(i * 3) * W, rnd(i * 7) * H, 1.5, 1.5);
    }
    if (idx === 2) { // steel deck of the Ward
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2;
      for (let x = 0; x <= W; x += 60) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      for (let y = 30; y <= H; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.07)';
      for (let x = 0; x < W; x += 60) for (let y = 30; y < H; y += 60) { g.fillRect(x + 4, y + 4, 3, 3); g.fillRect(x + 53, y + 53, 3, 3); }
      g.strokeStyle = 'rgba(234,128,252,.25)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(W / 2, 30); g.lineTo(W / 2, H); g.moveTo(0, H / 2 + 15); g.lineTo(W, H / 2 + 15); g.stroke();
    } else {
      for (let i = 0; i < 12; i++) { // dune ripples
        g.strokeStyle = 'rgba(255,240,210,.12)'; g.lineWidth = 2; g.beginPath();
        const y0 = 60 + i * 50 + rnd(i) * 20;
        for (let x = 0; x <= W; x += 16) { const yy = y0 + Math.sin(x / 50 + i) * 8; x ? g.lineTo(x, yy) : g.moveTo(x, yy); }
        g.stroke();
      }
      for (let i = 0; i < 9; i++) { // craters
        const x = rnd(i * 11 + idx) * W, y = 60 + rnd(i * 13 + idx) * (H - 100), r = 10 + rnd(i * 5) * 22;
        FX.disc(g, x, y, r, r * 0.8); g.fillStyle = 'rgba(60,30,10,.18)'; g.fill();
        FX.disc(g, x - r * 0.15, y - r * 0.15, r * 0.8, r * 0.6); g.fillStyle = 'rgba(255,240,210,.08)'; g.fill();
      }
    }
    if (idx === 1) { // canyon walls left and right
      for (const side of [0, 1]) for (let y = 20; y < H; y += 34) {
        const w = 26 + rnd(y + side * 9) * 22, x = side ? W - w : 0;
        g.fillStyle = THEMES[1].rock; FX.box(g, x - 6, y, w + 12, 40, 10); g.fill();
        g.fillStyle = 'rgba(255,200,170,.12)'; g.fillRect(side ? x : x + w - 6, y + 6, 4, 26);
      }
    }
    // rocks and props
    for (let i = 0; i < 14; i++) {
      const x = 30 + rnd(i * 17 + idx * 3) * (W - 60), y = 60 + rnd(i * 23 + idx) * (H - 120), r = 4 + rnd(i) * 8;
      FX.disc(g, x + 2, y + 3, r, r * 0.6); g.fillStyle = 'rgba(0,0,0,.25)'; g.fill();
      FX.disc(g, x, y, r, r * 0.8); g.fillStyle = th.rock; g.fill();
      FX.disc(g, x - r * 0.3, y - r * 0.3, r * 0.4, r * 0.3); g.fillStyle = 'rgba(255,255,255,.12)'; g.fill();
    }
    if (idx === 0) { // outpost fence posts and a cactus or two
      for (let x = 20; x < W; x += 46) { g.fillStyle = '#6d4c2f'; g.fillRect(x, 44, 6, 6); }
      g.strokeStyle = '#6d4c2f'; g.lineWidth = 2; g.beginPath(); g.moveTo(20, 47); g.lineTo(W - 20, 47); g.stroke();
      for (const [x, y] of [[60, 420], [400, 200], [380, 520]]) {
        g.fillStyle = '#4f7a3a'; FX.disc(g, x, y, 9); g.fill(); FX.disc(g, x - 10, y + 2, 5); g.fill(); FX.disc(g, x + 10, y - 2, 5); g.fill();
        g.fillStyle = 'rgba(255,255,255,.15)'; FX.disc(g, x - 2, y - 3, 3); g.fill();
      }
    }
    const vg = g.createRadialGradient(W / 2, H / 2, 160, W / 2, H / 2, 420); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,8,0,.45)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }

  // ---------- sprites ----------
  function marshal(p, t) {
    const a = Math.atan2(p.aimY - p.y, p.aimX - p.x);
    FX.shadow(ctx, p.x, p.y + 6, 13, 6, 0.35);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a);
    ctx.fillStyle = '#2b2b2b'; ctx.fillRect(8, -2.5, 14, 5); ctx.fillStyle = '#5d4037'; ctx.fillRect(6, -2, 5, 4);   // revolver
    ctx.fillStyle = '#e0c9a6'; FX.disc(ctx, 9, 1, 3); ctx.fill();                                             // hand
    FX.disc(ctx, 0, 0, 11, 10); FX.ink(ctx, FX.fade(ctx, -10, -10, 10, 10, ['#d8a35d', '#a8743c']), 2, INK); // poncho
    ctx.strokeStyle = '#7b3f1d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, -3); ctx.lineTo(9, 3); ctx.stroke();
    FX.disc(ctx, 0, 0, 9); FX.ink(ctx, FX.fade(ctx, -9, -9, 9, 9, ['#e8c08a', '#a8743c']), 2, INK);             // hat brim
    FX.disc(ctx, -1, 0, 5.5); FX.ink(ctx, '#8d5f34', 1.2, INK);
    ctx.fillStyle = '#ffd54f'; FX.poly(ctx, [-1, -2, 1, 0, -1, 2, -3, 0]); ctx.fill();                         // star badge
    ctx.restore();
  }
  function raider(e, t, blink) {
    const tp = D.ENEMIES[e.type], st = look.world, p = st.player, a = Math.atan2(p.y - e.y, p.x - e.x);
    FX.shadow(ctx, e.x, e.y + 6, tp.r + 3, 5, 0.3);
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a);
    ctx.fillStyle = '#3e2723'; ctx.fillRect(4, -2, 16, 4);
    FX.disc(ctx, 0, 0, tp.r + 1, tp.r); FX.ink(ctx, blink ? '#fff' : FX.fade(ctx, -10, -10, 10, 10, ['#c0603a', '#7b2f1a']), 2, INK);
    FX.disc(ctx, 0, 0, tp.r * 0.6); ctx.fillStyle = blink ? '#fff' : '#2a1a12'; ctx.fill();
    ctx.fillStyle = '#e53935'; ctx.fillRect(-tp.r * 0.6, -2, tp.r * 1.1, 4);                                    // bandana
    ctx.restore();
  }
  function scout(e, t, blink) {
    const tp = D.ENEMIES[e.type], dirx = Math.cos(e.weave), wob = FX.view.calm ? 0 : Math.sin(t * 20 + e.weave) * 0.6;
    FX.shadow(ctx, e.x, e.y + 10, tp.r + 4, 4, 0.25);
    ctx.save(); ctx.translate(e.x, e.y + wob); ctx.rotate(dirx * 0.25);
    FX.glow(ctx, 0, tp.r + 4, 12, '#ffab40', 0.5);
    FX.box(ctx, -tp.r * 1.3, -tp.r * 0.7, tp.r * 2.6, tp.r * 1.4, 5); FX.ink(ctx, blink ? '#fff' : FX.fade(ctx, 0, -8, 0, 8, ['#ffd180', '#e08b1e']), 2, INK);
    FX.disc(ctx, 0, -1, tp.r * 0.55); ctx.fillStyle = '#263238'; ctx.fill();
    ctx.fillStyle = '#80deea'; FX.disc(ctx, 1, -2, 1.8); ctx.fill();
    ctx.restore();
  }
  function robot(e, t, blink) {
    const tp = D.ENEMIES[e.type], r = tp.r, step = FX.view.calm ? 0 : Math.sin(t * 8 + e.weave) * 2;
    FX.shadow(ctx, e.x, e.y + r, r + 3, 5, 0.35);
    ctx.save(); ctx.translate(e.x, e.y);
    ctx.fillStyle = '#37474f'; ctx.fillRect(-r - 2, -r + 3 + step, 4, 10); ctx.fillRect(r - 2, -r + 3 - step, 4, 10);
    FX.box(ctx, -r, -r, r * 2, r * 2, 4); FX.ink(ctx, blink ? '#fff' : FX.fade(ctx, -r, -r, r, r, ['#b0bec5', '#607d8b', '#37474f']), 2, INK);
    ctx.fillStyle = '#1c262b'; ctx.fillRect(-r * 0.7, -r * 0.35, r * 1.4, r * 0.7);
    ctx.fillStyle = '#ff1744'; ctx.fillRect(-r * 0.5 + Math.sin(t * 3) * r * 0.3, -2, 6, 4);
    FX.glow(ctx, Math.sin(t * 3) * r * 0.3, 0, 12, '#ff1744', 0.5);
    ctx.restore();
  }
  function boss(e, t, blink) {
    const tp = D.ENEMIES[e.type], r = tp.r, st = look.world;
    FX.shadow(ctx, e.x, e.y + r * 0.8, r * 1.2, r * 0.4, 0.4);
    FX.glow(ctx, e.x, e.y, r * 2.2, '#ff1744', 0.25 + (FX.view.calm ? 0 : Math.sin(t * 4) * 0.08));
    ctx.save(); ctx.translate(e.x, e.y);
    ctx.save(); ctx.rotate(st.time);
    for (let i = 0; i < 6; i++) { // armour plates
      ctx.save(); ctx.rotate(i * Math.PI / 3);
      FX.poly(ctx, [r * 0.45, -r * 0.42, r * 1.05, -r * 0.3, r * 1.05, r * 0.3, r * 0.45, r * 0.42]);
      FX.ink(ctx, blink ? '#fff' : FX.fade(ctx, r * 0.4, 0, r, 0, ['#8e1b1b', '#e53935']), 2, INK);
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(r * 0.75, -2, 6, 4);
      ctx.restore();
    }
    ctx.restore();
    FX.disc(ctx, 0, 0, r * 0.55); FX.ink(ctx, FX.fade(ctx, 0, -r, 0, r, ['#455a64', '#1c262b']), 2.5, INK);
    FX.disc(ctx, 0, 0, r * 0.28); ctx.fillStyle = blink ? '#fff' : '#ff5252'; ctx.fill(); FX.glow(ctx, 0, 0, r * 0.6, '#ff8a80', 0.6);
    ctx.restore();
  }
  const SPRITES = { raider, scout, robot, boss };

  function powerup(u, t) {
    const bob = FX.view.calm ? 0 : Math.sin(t * 4 + u.x) * 2, fade = Math.min(1, u.t / 2);
    ctx.globalAlpha = fade;
    FX.shadow(ctx, u.x, u.y + 9, 9, 3, 0.3);
    FX.glow(ctx, u.x, u.y + bob, 20, u.color, 0.5);
    FX.box(ctx, u.x - 10, u.y - 9 + bob, 20, 16, 4); FX.ink(ctx, FX.fade(ctx, 0, u.y - 9, 0, u.y + 7, ['#fff', u.color]), 1.5, INK);
    ctx.fillStyle = INK;
    if (u.type === 'hp') { ctx.fillRect(u.x - 1.5, u.y - 6 + bob, 3, 10); ctx.fillRect(u.x - 5, u.y - 2.5 + bob, 10, 3); }
    else if (u.type === 'ammo') { for (let i = -1; i <= 1; i++) ctx.fillRect(u.x + i * 4 - 1, u.y - 5 + bob, 2.5, 9); }
    else { FX.poly(ctx, [u.x - 2, u.y - 6 + bob, u.x + 3, u.y - 6 + bob, u.x, u.y - 1 + bob, u.x + 4, u.y - 1 + bob, u.x - 3, u.y + 6 + bob, u.x - 1, u.y + 1 + bob, u.x - 4, u.y + 1 + bob]); ctx.fill(); }
    FX.text(ctx, u.label, u.x, u.y + 16 + bob, { size: 8, weight: 900, font: FONT, color: '#fff', line: INK, width: 2.5 });
    ctx.globalAlpha = 1;
  }

  // ---------- events seen between frames ----------
  function track(st) {
    if (look.world !== st) { look.world = st; look.enemies = new Set(st.enemies); look.decals = []; look.hp = st.player.hp; FX.clear(); }
    for (const b of st.bullets) if (!look.bullets.has(b)) {
      look.bullets.add(b);
      if (b.friendly) { look.flash = 0.06; FX.burst(4, 60, { x: b.x, y: b.y, life: 0.12, size: 2, color: '#ffe082', kind: 'spark' }); }
    }
    const now = new Set(st.enemies);
    for (const e of look.enemies) if (!now.has(e)) {
      const r = D.ENEMIES[e.type].r, big = e.type === 'boss';
      FX.burst(big ? 60 : 24, big ? 220 : 140, { x: e.x, y: e.y, life: big ? 0.9 : 0.5, size: big ? 5 : 3, color: '#ffab40', kind: 'spark', drag: 2 });
      FX.burst(big ? 24 : 8, 50, { x: e.x, y: e.y, life: 1.1, size: big ? 16 : 8, grow: 18, color: 'rgba(90,70,50,.5)', kind: 'smoke', drag: 2 });
      FX.emit({ x: e.x, y: e.y, life: 0.35, size: r * 1.5, grow: r * 7, color: 'rgba(255,214,120,.7)', kind: 'ring' });
      look.decals.push({ x: e.x, y: e.y, r: r * (big ? 2 : 1.4), a: rnd(e.x + e.y) * TAU });
      if (look.decals.length > 40) look.decals.shift();
    }
    look.enemies = now;
    if (st.player.hp < look.hp) look.hurt = 0.35;
    look.hp = st.player.hp;
  }

  // ---------- frame ----------
  function draw(s, dt) {
    const v = begin();
    const st = s.s;
    const idx = st ? s.chapter : 0;
    ctx.drawImage(layer('ground' + idx, W, H, g => paintGround(g, idx)), 0, 0, W, H);
    if (!st) return;
    track(st);
    const t = st.time;
    const sh = st.shake && !v.calm ? st.shake : 0;
    ctx.save(); ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
    for (const d of look.decals) { // scorch marks
      ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.a);
      const gr = ctx.createRadialGradient(0, 0, 1, 0, 0, d.r); gr.addColorStop(0, 'rgba(20,10,5,.5)'); gr.addColorStop(1, 'rgba(20,10,5,0)');
      ctx.fillStyle = gr; FX.disc(ctx, 0, 0, d.r * 1.2, d.r); ctx.fill(); ctx.restore();
    }
    for (const u of st.powerups) powerup(u, t);
    for (const e of st.enemies) {
      const blink = e.hitT > 0 && Math.floor(e.hitT * 18) % 2 === 0;
      ctx.save(); ctx.translate(e.x, e.y); ctx.scale(SPRITE_SCALE, SPRITE_SCALE); ctx.translate(-e.x, -e.y);
      (SPRITES[e.type] || raider)(e, t, blink);
      ctx.restore();
      const tp = D.ENEMIES[e.type], w = e.type === 'boss' ? 60 : 26;
      FX.bar(ctx, e.x - w / 2, e.y - tp.r * SPRITE_SCALE - 12, w, e.type === 'boss' ? 7 : 5, e.hp / e.maxHp, e.hp / e.maxHp > 0.35 ? ['#b9f6ca', '#43a047'] : ['#ff8a80', '#c62828']);
    }
    const p = st.player;
    if (!p.dead) {
      const blink = p.iframes > 0 && Math.floor(p.iframes * 15) % 2 === 0;
      if (!blink) { ctx.save(); ctx.translate(p.x, p.y); ctx.scale(SPRITE_SCALE, SPRITE_SCALE); ctx.translate(-p.x, -p.y); marshal(p, t); ctx.restore(); }
      const a = Math.atan2(p.aimY - p.y, p.aimX - p.x);
      if (look.flash > 0) { FX.glow(ctx, p.x + Math.cos(a) * 24, p.y + Math.sin(a) * 24, 18, '#ffe082', 0.9); look.flash -= v.dt; }
      // crosshair at the aim point
      ctx.strokeStyle = 'rgba(255,236,179,.8)'; ctx.lineWidth = 1.5;
      FX.disc(ctx, p.aimX, p.aimY, 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.aimX - 12, p.aimY); ctx.lineTo(p.aimX - 4, p.aimY); ctx.moveTo(p.aimX + 4, p.aimY); ctx.lineTo(p.aimX + 12, p.aimY);
      ctx.moveTo(p.aimX, p.aimY - 12); ctx.lineTo(p.aimX, p.aimY - 4); ctx.moveTo(p.aimX, p.aimY + 4); ctx.lineTo(p.aimX, p.aimY + 12); ctx.stroke();
    }
    for (const b of st.bullets) { // tracers
      const len = b.friendly ? 0.03 : 0.02;
      ctx.strokeStyle = b.friendly ? 'rgba(255,224,130,.35)' : 'rgba(255,82,82,.35)'; ctx.lineWidth = b.friendly ? 5 : 6;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * len, b.y - b.vy * len); ctx.stroke();
      ctx.strokeStyle = b.friendly ? '#fff8e1' : '#ff8a80'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * len, b.y - b.vy * len); ctx.stroke();
      if (!b.friendly) { FX.disc(ctx, b.x, b.y, 3); ctx.fillStyle = '#ff5252'; ctx.fill(); }
    }
    for (const pt of st.parts) { // the simulation's own sparks
      ctx.globalAlpha = Math.max(0, Math.min(1, pt.t * 2)); ctx.fillStyle = pt.color;
      FX.disc(ctx, pt.x, pt.y, 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    FX.particles(ctx);
    ctx.restore();
    // drifting dust
    if (!v.calm) {
      const th = THEMES[idx] || THEMES[0];
      ctx.fillStyle = th.dust;
      for (let i = 0; i < 30; i++) { const x = (rnd(i) * W + v.t * (20 + rnd(i * 3) * 30)) % W, y = (rnd(i * 7) * H + Math.sin(v.t + i) * 10 + H) % H; ctx.globalAlpha = 0.25; ctx.fillRect(x, y, 2, 1.5); }
      ctx.globalAlpha = 1;
    }
    if (look.hurt > 0) { ctx.fillStyle = `rgba(220,30,20,${look.hurt})`; ctx.fillRect(0, 0, W, H); look.hurt = Math.max(0, look.hurt - v.dt); }
    hud(s);
    if (s.msg && s.msgT > 0 && s.msgT < 900) {
      ctx.globalAlpha = Math.min(1, s.msgT * 2);
      ctx.font = `900 14px ${FONT}`; const tw = ctx.measureText(s.msg).width + 30;
      FX.box(ctx, W / 2 - tw / 2, H - 46, tw, 28, 14); FX.ink(ctx, 'rgba(26,14,6,.82)', 1.5, 'rgba(255,204,128,.6)');
      FX.text(ctx, s.msg, W / 2, H - 31.5, { size: 14, weight: 900, font: FONT, color: '#ffd54f' });
      ctx.globalAlpha = 1;
    }
  }

  function hud(s) {
    const st = s.s, p = st.player, gun = D.PLAYER.guns[p.weapon];
    ctx.fillStyle = FX.fade(ctx, 0, 0, 0, 34, ['rgba(40,24,12,.95)', 'rgba(20,12,6,.88)']); ctx.fillRect(0, 0, W, 34);
    ctx.fillStyle = '#8d6e4f'; ctx.fillRect(0, 34, W, 1.5);
    FX.text(ctx, st.ch.name.replace(/^CHAPTER \d+ — /, ''), 10, 12, { size: 11, weight: 900, font: WEST, align: 'left', color: '#ffcc80', fit: 150 });
    for (let i = 0; i < D.CHAPTERS.length; i++) {
      FX.box(ctx, 10 + i * 16, 22, 12, 6, 3); ctx.fillStyle = i < s.chapter ? '#66bb6a' : i === s.chapter ? '#ffd54f' : '#4e3a2a'; ctx.fill();
    }
    FX.text(ctx, `wave ${st.wave}/${st.ch.waves}`, 64, 25, { size: 10, weight: 700, font: FONT, align: 'left', color: '#d7b48a' });
    FX.text(ctx, String(s.score).padStart(6, '0'), W / 2, 17, { size: 18, weight: 900, font: FONT, color: '#ffd54f', line: INK, width: 3 });
    FX.text(ctx, 'HP', W - 150, 11, { size: 9, weight: 900, font: FONT, align: 'left', color: '#d7b48a' });
    FX.bar(ctx, W - 134, 5, 124, 10, p.hp / D.PLAYER.maxHp, p.hp > 30 ? ['#b9f6ca', '#43a047'] : ['#ff8a80', '#c62828']);
    const ammo = p.weapon === 'sidearm' ? '∞' : String(p.ammo[p.weapon]);
    FX.text(ctx, `${gun.name}  ·  ${ammo}`, W - 10, 26, { size: 11, weight: 900, font: FONT, align: 'right', color: '#eceff1' });
  }

  function panel(title, sub, color) {
    ctx.fillStyle = 'rgba(16,8,2,.55)'; ctx.fillRect(0, 0, W, H);
    FX.box(ctx, 50, 210, W - 100, 160, 16); FX.ink(ctx, 'rgba(30,16,6,.92)', 2, color);
    FX.text(ctx, title, W / 2, 256, { size: 30, weight: 700, font: WEST, color, line: INK, width: 5, fit: W - 130 });
    FX.text(ctx, sub, W / 2, 296, { size: 14, weight: 700, font: FONT, color: '#ffcc80', fit: W - 130 });
    const t = FX.view.t; ctx.globalAlpha = FX.view.calm ? 1 : 0.65 + Math.sin(t * 3) * 0.35;
    FX.text(ctx, 'Press Enter', W / 2, 340, { size: 15, weight: 900, font: FONT, color: '#ffd54f' });
    ctx.globalAlpha = 1;
  }
  /** Chapter clear, win and lose panel over the last frame. */
  function overlay(title, sub, color) { panel(title, sub, color); }

  function title() {
    const v = begin(), t = v.t;
    ctx.drawImage(layer('ground0', W, H, g => paintGround(g, 0)), 0, 0, W, H);
    // dusk sky with the big moon-planet rising
    ctx.fillStyle = FX.fade(ctx, 0, 0, 0, H, ['rgba(40,14,30,.9)', 'rgba(120,50,40,.55)', 'rgba(20,10,5,.85)']); ctx.fillRect(0, 0, W, H);
    FX.glow(ctx, W / 2, 150, 200, '#ff7043', 0.35);
    FX.disc(ctx, W / 2, 150, 90); ctx.fillStyle = FX.fade(ctx, W / 2 - 90, 60, W / 2 + 90, 240, ['#ffe0b2', '#ff8a65', '#8d3a2a']); ctx.fill();
    ctx.save(); FX.disc(ctx, W / 2, 150, 90); ctx.clip();
    for (let i = 0; i < 8; i++) { FX.disc(ctx, W / 2 - 60 + rnd(i) * 120, 90 + rnd(i * 3) * 120, 6 + rnd(i * 5) * 12); ctx.fillStyle = 'rgba(120,40,20,.25)'; ctx.fill(); }
    ctx.restore();
    ctx.fillStyle = '#1a0d06'; ctx.beginPath(); ctx.moveTo(0, 270);
    for (let x = 0; x <= W; x += 24) ctx.lineTo(x, 250 - Math.abs(Math.sin(x / 70)) * 40 - rnd(x) * 12);
    ctx.lineTo(W, 290); ctx.lineTo(0, 290); ctx.fill();
    // lone rider silhouette
    ctx.save(); ctx.translate(W / 2 + 70, 258); ctx.fillStyle = '#1a0d06';
    FX.disc(ctx, 0, -6, 14, 6); ctx.fill(); ctx.fillRect(-12, -6, 4, 12); ctx.fillRect(8, -6, 4, 12); ctx.fillRect(-2, -26, 6, 18);
    FX.disc(ctx, 1, -28, 9, 2.5); ctx.fill(); FX.disc(ctx, 1, -31, 4, 3); ctx.fill(); ctx.restore();
    FX.text(ctx, 'DUST MOON', W / 2, 340, { size: 46, weight: 700, font: WEST, color: '#ffb74d', line: INK, width: 7 });
    FX.text(ctx, 'MARSHAL', W / 2, 388, { size: 34, weight: 700, font: WEST, color: '#ffe0b2', line: INK, width: 6 });
    FX.text(ctx, 'Keep the peace on a lawless moon', W / 2, 420, { size: 13, weight: 700, font: FONT, color: '#d7a86e', line: INK, width: 3 });
    FX.box(ctx, 60, 444, W - 120, 108, 14); FX.ink(ctx, 'rgba(26,14,6,.85)', 1.5, 'rgba(255,183,77,.5)');
    ['WASD move · mouse aim · Space / click fire', 'Q switch weapon: sidearm / rifle / blaster', '3 chapters — survive the Ward']
      .forEach((l, i) => FX.text(ctx, l, W / 2, 470 + i * 26, { size: 13, font: FONT, color: '#f3e5d0' }));
    ctx.globalAlpha = v.calm ? 1 : 0.65 + Math.sin(t * 3) * 0.35;
    FX.text(ctx, 'Press Enter to ride', W / 2, 590, { size: 20, weight: 900, font: FONT, color: '#ffd54f', line: INK, width: 4 });
    ctx.globalAlpha = 1;
  }

  return { init, draw, title, overlay };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
