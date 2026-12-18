const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,dpr;function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}addEventListener('resize',resize);resize();
const $=s=>document.querySelector(s[0]==='#'?s:'#'+s);const keys={};
let playing=false,paused=false,last=performance.now(),gameTime=0,speed=0,steer=0,roadPos=0,damage=100,distance=0,messageTimer=0;
let traffic=[],particles=[];
const colors=['#f2f2ef','#cf3030','#20282d','#d8b44c','#2872a6','#e88532'];
function rand(a,b){return a+Math.random*(b-a)}
function initTraffic(){traffic=[];for(let i=0;i<9;i++)traffic.push({z:700+i*310+rand(0,180),lane:[-0.68,-0.22,0.25,0.68][i%4],color:colors[i%colors.length],speed:rand(35,90),passed:false})}
initTraffic();
function curve(z){return Math.sin(z/520)*100+Math.sin(z/180)*24}
function roadCenter(depth){let z=roadPos+depth*2.2;let rel=curve(z)-curve(roadPos);return W/2+rel*(depth/900)}
function project(lane,depth){let y=H*.43+(H-H*.43)*(depth/950);let s=.025+.975*Math.pow(depth/950,1.35);let roadW=W*(.055+.7*Math.pow(depth/950,1.25));let center=roadCenter(depth);return {x:center+lane*roadW*.5,y,scale:s,roadW}}
function roundedRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function drawSky(){let g=ctx.createLinearGradient(0,0,0,H*.56);g.addColorStop(0,'#17232b');g.addColorStop(.55,'#a45d50');g.addColorStop(.78,'#e8a56f');g.addColorStop(1,'#3d4a48');ctx.fillStyle=g;ctx.fillRect(0,0,W,H*.54);ctx.fillStyle='rgba(255,219,156,.14)';ctx.beginPath();ctx.arc(W*.73,H*.22,58,0,7);ctx.fill();ctx.fillStyle='#e8c28a';ctx.beginPath();ctx.arc(W*.73,H*.22,31,0,7);ctx.fill();ctx.fillStyle='rgba(12,25,28,.9)';ctx.beginPath();ctx.moveTo(0,H*.38);ctx.lineTo(W*.09,H*.31);ctx.lineTo(W*.16,H*.39);ctx.lineTo(W*.27,H*.28);ctx.lineTo(W*.38,H*.39);ctx.lineTo(W*.52,H*.34);ctx.lineTo(W*.64,H*.42);ctx.lineTo(W*.78,H*.31);ctx.lineTo(W*.9,H*.38);ctx.lineTo(W,W*.32);ctx.lineTo(W,H*.48);ctx.lineTo(0,H*.48);ctx.fill();}
function drawRoad(){let horizon=H*.43;
 ctx.fillStyle='#3d4938';ctx.fillRect(0,horizon,W,H-horizon);
 // segments from horizon to camera
 for(let i=0;i<48;i++){let d0=i*20,d1=(i+1)*20;let p0=project(0,d0),p1=project(0,d1);let half0=p0.roadW*.5,half1=p1.roadW*.5;
  ctx.fillStyle=i%2?'#252b2b':'#292f2f';ctx.beginPath();ctx.moveTo(p0.x-half0,p0.y);ctx.lineTo(p1.x-half1,p1.y);ctx.lineTo(p1.x+half1,p1.y);ctx.lineTo(p0.x+half0,p0.y);ctx.fill();
 }
 // shoulders
 for(let i=0;i<44;i++){let d0=i*22,d1=(i+1)*22,p0=project(0,d0),p1=project(0,d1);let stripe=(Math.floor((roadPos+d0*2)/100)%2===0);ctx.fillStyle=stripe?'#ddd7c8':'#b62d29';ctx.beginPath();ctx.moveTo(p0.x-p0.roadW*.53,p0.y);ctx.lineTo(p1.x-p1.roadW*.53,p1.y);ctx.lineTo(p1.x-p1.roadW*.47,p1.y);ctx.lineTo(p0.x-p0.roadW*.47,p0.y);ctx.fill();ctx.beginPath();ctx.moveTo(p0.x+p0.roadW*.47,p0.y);ctx.lineTo(p1.x+p1.roadW*.47,p1.y);ctx.lineTo(p1.x+p1.roadW*.53,p1.y);ctx.lineTo(p0.x+p0.roadW*.53,p0.y);ctx.fill()}
 // lane dashed markings
 [-.25,.25].forEach(lane=>{for(let i=0;i<25;i++){let d=i*38+((roadPos*1.6)%38);if(d>920)continue;let d1=d+12;if(d1>950)d1=950;let p0=project(lane,d),p1=project(lane,d1);let w0=2+p0.scale*3,w1=2+p1.scale*3;ctx.fillStyle='rgba(240,237,210,.78)';ctx.beginPath();ctx.moveTo(p0.x-w0,p0.y);ctx.lineTo(p1.x-w1,p1.y);ctx.lineTo(p1.x+w1,p1.y);ctx.lineTo(p0.x+w0,p0.y);ctx.fill()}})
}
function drawScenery(){let spacing=160;let start=Math.floor(roadPos/spacing)*spacing;for(let z=start-200;z<roadPos+2200;z+=spacing){let depth=(z-roadPos)/2.2;if(depth<20||depth>950)continue;let p=project(0,depth);let s=p.scale;let side=((Math.floor(z/spacing)%2) ? -1:1);let x=p.x+side*p.roadW*.72;let y=p.y;if(s>.04){drawLamp(x,y,s,side);if(Math.floor(z/spacing)%3===0)drawBuilding(x+side*90*s,y,s,side)}}}
function drawLamp(x,y,s,side){ctx.strokeStyle='#182022';ctx.lineWidth=Math.max(1,5*s);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+side*32*s,y-120*s);ctx.stroke();ctx.fillStyle='#ffd36b';ctx.beginPath();ctx.arc(x+side*34*s,y-122*s,4*s+1,0,7);ctx.fill();ctx.fillStyle='rgba(255,196,92,.08)';ctx.beginPath();ctx.moveTo(x+side*34*s,y-118*s);ctx.lineTo(x+side*100*s,y);ctx.lineTo(x+side*15*s,y);ctx.fill()}
function drawBuilding(x,y,s,side){let bw=95*s,bh=150*s;if(bw<2)return;ctx.fillStyle='#161f21';ctx.fillRect(x-bw/2,y-bh,bw,bh);ctx.fillStyle='#d2a05c';for(let r=0;r<4;r++){for(let c=0;c<3;c++){if((r+c)%2===0){ctx.fillRect(x-bw/2+c*bw/3+3*s,y-bh+r*bh/5+8*s,Math.max(1,8*s),Math.max(1,10*s));}}}}
function drawTraffic(){let sorted=[...traffic].sort((a,b)=>b.z-a.z);for(let t of sorted){let depth=(t.z-roadPos)/2.2;if(depth<10||depth>950)continue;let p=project(t.lane,depth);drawCar(p.x,p.y,p.scale*.82,t.color,false)} }
function drawCar(x,y,s,color,player){s=Math.max(.08,s);let w=(player?150:105)*s,h=(player?95:68)*s;if(w<2)return;
 ctx.save();ctx.translate(x,y);if(player)ctx.rotate(-steer*.025);
 ctx.fillStyle='rgba(0,0,0,.38)';ctx.beginPath();ctx.ellipse(0,-h*.03,w*.48,h*.12,0,0,7);ctx.fill();
 // wheels
 ctx.fillStyle='#090b0b';[-.38,.38].forEach(wx=>{ctx.fillRect(wx*w-w*.07,-h*.28,w*.14,h*.34);ctx.fillRect(wx*w-w*.07,-h*.68,w*.14,h*.18)});
 // body
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-w*.43,-h*.12);ctx.lineTo(-w*.38,-h*.58);ctx.lineTo(-w*.22,-h*.82);ctx.lineTo(w*.22,-h*.82);ctx.lineTo(w*.38,-h*.58);ctx.lineTo(w*.43,-h*.12);ctx.closePath();ctx.fill();
 // roof
 ctx.fillStyle=player?'#e6e2d6':'#dbe1df';ctx.beginPath();ctx.moveTo(-w*.26,-h*.57);ctx.lineTo(-w*.17,-h*.77);ctx.lineTo(w*.17,-h*.77);ctx.lineTo(w*.26,-h*.57);ctx.closePath();ctx.fill();
 ctx.fillStyle='#171f22';ctx.beginPath();ctx.moveTo(-w*.22,-h*.59);ctx.lineTo(-w*.14,-h*.73);ctx.lineTo(w*.14,-h*.73);ctx.lineTo(w*.22,-h*.59);ctx.closePath();ctx.fill();
 // hood and grille
 ctx.fillStyle='#f0ede4';ctx.beginPath();ctx.moveTo(-w*.38,-h*.44);ctx.lineTo(-w*.26,-h*.58);ctx.lineTo(w*.26,-h*.58);ctx.lineTo(w*.38,-h*.44);ctx.closePath();ctx.fill();ctx.fillStyle='#20272a';ctx.fillRect(-w*.29,-h*.23,w*.58,h*.08);
 ctx.fillStyle='#e5e5df';ctx.font=`${Math.max(5,13*s)}px Arial`;ctx.textAlign='center';ctx.fillText('34 ABC 34',0,-h*.26);
 // lights
 ctx.fillStyle=player?'#e8f7ff':'#ff4b39';ctx.fillRect(-w*.34,-h*.38,w*.14,h*.09);ctx.fillRect(w*.20,-h*.38,w*.14,h*.09);
 ctx.restore();}
function drawRoadParticles(){for(let p of particles){ctx.fillStyle=`rgba(210,210,190,${p.a})`;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();p.y+=p.v;p.a-=.02;p.r+=.1}}
function update(dt){if(!playing||paused)return;gameTime+=dt;if(keys.ArrowUp||keys.KeyW){}let throttle=keys.ArrowUp||keys.KeyW||keys.Gas,brake=keys.ArrowDown||keys.KeyS||keys.Brake;if(throttle)speed+=34*dt;else speed-=12*dt;if(brake)speed-=58*dt;speed=Math.max(0,Math.min(170,speed));steer=0;if(keys.ArrowLeft||keys.KeyA||keys.Left)steer-=1;if(keys.ArrowRight||keys.KeyD||keys.Right)steer+=1;roadPos+=speed*dt*2.35;distance=Math.min(5,roadPos/1800);let lateral=steer*(.9+speed/180)*dt*0.8; // player lane handled by steering visual curve
 for(let t of traffic){t.z-=t.speed*dt*.15;if(t.z<roadPos-300){t.z=roadPos+950+rand(100,900);t.lane=[-.68,-.22,.25,.68][Math.floor(rand(0,4))];t.passed=false;t.color=colors[Math.floor(rand(0,colors.length))]}let td=(t.z-roadPos)/2.2;if(td>0&&td<95&&speed>20&&Math.abs(t.lane-steer*.48)<.38){if(gameTime>1){damage-=18;speed*=.55;showMsg('ÇARPIŞMA!');roadPos-=30;t.z-=260}}}
 if(damage<=0){damage=0;playing=false;showEnd(false)}if(distance>=5){playing=false;showEnd(true)}if(Math.random()<.25&&speed>40){particles.push({x:W/2+steer*35*W*.08+rand(-25,25),y:H*.78,r:rand(1,4),v:rand(1,3),a:.35})}}
function showMsg(text){$('message').textContent=text;$('message').classList.remove('hidden');messageTimer=1.2}
function showEnd(win){$('pause').classList.remove('hidden');$('pause').innerHTML=`<div class="pauseCard"><h2>${win?'TUR TAMAMLANDI':'ARAÇ DEVRE DIŞI'}</h2><button id="again">TEKRAR YOLA ÇIK</button></div>`;$('again').onclick=reset}
function reset(){damage=100;speed=0;roadPos=0;distance=0;playing=true;paused=false;initTraffic();$('pause').classList.add('hidden')}
function draw(){drawSky();drawRoad();drawScenery();drawTraffic();drawRoadParticles();drawCar(W/2+steer*Math.min(W*.16,130),H*.83,1.15,'#efefea',true);drawUI()}
function drawUI(){let km=Math.round(speed);$('speed').textContent=km;let gear=speed<2?'N':speed<38?'1':speed<70?'2':speed<105?'3':speed<135?'4':'5';$('gear').textContent=gear;$('distance').textContent=`${distance.toFixed(1)} / 5 km`;$('damageBar').style.width=damage+'%';$('damageBar').style.background=damage>55?'#e8db42':damage>25?'#e77732':'#d92d25';let rpm=speed<2?0:(.15+(speed%38)/38*.85);$('needle').style.transform=`rotate(${-120+rpm*240}deg)`;$('rpm').textContent=Math.round(700+rpm*5600);if(messageTimer>0){messageTimer-=1/60;if(messageTimer<=0)$('message').classList.add('hidden')}}
function loop(now){let dt=Math.min(.033,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
addEventListener('keydown',e=>{keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventKeyDefault?.();if(e.code==='KeyP')togglePause();if(e.code==='KeyR')reset()});addEventListener('keyup',e=>keys[e.code]=false);
function togglePause(){if(!playing)return;paused=!paused;$('pause').classList.toggle('hidden',!paused)}
$('play').onclick=()=>{$('start').classList.add('hidden');reset()};$('resume').onclick=togglePause;
function bind(id,name){let el=$(id);el.addEventListener('pointerdown',e=>{e.preventDefault();keys[name]=true});for(let ev of ['pointerup','pointercancel','pointerleave'])el.addEventListener(ev,()=>keys[name]=false)}bind('#left','Left');bind('#right','Right');bind('#gas','Gas');bind('#brake','Brake');
