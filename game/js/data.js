'use strict';
// LLC; sci-fi western, desert levels; chapters (chapter04.vx),
// cl_boss.vx boss, level groups 1fw/3fw/4fw/5fw/7fw + enemy sets
// 1fe/3fe/4fe/5fe; 6 language files;
// theWard.ini config (StartSection=l15, BgmVolume=127). Game data
const DATA = (() => {
  const WORLD = { w: 480, h: 640 };
  const PLAYER = {
    x: 240, y: 560, speed: 170, radius: 10,
    hp: 100, maxHp: 100,
    weapon: 'sidearm',
    guns: {
      sidearm: { dmg: 12, rate: 5,  spread: 0.04, speed: 380, ammo: Infinity, name: 'Sidearm' },
      rifle:   { dmg: 8,  rate: 10, spread: 0.09, speed: 400, ammo: 120,    name: 'Rifle' },
      blaster: { dmg: 22, rate: 3,  spread: 0.02, speed: 320, ammo: 30,     name: 'Blaster' },
    },
    ammo: { sidearm: Infinity, rifle: 120, blaster: 30 },
    currentAmmo: 0,
  };
  const ENEMIES = {
    raider:  { hp: 30, speed: 80,  dmg: 8,  score: 100, color: '#a0522d', r: 10, range: 220 },
    robot:   { hp: 55, speed: 55,  dmg: 13, score: 200, color: '#78909c', r: 12, range: 260 },
    scout:   { hp: 20, speed: 120, dmg: 6,  score: 150, color: '#ffb74d', r: 8,  range: 200 },
    boss:    { hp: 600, speed: 70, dmg: 20, score: 2000, color: '#e53935', r: 26, range: 999 },
  };
  // Chapters mirror the numbered chapter/level-group filenames
  const CHAPTERS = [
    { name: 'CHAPTER 1 — DUSTLINE OUTPOST', waves: 3, mix: ['raider', 'raider', 'scout'], boss: false },
    { name: 'CHAPTER 2 — CANYON RUN',       waves: 4, mix: ['raider', 'robot', 'scout'],  boss: false },
    { name: 'CHAPTER 3 — THE WARD',         waves: 2, mix: ['robot', 'raider'],          boss: true },
  ];
  const POWERUPS = [
    { type: 'hp',    label: 'MEDKIT',   color: '#66bb6a' },
    { type: 'ammo',  label: 'AMMO',     color: '#ffd54f' },
    { type: 'weapon',label: 'BLASTER',  color: '#4fc3f7' },
  ];
  return { WORLD, PLAYER, ENEMIES, CHAPTERS, POWERUPS };
})();
if (typeof module !== 'undefined') module.exports = DATA;
