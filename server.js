const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws'),G=require(require('fs').existsSync(require('path').join(__dirname,'public','game.js'))?'./public/game.js':'./game.js');
const PUB=fs.existsSync(path.join(__dirname,'public'))?path.join(__dirname,'public'):__dirname,MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.ico':'image/x-icon','.json':'application/json'};
const srv=http.createServer((q,r)=>{
 if(q.url=='/health'){r.end('ok');return}
 let p;try{p=path.normalize(decodeURIComponent(q.url.split('?')[0]))}catch{r.writeHead(400);return r.end()}
 if(p=='/'||p=='\\')p='/index.html';
 const f=path.join(PUB,p);
 if(!f.startsWith(PUB)||/server\.js$|package|Dockerfile/.test(p)){r.writeHead(403);return r.end()}
 fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end('404')}
  r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache'});r.end(d)})});
const wss=new WebSocketServer({server:srv,maxPayload:1024});
const rooms=new Map();let queue=null;
const send=(w,o)=>{if(w&&w.readyState==1)w.send(JSON.stringify(o))};
const code=()=>{let c;do c=Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random()*24|0]).join('');while(rooms.has(c));return c};
function begin(r){r.s=G.newMatch([r.ch[0],r.ch[1]]);r.rm=[0,0];r.inp=[0,0];r.p.forEach((w,i)=>send(w,{t:'start',me:i}))}
function pair(a,b){const c=code(),r={code:c,p:[a.w,b.w],ch:[a.ch,b.ch],inp:[0,0],s:null};rooms.set(c,r);a.w.room=r;a.w.idx=0;b.w.room=r;b.w.idx=1;begin(r)}
function leave(w){
 if(queue&&queue.w===w)queue=null;
 const r=w.room;if(!r)return;
 rooms.delete(r.code);r.p.forEach(o=>{if(o!==w){send(o,{t:'left'});o.room=null}});w.room=null}
wss.on('connection',w=>{
 w.isAlive=true;w.on('pong',()=>{w.isAlive=true});
 w.on('message',d=>{
  let m;try{m=JSON.parse(d)}catch{return}
  if(!m||typeof m!='object')return;
  const r=w.room;
  if(m.t=='in'){if(r&&r.s)r.inp[w.idx]=m.k&255;return}
  if(m.t=='rematch'){if(r&&r.s&&r.s.phase=='matchEnd'){r.rm[w.idx]=1;if(r.rm[0]&&r.rm[1])begin(r)}return}
  if(m.t=='leave'){leave(w);return}
  if(r)return;
  const ch=m.ch|0;if(ch<0||ch>2)return;
  if(m.t=='create'){const c=code(),nr={code:c,p:[w],ch:[ch,0],inp:[0,0],s:null};rooms.set(c,nr);w.room=nr;w.idx=0;send(w,{t:'room',code:c})}
  else if(m.t=='join'){const j=rooms.get(String(m.code).toUpperCase());
   if(!j||j.p.length>1)return send(w,{t:'err',m:'Sala não encontrada ou cheia.'});
   j.p.push(w);j.ch[1]=ch;w.room=j;w.idx=1;begin(j)}
  else if(m.t=='quick'){
   if(queue&&queue.w!==w&&queue.w.readyState==1){const q=queue;queue=null;pair(q,{w,ch})}
   else{queue={w,ch};send(w,{t:'wait'})}}
 });
 w.on('close',()=>leave(w));w.on('error',()=>{})});
setInterval(()=>{for(const r of rooms.values()){
 if(!r.s)continue;
 G.step(r.s,r.inp.map(G.decode));
 if(r.s.tick%2==0){const j=JSON.stringify({t:'s',s:r.s});r.p.forEach(w=>{if(w.readyState==1)w.send(j)});r.s.ev=[];r.s.shake=0}}},1000/60);
setInterval(()=>wss.clients.forEach(w=>{if(!w.isAlive)return w.terminate();w.isAlive=false;w.ping()}),30000);
srv.listen(process.env.PORT||3000,()=>console.log('Arena on :'+(process.env.PORT||3000)));
