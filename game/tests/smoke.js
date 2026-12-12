'use strict';
global.DATA = require('../js/data.js');
const D = global.DATA;
const SIM = require('../js/sim.js');
let pass=0,fail=0;
const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL:',m)}};
const s=SIM.create();
ok(s.phase==='title','title');
SIM.start(s);ok(s.phase==='play','start');
ok(s.s.ch.name.includes('CHAPTER 1'),'chapter 1');
const NOP={up:false,down:false,left:false,right:false,fire:false,mouseFire:false,weaponKey:false,aimX:240,aimY:100};
for(let i=0;i<300;i++)SIM.step(s,NOP,1/60);
ok(s.s.enemies.length>0,'enemies spawn');
const x0=s.s.player.x;
for(let i=0;i<30;i++)SIM.step(s,{...NOP,right:true},1/60);
ok(s.s.player.x>x0,'player moves');
s.s.player.weapon='sidearm';
SIM.step(s,{...NOP,weaponKey:true},1/60);
ok(s.s.player.weapon==='rifle','weapon switches to rifle');
const a0=s.s.player.ammo.rifle;
for(let i=0;i<30;i++)SIM.step(s,{...NOP,fire:true,aimX:s.s.player.x,aimY:s.s.player.y-100},1/60);
ok(s.s.player.ammo.rifle<a0,'rifle consumes ammo');
s.s.player.hp=1e9;s.s.player.iframes=0;s.s.player.weapon='blaster';s.s.player.ammo.blaster=999;
for(let i=0;i<3000&&s.phase==='play'&&!(s.s.wave>=s.s.ch.waves&&s.s.enemies.length===0);i++){
  const t=s.s.enemies[0];
  SIM.step(s,{...NOP,fire:true,aimX:t?t.x:240,aimY:t?t.y:100},1/60);
}
ok(s.s.wave>=1,'waves progress');
const s2=SIM.create();SIM.start(s2);
s2.s.player.iframes=0;
s2.s.bullets.push({x:s2.s.player.x,y:s2.s.player.y,vx:0,vy:0,life:1,dmg:30,friendly:false});
SIM.step(s2,NOP,1/60);
ok(s2.s.player.hp<100,'enemy bullet damages');
const s3=SIM.create();SIM.start(s3);
let guard=0;
while(s3.phase!=='win'&&guard++<200000){
  if(s3.phase==='chapterclear'){SIM.loadChapter(s3,s3.chapter+1);continue;}
  if(s3.phase!=='play'){if(s3.phase==='lose')break;continue;}
  s3.s.player.hp=1e9;s3.s.player.iframes=0;s3.s.player.weapon='blaster';s3.s.player.ammo.blaster=9999;
  const t=s3.s.enemies[0];
  SIM.step(s3,{...NOP,fire:true,aimX:t?t.x:240,aimY:t?t.y:300},1/60);
}
ok(s3.phase==='win','3 chapters -> win');
const s4=SIM.create();SIM.start(s4);
s4.s.player.iframes=0;
for(let i=0;i<4000&&s4.phase==='play';i++){
  s4.s.enemies=[{type:'boss',x:s4.s.player.x,y:s4.s.player.y-10,hp:99999,maxHp:99999,fireCd:0,weave:0,hitT:0,dead:false,strafe:1,bossT:0,volley:0,r:26}];
  SIM.step(s4,NOP,1/60);
}
ok(s4.phase==='lose','lethal -> lose');
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
