// Lógica compartilhada (servidor autoritativo + cliente). Determinística, 60 passos/s.
(function(R){
const CH=[
{n:'Krist',s:'Grappler',h:134,shirt:'#4a6fd1',pants:'#2b3050',skin:'#f1c9a5',moves:[
 {n:'Uchi Mata',dur:38,hits:[12],reach:64,dmg:16,grab:1,cd:150,limb:'arm',hy:.6},
 {n:'Counter',dur:50,counter:[5,38],cd:210},
 {n:'Dash Grab',dur:42,mv:[4,24,11],hits:[8,12,16,20,24],reach:46,dmg:14,grab:1,cd:240,limb:'arm',hy:.6}]},
{n:'Thiago',s:'Capoeira',h:112,shirt:'#f2f2f2',pants:'#e8e8e8',skin:'#b97a4d',moves:[
 {n:'Martelo',dur:34,hits:[13],reach:68,dmg:11,kb:5,stun:20,cd:60,limb:'leg',hy:.85},
 {n:'Benção',dur:30,hits:[10],reach:86,dmg:8,kb:13,stun:16,cd:50,limb:'leg',hy:.5},
 {n:'Galopante',dur:22,hits:[7],reach:56,dmg:7,kb:3,stun:24,cd:40,limb:'arm',hy:.8}]},
{n:'Pedro',s:'Ninjutsu',h:112,shirt:'#1b1b22',pants:'#15151a',skin:'#e8b990',moves:[
 {n:'Shuriken',dur:24,proj:1,dmg:8,cd:55},
 {n:'Combo',dur:44,hits:[6,15,24],reach:50,dmg:4,kb:2,stun:12,cd:90,limb:'arm',hy:.65},
 {n:'Invulnerável',dur:26,inv:70,cd:320}]}];
const BASIC={n:'Soco',dur:18,hits:[6],reach:46,dmg:4,kb:2,stun:12,cd:14,limb:'arm',hy:.7};
const W=900,GY=420,NEUTRAL={l:0,r:0,u:0,d:0,a:[0,0,0,0]};
const mvOf=(f,i)=>i==3?BASIC:CH[f.c].moves[i];
function mk(i,c){return{i,c,x:i?640:260,y:GY,vx:0,vy:0,face:i?-1:1,hp:100,act:null,cd:[0,0,0,0],stun:0,inv:0,counter:0,block:0,onG:1,spin:0,wt:0}}
function startRound(s){s.F=[mk(0,s.sel[0]),mk(1,s.sel[1])];s.proj=[];s.timer=3600;s.phase='intro';s.msg='ROUND '+s.round;s.msgT=90}
function newMatch(sel){const s={sel,wins:[0,0],round:1,tick:0,ev:[],freeze:0,shake:0};startRound(s);return s}
const decode=m=>({l:m&1,r:m>>1&1,u:m>>2&1,d:m>>3&1,a:[m>>4&1,m>>5&1,m>>6&1,m>>7&1]});
const encode=k=>k.l|k.r<<1|k.u<<2|k.d<<3|k.a[0]<<4|k.a[1]<<5|k.a[2]<<6|k.a[3]<<7;
function ev(s,t,x,y,sh){s.ev.push({t,x:x|0,y:y|0});if(sh>s.shake)s.shake=sh}
function throwF(s,a,d,dmg,k){d.hp-=dmg;d.stun=48;d.spin=34;d.vy=-9;d.vx=a.face*4;d.onG=0;d.act=null;d.counter=0;s.freeze=8;ev(s,k,d.x,d.y-60,14)}
function hit(s,a,d,m){
 if(d.inv>0)return 0;
 if(d.counter&&!m.proj){d.act.done=1;d.act.t=mvOf(d,d.act.mi).dur-10;d.counter=0;throwF(s,d,a,18,'counter');return 1}
 if(m.grab){if(!d.onG)return 0;throwF(s,a,d,m.dmg,'throw');return 1}
 const b=d.block&&d.onG;
 d.hp-=m.dmg*(b?.15:1);d.stun=b?8:m.stun;d.vx=a.face*(b?(m.kb||3)*.5:(m.kb||3));
 if(!b){d.act=null;d.counter=0;s.freeze=m.dmg>8?5:3}
 ev(s,b?'block':'hit',d.x,d.y-70,b?0:5);return 1}
function upd(s,f,o,k){
 f.cd=f.cd.map(v=>v>0?v-1:0);if(f.inv>0)f.inv--;if(f.spin>0)f.spin--;
 if(f.stun>0)f.stun--;
 else if(f.act){
  const a=f.act,m=mvOf(f,a.mi);a.t++;
  if(m.counter)f.counter=(a.t>=m.counter[0]&&a.t<=m.counter[1]&&!a.done)?1:0;
  if(m.mv&&a.t>=m.mv[0]&&a.t<=m.mv[1]&&!a.done)f.vx=f.face*m.mv[2];
  if(m.inv&&a.t==2){f.inv=m.inv;ev(s,'smoke',f.x,f.y-50)}
  if(m.proj&&a.t==8){s.proj.push({x:f.x+f.face*30,y:f.y-CH[f.c].h*.65,vx:f.face*11,o:f.i,dmg:m.dmg});ev(s,'proj',f.x,f.y-60)}
  if(m.hits&&!a.done&&m.hits.indexOf(a.t)>=0){
   const dx=(o.x-f.x)*f.face;
   if(dx>-10&&dx<m.reach+18&&Math.abs(o.y-f.y)<70){
    const last=m.hits.indexOf(a.t)==m.hits.length-1&&m.hits.length>1;
    const mm=last?Object.assign({},m,{kb:m.kb*5,stun:26}):m;
    if(hit(s,f,o,mm)&&m.grab){a.done=1;a.t=Math.max(a.t,m.dur-14)}}}
  if(a.t>=m.dur){f.act=null;f.counter=0}
 }else{
  f.face=o.x>f.x?1:-1;
  f.block=k.d&&f.onG?1:0;
  f.vx=f.block?0:((k.r|0)-(k.l|0))*4.2;
  if(k.u&&f.onG&&!f.block){f.vy=-14;f.onG=0}
  if(f.onG&&!f.block)for(let i=0;i<4;i++)if(k.a[i]&&!f.cd[i]){f.act={mi:i,t:0};f.cd[i]=mvOf(f,i).cd;f.vx=0;break}
 }
 if(f.act||f.stun)f.block=0;
 f.x+=f.vx;f.y+=f.vy;f.vy+=.7;
 if(f.y>=GY){f.y=GY;f.vy=0;f.onG=1}
 if(f.stun>0||f.spin)f.vx*=.92;else if(f.act&&!mvOf(f,f.act.mi).mv)f.vx*=.8;
 f.x=Math.max(40,Math.min(W-40,f.x));f.wt+=Math.abs(f.vx)*.05;
}
function step(s,inp){
 s.tick++;
 if(s.phase=='matchEnd')return;
 if(s.freeze>0){s.freeze--;return}
 const F=s.F;
 if(s.phase=='intro'){if(--s.msgT<=0)s.phase='fight';upd(s,F[0],F[1],NEUTRAL);upd(s,F[1],F[0],NEUTRAL);return}
 const live=s.phase=='fight';
 upd(s,F[0],F[1],live?inp[0]:NEUTRAL);upd(s,F[1],F[0],live?inp[1]:NEUTRAL);
 const d=F[1].x-F[0].x,ov=60-Math.abs(d);
 if(ov>0&&F[0].onG&&F[1].onG){const sg=d>=0?1:-1;F[0].x-=sg*ov/2;F[1].x+=sg*ov/2}
 s.proj=s.proj.filter(p=>{p.x+=p.vx;const t=F[1-p.o];
  if(Math.abs(p.x-t.x)<22&&p.y<t.y&&p.y>t.y-CH[t.c].h){hit(s,F[p.o],t,{proj:1,dmg:p.dmg,kb:4,stun:14});return false}
  return p.x>0&&p.x<W});
 if(live){
  s.timer--;
  if(F[0].hp<=0||F[1].hp<=0||s.timer<=0){
   const w=F[0].hp==F[1].hp?-1:F[0].hp>F[1].hp?0:1;
   if(w>=0)s.wins[w]++;
   s.msg=w<0?'EMPATE':CH[s.sel[w]].n+' VENCEU!';s.msgT=130;s.phase='roundEnd';ev(s,'ko',450,250,16);
   if(w>=0&&s.wins[w]>=2){s.phase='matchEnd';s.msg=CH[s.sel[w]].n+' É O CAMPEÃO!'}}
 }else if(--s.msgT<=0){s.round++;startRound(s)}
}
const API={CH,BASIC,W,GY,newMatch,step,decode,encode};
if(typeof module!=='undefined')module.exports=API;else R.G=API;
})(this);
