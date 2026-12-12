'use strict';
const RENDER = (() => {
  const D = DATA, W = D.WORLD.w, H = D.WORLD.h;
  let ctx;
  function init(cv) { ctx = cv.getContext('2d'); }
  let scroll = 0;
  function terrain(dt) {
    scroll += dt * 30;
    // dusk desert
    ctx.fillStyle = '#c98d4e'; ctx.fillRect(0, 0, W, H);
    // dunes
    ctx.fillStyle = '#b57a3e';
    for (let i = 0; i < 6; i++) {
      const dy = 80 + i * 90;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 20) {
        const yy = dy + Math.sin((x + scroll * 0.3 + i * 80) / 60) * 14;
        x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
      }
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
    }
    // rocks
    ctx.fillStyle = '#8d6e63';
    for (let i = 0; i < 14; i++) {
      const rx = (i * 131 + scroll * 0.15) % W, ry = 120 + ((i * 67) % (H - 160));
      ctx.beginPath(); ctx.arc(rx, ry, 4 + (i % 3) * 3, 0, 7); ctx.fill();
    }
  }
  function draw(s, dt) {
    terrain(dt);
    const st = s.s;
    if (!st) return;
    const shx = st.shake ? (Math.random() - 0.5) * st.shake : 0;
    const shy = st.shake ? (Math.random() - 0.5) * st.shake : 0;
    ctx.save(); ctx.translate(shx, shy);
    // powerups
    for (const u of st.powerups) {
      ctx.globalAlpha = Math.min(1, u.t / 2);
      ctx.fillStyle = u.color; ctx.beginPath(); ctx.arc(u.x, u.y, 8, 0, 7); ctx.fill();
      ctx.fillStyle = '#000'; ctx.font = '8px monospace'; ctx.textAlign = 'center';
      ctx.fillText(u.label, u.x, u.y + 3);
      ctx.globalAlpha = 1;
    }
    // bullets
    for (const b of st.bullets) {
      ctx.strokeStyle = b.friendly ? '#ffe082' : '#ff5252'; ctx.lineWidth = b.friendly ? 2 : 2.5;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025); ctx.stroke();
    }
    // enemies
    for (const e of st.enemies) {
      const t = D.ENEMIES[e.type];
      const blink = e.hitT > 0 && Math.floor(e.hitT * 18) % 2 === 0;
      // shapes per type
      ctx.fillStyle = blink ? '#fff' : t.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2;
      if (e.type === 'boss') {
        ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(st.time);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx.lineTo(Math.cos(a) * t.r, Math.sin(a) * t.r); }
        ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      } else if (e.type === 'robot') {
        ctx.fillRect(e.x - t.r, e.y - t.r, t.r * 2, t.r * 2); ctx.strokeRect(e.x - t.r, e.y - t.r, t.r * 2, t.r * 2);
        ctx.fillStyle = '#ff5252'; ctx.fillRect(e.x - 3, e.y - 3, 6, 6);
      } else {
        ctx.beginPath(); ctx.arc(e.x, e.y, t.r, 0, 7); ctx.fill(); ctx.stroke();
      }
      // hp bar
      ctx.fillStyle = '#000'; ctx.fillRect(e.x - 14, e.y - t.r - 10, 28, 4);
      ctx.fillStyle = e.hp / e.maxHp > 0.35 ? '#66bb6a' : '#ef5350';
      ctx.fillRect(e.x - 14, e.y - t.r - 10, 28 * (e.hp / e.maxHp), 4);
    }
    // player — desert trooper
    const p = st.player;
    if (!p.dead) {
      const blink = p.iframes > 0 && Math.floor(p.iframes * 15) % 2 === 0;
      ctx.fillStyle = blink ? '#fff' : '#d7ccc8';
      ctx.beginPath(); ctx.arc(p.x, p.y, D.PLAYER.radius, 0, 7); ctx.fill();
      ctx.strokeStyle = '#4e342e'; ctx.lineWidth = 2; ctx.stroke();
      // hat
      ctx.fillStyle = '#8d6e63'; ctx.fillRect(p.x - 9, p.y - 12, 18, 5);
      // aim line
      const a = Math.atan2(p.aimY - p.y, p.aimX - p.x);
      ctx.strokeStyle = 'rgba(255,213,79,0.35)'; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * 14, p.y + Math.sin(a) * 14);
      ctx.lineTo(p.x + Math.cos(a) * 44, p.y + Math.sin(a) * 44); ctx.stroke(); ctx.setLineDash([]);
    }
    // particles
    for (const pt of st.parts) {
      ctx.globalAlpha = Math.max(0, pt.t * 2); ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - 1.5, pt.y - 1.5, 3, 3);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    hud(s);
    if (s.msg && s.msgT > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, H - 40, W, 26);
      ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
      ctx.fillText(s.msg, W / 2, H - 22);
    }
  }
  function hud(s) {
    const st = s.s, p = st.player;
    ctx.fillStyle = 'rgba(20,14,8,0.8)'; ctx.fillRect(0, 0, W, 30);
    ctx.fillStyle = '#ffcc80'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'left';
    ctx.fillText(st.ch.name, 8, 12);
    ctx.fillText(`WAVE ${st.wave}/${st.ch.waves}`, 8, 25);
    ctx.fillStyle = '#ffd54f'; ctx.textAlign = 'center';
    ctx.fillText(`SCORE ${s.score}`, W / 2, 19);
    // weapon + ammo
    ctx.fillStyle = '#b0bec5'; ctx.textAlign = 'right';
    ctx.fillText(`${D.PLAYER.guns[p.weapon].name}  ${p.weapon === 'sidearm' ? '∞' : p.ammo[p.weapon]}`, W - 8, 19);
    // hp bar right side
    ctx.fillStyle = '#263238'; ctx.fillRect(W - 110, 6, 90, 8);
    ctx.fillStyle = p.hp > 30 ? '#66bb6a' : '#ef5350';
    ctx.fillRect(W - 110, 6, 90 * (p.hp / D.PLAYER.maxHp), 8);
    ctx.fillStyle = '#b0bec5'; ctx.font = '9px monospace'; ctx.textAlign = 'left';
    ctx.fillText('HP', W - 118, 14);
    // chapter pips
    for (let i = 0; i < D.CHAPTERS.length; i++) {
      ctx.fillStyle = i < s.chapter ? '#66bb6a' : i === s.chapter ? '#ffd54f' : '#37474f';
      ctx.fillRect(8 + i * 16, 33 - 6, 12, 5);
    }
  }
  return { init, draw };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
