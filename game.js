(() => {
'use strict';
const canvas=document.getElementById('game'), ctx=canvas.getContext('2d');
const map=document.getElementById('map'), mctx=map.getContext('2d');
let W=0,H=0,DPR=1;
function resize(){DPR=Math.min(window.devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0)}addEventListener('resize',resize);resize();

const keys={};
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='c')nextCamera();if(e.key.toLowerCase()==='l')headlights=!headlights;if(e.key.toLowerCase()==='h')horn=1;if(e.key.toLowerCase()==='p'&&running)paused=!paused});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;if(e.key.toLowerCase()==='h')horn=0});

let running=false,paused=false,started=false,headlights=true,horn=0,camera=0;
let speed=0,boost=100,x=0,distance=0,elapsed=0,last=performance.now(),shake=0;
const courseLength=4200, checkpointCount=6;
let traffic=[],particles=[];

for(let i=0;i<38;i++)traffic.push({z:i*.04+.08,lane:(Math.floor(i*1.7)%3-1)*.48,speed:18+((i*37)%35),hit:false,color:['#b9bbc0','#34465a','#921b25','#d2bd88'][i%4],type:i%5===0?'van':'car'});

function roadCurve(worldZ){return Math.sin(worldZ*.0007)*.22+Math.sin(worldZ*.00019+1.4)*.16}
function roadCenter(depth,yd=0){const horizon=.34*H;const p=depth*depth;const world=Math.max(0,distance)+(1-depth)*900;let c=W*.5+roadCurve(world)*W*.38-x*W*.16*(.25+depth*.75);return c}
function roadWidth(depth){return W*(.08+depth*.68)}

function segmentAt(z){const horizon=.34*H,p=z*z,y=horizon+p*(H-horizon*0.75);return {x:roadCenter(z),y,w:roadWidth(z)}}

function nextCamera(){camera=(camera+1)%3;document.getElementById('cameraName').textContent=['ARKA KAMERA','KABİN KAMERA','BOĞAZ KAMERA'][camera]}

function reset(){speed=0;boost=100;x=0;distance=0;elapsed=0;shake=0;traffic=[];for(let i=0;i<38;i++)traffic.push({z:i*.04+.08,lane:(Math.floor(i*1.7)%3-1)*.48,speed:18+((i*37)%35),hit:false,color:['#b9bbc0','#34465a','#921b25','#d2bd88'][i%4],type:i%5===0?'van':'car'});}

function start(){reset();const menu=document.getElementById('menu');menu.classList.add('hidden');document.getElementById('hud').classList.remove('hidden');running=true;paused=false;started=true;let n=3;const cd=document.getElementById('countdown');const timer=setInterval(()=>{cd.textContent=n>0?n:'GO';n--;if(n<0){clearInterval(timer);cd.textContent=''}},650)}
document.getElementById('startBtn').addEventListener('click',start);
document.getElementById('restartBtn').addEventListener('click',()=>{document.getElementById('finish').classList.add('hidden');start()});

function drawSky(){
  const g=ctx.createLinearGradient(0,0,0,H*.43);g.addColorStop(0,'#080e18');g.addColorStop(.55,'#16283a');g.addColorStop(1,'#c47256');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // moon
  ctx.fillStyle='#dfe3d5';ctx.beginPath();ctx.arc(W*.76,H*.13,26,0,7);ctx.fill();ctx.fillStyle='#182130';ctx.beginPath();ctx.arc(W*.76+9,H*.12,24,0,7);ctx.fill();
  // skyline silhouettes
  ctx.fillStyle='#111820';const horizon=H*.34;
  for(let i=0;i<36;i++){let bw=18+(i*23%55),bh=25+(i*47%95),bx=i*(W/34)-30;ctx.fillRect(bx,horizon-bh,bw,bh);if(i%7===0)ctx.fillRect(bx+bw*.45,horizon-bh-28,3,28)}
  // bridge on horizon
  ctx.strokeStyle='#111820';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(W*.03,horizon-38);ctx.quadraticCurveTo(W*.28,horizon-96,W*.52,horizon-42);ctx.stroke();ctx.lineWidth=2;for(let i=0;i<7;i++){let bx=W*(.12+i*.062);ctx.beginPath();ctx.moveTo(bx,horizon-40-(i<3?i*6:24-i*7));ctx.lineTo(bx,horizon-7);ctx.stroke()}
}

function drawRoad(){
  const horizon=H*.34;ctx.fillStyle='#1a2023';ctx.fillRect(0,horizon,W,H-horizon);
  // distant water/road shoulders
  ctx.fillStyle='#d0c5a7';ctx.beginPath();ctx.moveTo(0,horizon);ctx.lineTo(W,horizon);ctx.lineTo(W,horizon+35);ctx.lineTo(0,horizon+20);ctx.fill();
  const segments=45;
  for(let i=segments;i>=1;i--){
    let z1=(i-1)/segments,z2=i/segments;
    let a=segmentAt(z1),b=segmentAt(z2);
    // shoulders
    ctx.fillStyle=(i%2)?'#e6ddd0':'#9c2028';ctx.beginPath();ctx.moveTo(a.x-a.w*.57,a.y);ctx.lineTo(a.x+a.w*.57,a.y);ctx.lineTo(b.x+b.w*.57,b.y);ctx.lineTo(b.x-b.w*.57,b.y);ctx.fill();
    // asphalt
    ctx.fillStyle=(i%2)?'#303438':'#34383a';ctx.beginPath();ctx.moveTo(a.x-a.w/2,a.y);ctx.lineTo(a.x+a.w/2,a.y);ctx.lineTo(b.x+b.w/2,b.y);ctx.lineTo(b.x-b.w/2,b.y);ctx.fill();
    if(i%3===0){ctx.fillStyle='rgba(225,226,216,.7)';for(let lane=-1;lane<=1;lane+=2){let px1=a.x+a.w*lane/6,px2=b.x+b.w*lane/6;ctx.beginPath();ctx.moveTo(px1-a.w*.008,a.y);ctx.lineTo(px1+a.w*.008,a.y);ctx.lineTo(px2+b.w*.012,b.y);ctx.lineTo(px2-b.w*.012,b.y);ctx.fill()}}
  }
  // roadside poles and trees
  for(let i=0;i<18;i++){let z=((i*.067-(distance*.00018)%1)+1)%1;if(z<.06||z>.98)continue;let s=segmentAt(z),side=i%2?1:-1;let px=s.x+side*s.w*.66,py=s.y;ctx.fillStyle='#171b1b';ctx.fillRect(px-2,py-65*z*z*z-20,4,55*z*z*z+20);ctx.fillStyle='#293a2b';ctx.beginPath();ctx.arc(px,py-75*z*z*z-18,16*z*z*z+3,0,7);ctx.fill();}
}

function drawCar(px,py,scale,color,isPlayer=false){
  ctx.save();ctx.translate(px,py);ctx.scale(scale,scale);
  if(isPlayer){ctx.rotate(-x*.035)}
  ctx.fillStyle='rgba(0,0,0,.45)';ctx.beginPath();ctx.ellipse(0,18,47,11,0,0,7);ctx.fill();
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-38,-16);ctx.lineTo(-31,-48);ctx.lineTo(-18,-64);ctx.lineTo(18,-64);ctx.lineTo(31,-48);ctx.lineTo(38,-16);ctx.quadraticCurveTo(32,12,25,16);ctx.lineTo(-25,16);ctx.quadraticCurveTo(-32,12,-38,-16);ctx.fill();
  ctx.fillStyle='#111a20';ctx.beginPath();ctx.moveTo(-20,-48);ctx.lineTo(-13,-59);ctx.lineTo(13,-59);ctx.lineTo(20,-48);ctx.lineTo(14,-24);ctx.lineTo(-14,-24);ctx.closePath();ctx.fill();
  ctx.fillStyle='#d75d28';ctx.fillRect(-14,-18,28,8);
  ctx.fillStyle='#080909';ctx.fillRect(-26,-5,8,18);ctx.fillRect(18,-5,8,18);
  ctx.fillStyle='#f2f0dc';ctx.fillRect(-30,-12,9,6);ctx.fillRect(21,-12,9,6);
  ctx.fillStyle='#a20d12';ctx.fillRect(-23,7,14,5);ctx.fillRect(9,7,14,5);ctx.fillStyle='#ccd0c7';ctx.fillRect(-2,-1,4,17);
  ctx.restore();
}

function update(dt){
 if(!running||paused)return;
 const throttle=keys.w||keys.arrowup;
 const brake=keys.s||keys.arrowdown;
 if(throttle)speed+=38*dt;else speed-=12*dt;
 if(brake)speed-=70*dt;
 const turbo=(keys.shift)&&boost>0&&speed>35;
 if(turbo){speed+=30*dt;boost-=25*dt}else boost=Math.min(100,boost+9*dt);
 speed=Math.max(0,Math.min(turbo?255:220,speed));
 let steer=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
 x+=steer*(0.65+speed/180)*dt*(1-Math.abs(roadCurve(distance))*0.25);x=Math.max(-1.05,Math.min(1.05,x));
 if(Math.abs(x)>.82)speed-=speed*0.8*dt;
 distance+=speed/3.6*dt*1.2;
 elapsed+=dt;
 traffic.forEach((t,i)=>{t.z-=((speed-t.speed)/3.6*dt*.00011);if(t.z<-.08){t.z=.96+((i*17%20)/100);t.lane=(i%3-1)*.48;t.hit=false}});
 for(const t of traffic){if(!t.hit&&t.z>.72&&t.z<.82&&Math.abs((t.lane-x)*.85)<.18){t.hit=true;speed*=.35;shake=12;boost-=15}}
 if(distance>=courseLength){finish()}
 horn=keys.h?1:0;
}

function drawTraffic(){
 const sorted=[...traffic].sort((a,b)=>b.z-a.z);
 for(const t of sorted){if(t.z<.02||t.z>.98)continue;let s=segmentAt(t.z);let px=s.x+t.lane*s.w*.75,py=s.y+8,scale=.15+t.z*.75;drawCar(px,py,scale,t.color,false)}
}

function drawPlayer(){
 if(camera===1){drawCar(W*.5,H*.79,1.15,'#b9bcb8',true);return}
 drawCar(W*.5,H*.84,1.65,'#c7cbc6',true);
 if(camera===2){drawCar(W*.5,H*.84,1.65,'#c7cbc6',true)}
}

function drawHeadlights(){if(!headlights)return;ctx.save();ctx.globalCompositeOperation='screen';ctx.fillStyle='rgba(255,245,190,.10)';ctx.beginPath();ctx.moveTo(W*.5-80,H*.72);ctx.lineTo(W*.5-260,H*.35);ctx.lineTo(W*.5+260,H*.35);ctx.lineTo(W*.5+80,H*.72);ctx.fill();ctx.restore()}

function drawMap(){mctx.clearRect(0,0,180,180);mctx.fillStyle='rgba(18,24,27,.9)';mctx.fillRect(0,0,180,180);mctx.strokeStyle='rgba(180,190,190,.35)';mctx.lineWidth=7;mctx.beginPath();for(let i=0;i<=40;i++){let a=i/40*Math.PI*2;let px=90+Math.sin(a*2)*52*Math.cos(a*.5)+Math.cos(a)*14,py=90+Math.cos(a*1.4)*55;mctx.lineTo(px,py)}mctx.stroke();mctx.strokeStyle='#e70f1f';mctx.lineWidth=3;mctx.beginPath();let prog=distance/courseLength;for(let i=0;i<=40;i++){let a=i/40*Math.PI*2;let px=90+Math.sin(a*2)*52*Math.cos(a*.5)+Math.cos(a)*14,py=90+Math.cos(a*1.4)*55;if(i===0)mctx.moveTo(px,py);else mctx.lineTo(px,py)}mctx.stroke();let a=prog*Math.PI*2;let px=90+Math.sin(a*2)*52*Math.cos(a*.5)+Math.cos(a)*14,py=90+Math.cos(a*1.4)*55;mctx.fillStyle='#fff';mctx.beginPath();mctx.arc(px,py,5,0,7);mctx.fill();}

function render(){drawSky();drawRoad();drawHeadlights();drawTraffic();drawPlayer();drawMap();updateHUD();}
function updateHUD(){document.getElementById('speed').textContent=Math.round(speed);document.getElementById('boostBar').style.width=boost+'%';let gear=Math.min(5,Math.max(1,Math.ceil(speed/48)));document.getElementById('gear').textContent=gear;let mins=Math.floor(elapsed/60),secs=Math.floor(elapsed%60),ms=Math.floor((elapsed%1)*1000);document.getElementById('time').textContent=String(mins).padStart(2,'0')+':'+String(secs).padStart(2,'0')+'.'+String(ms).padStart(3,'0');let cp=Math.min(checkpointCount,Math.floor(distance/(courseLength/checkpointCount))+1);document.getElementById('checkpoint').textContent='KONTROL '+cp+'/'+checkpointCount;document.getElementById('distance').textContent=(courseLength-distance>1000?((courseLength-distance)/1000).toFixed(1)+' km':Math.round(courseLength-distance)+' m')}

function finish(){running=false;let time=document.getElementById('time').textContent;document.getElementById('finishTime').textContent=time;document.getElementById('score').textContent=Math.max(0,Math.round(100000-distance/10));let best=localStorage.getItem('tofasBest')||'';if(!best||elapsed<parseFloat(best)){localStorage.setItem('tofasBest',elapsed);document.getElementById('bestTime').textContent=time}else{let e=parseFloat(best),mins=Math.floor(e/60),secs=Math.floor(e%60),ms=Math.floor((e%1)*1000);document.getElementById('bestTime').textContent=String(mins).padStart(2,'0')+':'+String(secs).padStart(2,'0')+'.'+String(ms).padStart(3,'0')}document.getElementById('finish').classList.remove('hidden')}

function loop(now){let dt=Math.min(.033,(now-last)/1000||0);last=now;if(!paused)update(dt);render();requestAnimationFrame(loop)}requestAnimationFrame(loop);

// Touch controls
for(const b of document.querySelectorAll('.mobile-controls button')){const k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.prevent();b.setPointerCapture(e.pointerId);keys[k]=true});b.addEventListener('pointerup',()=>keys[k]=false);b.addEventListener('pointercancel',()=>keys[k]=false)}
})();