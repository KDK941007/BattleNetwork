(()=>{ // 通常フィールド（ホーム）最小プロトタイプ: 正式仕様・導線は未確定（HANDOVER.md参照）
const battle=document.getElementById('battle');if(!battle)return;
// バトルと同じ投影・スプライト仕様を再利用する（player-sprite.js / css/player-sprite.css）
const WORLD=2000,PX=.72,PY=.36,SW=WORLD*PX*2,SH=WORLD*PY*2,ZOOM=.62,DEAD=.12;
const CELL_W=108,CELL_H=136,FRAMES=16,DIRS=16,STRIDE_PX=22,SCALE=1.6,SPEED_SCALE=3.0,BASE_MOVE_SPEED=300;
const DIR_SPEED=[0.36,0.59,0.86,1.08,1.5,1.04,0.85,0.58,0.36,0.57,0.57,1.0,0.75,0.99,0.57,0.57];
const MOVE_SPEED=450; // 仮値。正式な移動速度・ステータス連動は未確定
const SPOTS=[
 {id:'shop',label:'ショップ（仮）',icon:'店',x:560,y:560,action:'調べる（仮）',toast:'ショップは未実装です（仮表示）'},
 {id:'mission',label:'ミッション受注（仮）',icon:'任',x:1440,y:560,action:'調べる（仮）',toast:'ミッション受注は未実装です（仮表示）'},
 {id:'gate',label:'バトルへ（仮）',icon:'戦',x:1000,y:1520,action:'バトルへ戻る',toast:null}
];
const NEAR_RADIUS=280;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const proj=(x,y)=>({x:(x-y)*PX+SW/2,y:(x+y)*PY});
function screenToWorld(x,y){const wx=(x/PX+y/PY)/2,wy=(y/PY-x/PX)/2,l=Math.hypot(wx,wy)||1;return{x:wx/l,y:wy/l}}

const entryBtn=document.createElement('button');
entryBtn.type='button';entryBtn.className='homeEntryBtn';entryBtn.textContent='ホーム（仮）';
entryBtn.setAttribute('aria-label','通常フィールドへ（仮）');
battle.appendChild(entryBtn);

const root=document.createElement('section');
root.className='homeField';root.setAttribute('aria-label','通常フィールド（仮）');
root.innerHTML='<div class="homeWorld"><div class="homeFloor"></div></div>'
 +'<div class="homeTitle">通常フィールド（仮）</div>'
 +'<button type="button" class="homeBackBtn">バトルへ戻る</button>'
 +'<div class="homeToast" role="status"></div>'
 +'<div class="homePrompt"><span class="homePromptText"></span><button type="button" class="homePromptBtn"></button></div>'
 +'<div class="homeJoy"><div class="homeKnob"></div></div>';
battle.appendChild(root);
const world=root.querySelector('.homeWorld');
world.style.width=SW+'px';world.style.height=SH+'px';
const spotEls=SPOTS.map(spot=>{
 const el=document.createElement('div');el.className='homeSpot';
 el.innerHTML=`<div class="homeSpotIcon">${spot.icon}</div><div class="homeSpotLabel">${spot.label}</div>`;
 const p=proj(spot.x,spot.y);el.style.left=p.x+'px';el.style.top=p.y+'px';
 world.appendChild(el);return el;
});
const playerEl=document.createElement('div');
playerEl.className='player nexiaSprite homePlayer';
world.appendChild(playerEl);
const prompt=root.querySelector('.homePrompt'),promptText=root.querySelector('.homePromptText'),
 promptBtn=root.querySelector('.homePromptBtn'),toast=root.querySelector('.homeToast'),
 joy=root.querySelector('.homeJoy'),knob=root.querySelector('.homeKnob');

const s={open:false,x:WORLD/2,y:WORLD/2,ix:0,iy:0,dx:0,dy:1,phase:0,curDir:null,lastKey:'',near:null,last:0,raf:0,toastTimer:0};
let viewW=0,viewH=0,joyId=null,joyRect=null;
const keys=new Set();

function measure(){viewW=root.clientWidth;viewH=root.clientHeight}
function dirIndex(dx,dy){const a=Math.atan2((dx+dy)*PY,(dx-dy)*PX)*180/Math.PI;
 if(s.curDir!==null){let d=a-s.curDir*22.5;d=((d%360)+540)%360-180;if(Math.abs(d)<=16)return s.curDir}
 s.curDir=((Math.round(a/22.5)%DIRS)+DIRS)%DIRS;return s.curDir}
function render(moving){
 const p=proj(s.x,s.y);
 playerEl.style.transform=`translate(${p.x-CELL_W/2}px,${p.y-CELL_H}px)`;
 playerEl.style.width=(CELL_W*SCALE)+'px';playerEl.style.height=(CELL_H*SCALE)+'px';
 playerEl.style.marginLeft=(-(CELL_W*SCALE-CELL_W)/2)+'px';
 playerEl.style.marginTop=(-(CELL_H*SCALE-CELL_H))+'px';
 const dir=dirIndex(s.dx,s.dy),frame=moving?Math.floor(s.phase)%FRAMES:0;
 const key=(moving?'run':'idle')+':'+dir+':'+frame;
 if(key!==s.lastKey){s.lastKey=key;
  playerEl.classList.toggle('nexiaRunning',moving);
  playerEl.style.backgroundSize=moving?(CELL_W*FRAMES*SCALE)+'px '+(CELL_H*DIRS*SCALE)+'px':(CELL_W*DIRS*SCALE)+'px '+(CELL_H*SCALE)+'px';
  playerEl.style.backgroundPosition=moving?`${-frame*CELL_W*SCALE}px ${-dir*CELL_H*SCALE}px`:`${-dir*CELL_W*SCALE}px 0px`;}
 const vw=viewW/ZOOM,vh=viewH/ZOOM;
 const camX=clamp(p.x-vw/2,0,Math.max(0,SW-vw)),camY=clamp(p.y-vh*.58,0,Math.max(0,SH-vh));
 world.style.transform=`scale(${ZOOM}) translate(${-camX}px,${-camY}px)`;
}
function updateNear(){
 let near=null,best=NEAR_RADIUS;
 SPOTS.forEach((spot,i)=>{const d=Math.hypot(s.x-spot.x,s.y-spot.y);
  spotEls[i].classList.toggle('near',d<=NEAR_RADIUS);
  if(d<best){best=d;near=spot}});
 if(near===s.near)return;s.near=near;
 if(near){promptText.textContent=near.label;promptBtn.textContent=near.action;prompt.classList.add('show')}
 else prompt.classList.remove('show');
}
function tick(t){
 if(!s.open)return;
 s.raf=requestAnimationFrame(tick);
 const dt=Math.min(.05,Math.max(0,(t-s.last)/1000));s.last=t;
 let ix=s.ix,iy=s.iy;
 if(keys.size){let kx=0,ky=0;
  if(keys.has('left'))kx-=1;if(keys.has('right'))kx+=1;
  if(keys.has('up'))ky-=1;if(keys.has('down'))ky+=1;
  if(kx||ky){const w=screenToWorld(kx,ky);ix=w.x;iy=w.y}}
 const amt=Math.hypot(ix,iy),moving=amt>DEAD;
 if(moving){
  const nx=clamp(s.x+ix*MOVE_SPEED*dt,0,WORLD),ny=clamp(s.y+iy*MOVE_SPEED*dt,0,WORLD);
  const moved=Math.hypot(((nx-s.x)-(ny-s.y))*PX,((nx-s.x)+(ny-s.y))*PY);
  s.x=nx;s.y=ny;s.dx=ix/amt;s.dy=iy/amt;
  const ms=window.BattleNetworkPlayer?.getParameters?.().moveSpeed;
  const statScale=(Number.isFinite(ms)&&ms>0?ms:BASE_MOVE_SPEED)/BASE_MOVE_SPEED;
  s.phase+=moved*DIR_SPEED[dirIndex(s.dx,s.dy)]*SPEED_SCALE*statScale/STRIDE_PX;
 }
 render(moving);updateNear();
}
function showToast(text){
 toast.textContent=text;toast.classList.add('show');
 clearTimeout(s.toastTimer);s.toastTimer=setTimeout(()=>toast.classList.remove('show'),2200);
}
function open(){
 if(s.open)return;
 // バトル側は既存の遷移用APIで一時停止する（弾消去を伴う。正式導線は未確定）
 if(window.BattleNetworkPlayer?.pauseForWaveTransition?.()===false)return;
 s.open=true;s.ix=s.iy=0;keys.clear();
 root.classList.add('open');measure();render(false);updateNear();
 s.last=performance.now();s.raf=requestAnimationFrame(tick);
}
function close(){
 if(!s.open)return;
 s.open=false;cancelAnimationFrame(s.raf);joyReset();keys.clear();
 root.classList.remove('open');prompt.classList.remove('show');toast.classList.remove('show');
 window.BattleNetworkPlayer?.resumeAfterWaveTransition?.();
}
function joyMove(e){
 if(!joyRect)return;
 const x=e.clientX-joyRect.left-joyRect.width/2,y=e.clientY-joyRect.top-joyRect.height/2;
 const m=joyRect.width*.335,d=Math.hypot(x,y),q=d>m?m/d:1,nx=x*q,ny=y*q;
 const amt=Math.hypot(nx/m,ny/m);
 if(amt<DEAD)s.ix=s.iy=0;
 else{const w=screenToWorld(nx/m,ny/m);s.ix=w.x*amt;s.iy=w.y*amt}
 knob.style.transform=`translate(calc(-50% + ${nx}px),calc(-50% + ${ny}px))`;
}
function joyReset(){joyId=null;joyRect=null;s.ix=s.iy=0;knob.style.transform='translate(-50%,-50%)'}
joy.onpointerdown=e=>{joyId=e.pointerId;joyRect=joy.getBoundingClientRect();joy.setPointerCapture?.(e.pointerId);joyMove(e)};
joy.onpointermove=e=>{if(e.pointerId===joyId)joyMove(e)};
joy.onpointerup=joy.onpointercancel=joyReset;
entryBtn.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();open()});
root.querySelector('.homeBackBtn').addEventListener('pointerdown',e=>{e.preventDefault();close()});
promptBtn.addEventListener('pointerdown',e=>{e.preventDefault();
 if(!s.near)return;
 if(s.near.id==='gate')close();else showToast(s.near.toast)});
const KEYMAP={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'left',d:'right',w:'up',s:'down'};
window.addEventListener('keydown',e=>{if(!s.open)return;const k=KEYMAP[e.key];if(k){keys.add(k);e.preventDefault()}});
window.addEventListener('keyup',e=>{const k=KEYMAP[e.key];if(k)keys.delete(k)});
window.addEventListener('resize',()=>{if(s.open)measure()});
window.BattleNetworkHomeField=Object.freeze({open,close,isOpen:()=>s.open});
})();
