(()=>{ // 通常フィールド（ホーム）: スタート画面（ミッション選択）から入る先。正式仕様は未確定（HANDOVER.md参照）
const battle=document.getElementById('battle');if(!battle)return;
// バトルと同じ投影・スプライト仕様を再利用する（player-sprite.js / css/player-sprite.css）
const WORLD=2000,PX=.72,PY=.36,SW=WORLD*PX*2,SH=WORLD*PY*2,DEAD=.12;
const CELL_W=108,CELL_H=136,FRAMES=16,DIRS=16,STRIDE_PX=22,SCALE=1.6,SPEED_SCALE=3.0,BASE_MOVE_SPEED=300;
const DIR_SPEED=[0.36,0.59,0.86,1.08,1.5,1.04,0.85,0.58,0.36,0.57,0.57,1.0,0.75,0.99,0.57,0.57];
// 移動速度は仮値。正式な移動速度・ステータス連動は未確定
// 通常は歩き（歩行モーション素材は未作成のため走行スプライトの脚速度を落として暫定表現）、B押下中は走り
const WALK_SPEED=240,RUN_SPEED=450,WALK_PHASE_SCALE=SPEED_SCALE*.55;
// サイズをバトルと一致させる: バトルの実効表示高=136*1.6*カメラ倍率（既定.58で約126px）。
// 通常フィールドも同じカメラ倍率設定（camera-zoom-settings.js）を毎フレーム参照する
let cachedZoom=null;
function zoom(){
 if(cachedZoom)return cachedZoom;
 // バトル側ネクシア要素の実際の表示高から倍率を逆算し、表示サイズをバトルと一致させる。
 // 保存値・設定モジュールの読込タイミング・sceneのtransform表記に依存しない確実な方式
 // （2026-12-27: 保存値経由では実機で小さいままになる問題が繰り返したため変更）
 const bp=document.getElementById('player');
 if(bp){
  const h=bp.getBoundingClientRect().height;
  const z=h/(CELL_H*SCALE);
  if(Number.isFinite(z)&&z>=.2&&z<=.62){cachedZoom=z;return z}
 }
 const z=window.BattleNetworkCameraZoomSettings?.get?.();
 cachedZoom=Number.isFinite(z)&&z>0?z:.58;return cachedZoom}
const SPOTS=[
 {id:'shop',label:'ショップ（仮）',icon:'店',x:560,y:560,action:'調べる（仮）',toast:'ショップは未実装です（仮表示）'},
 {id:'mission',label:'ミッション受注（仮）',icon:'任',x:1440,y:560,action:'調べる（仮）',toast:'ミッション受注は未実装です（仮表示）'},
 {id:'gate',label:'バトルへ（仮）',icon:'戦',x:1000,y:1520,action:'バトルへ',toast:null}
];
const NEAR_RADIUS=280;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const proj=(x,y)=>({x:(x-y)*PX+SW/2,y:(x+y)*PY});
function screenToWorld(x,y){const wx=(x/PX+y/PY)/2,wy=(y/PY-x/PX)/2,l=Math.hypot(wx,wy)||1;return{x:wx/l,y:wy/l}}

const root=document.createElement('section');
root.className='homeField';root.setAttribute('aria-label','通常フィールド（仮）');
root.innerHTML='<div class="homeWorld"><div class="homeFloor"></div></div>'
 +'<div class="homeTitle">通常フィールド（仮）</div>'
 +'<div class="homeToast" role="status"></div>'
 +'<div class="homePrompt"><span class="homePromptText"></span><button type="button" class="homePromptBtn"></button></div>'
 +'<div class="homeJoy"><div class="homeKnob"></div></div>'
 // バトル画面右側の4ボタン（A/B/X/Y）を通常フィールドにも表示する。Bは走行切替、A/X/Yは未実装（押下表示のみ）
 +'<button type="button" class="act homeAct" data-home-act="Y" aria-label="Yボタン">Y</button>'
 +'<button type="button" class="act homeAct" data-home-act="X" aria-label="Xボタン">X</button>'
 +'<button type="button" class="act homeAct" data-home-act="B" aria-label="Bボタン（押しながら移動で走る）">B</button>'
 +'<button type="button" class="act homeAct" data-home-act="A" aria-label="Aボタン">A</button>';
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
 joy=root.querySelector('.homeJoy'),knob=root.querySelector('.homeKnob'),
 title=root.querySelector('.homeTitle');
const actEls={};
root.querySelectorAll('[data-home-act]').forEach(el=>{actEls[el.dataset.homeAct]=el});
// バトル側のコントローラー配置設定（battleNetworkControlsV3）があれば4ボタンの配置・倍率・透明度を合わせる
function applyActLayout(){
 let saved=null;
 try{saved=JSON.parse(localStorage.getItem('battleNetworkControlsV3'))}catch{saved=null}
 const defaults={A:{right:82,bottom:16,scale:1,opacity:1},B:{right:8,bottom:88,scale:1,opacity:1},
  X:{right:156,bottom:88,scale:1,opacity:1},Y:{right:82,bottom:160,scale:1,opacity:1}};
 ['A','B','X','Y'].forEach(k=>{
  const v=(saved&&saved[k])?saved[k]:defaults[k],el=actEls[k];
  const half=32*(v.scale||1)-32; // 拡大分が画面外へはみ出さないよう下限を付ける
  el.style.right=Math.max(4+half,v.right)+'px';el.style.bottom=Math.max(4+half,v.bottom)+'px';
  el.style.transform=`scale(${v.scale})`;el.style.opacity=v.opacity;
 });
}

const s={open:false,fromMissionSelect:false,x:WORLD/2,y:WORLD/2,ix:0,iy:0,dx:0,dy:1,
 phase:0,curDir:null,lastKey:'',near:null,last:0,raf:0,toastTimer:0,bHeld:false,mode:''};
let viewW=0,viewH=0,joyId=null,joyRect=null;
const keys=new Set();

function measure(){viewW=root.clientWidth;viewH=root.clientHeight}
function dirIndex(dx,dy){const a=Math.atan2((dx+dy)*PY,(dx-dy)*PX)*180/Math.PI;
 if(s.curDir!==null){let d=a-s.curDir*22.5;d=((d%360)+540)%360-180;if(Math.abs(d)<=16)return s.curDir}
 s.curDir=((Math.round(a/22.5)%DIRS)+DIRS)%DIRS;return s.curDir}
function render(moving,running){
 const p=proj(s.x,s.y),z=zoom();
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
 const mode=!moving?'':(running?'走り':'歩き');
 if(mode!==s.mode){s.mode=mode;title.textContent='通常フィールド（仮）'+(mode?'・'+mode:'')}
 const vw=viewW/z,vh=viewH/z;
 const camX=clamp(p.x-vw/2,0,Math.max(0,SW-vw)),camY=clamp(p.y-vh*.58,0,Math.max(0,SH-vh));
 world.style.transform=`scale(${z}) translate(${-camX}px,${-camY}px)`;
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
function settingsOpen(){return document.getElementById('settingsModal')?.classList.contains('open')}
function tick(t){
 if(!s.open)return;
 s.raf=requestAnimationFrame(tick);
 const dt=Math.min(.05,Math.max(0,(t-s.last)/1000));s.last=t;
 if(settingsOpen())return; // 設定画面表示中は移動を止める
 let ix=s.ix,iy=s.iy;
 if(keys.size){let kx=0,ky=0;
  if(keys.has('left'))kx-=1;if(keys.has('right'))kx+=1;
  if(keys.has('up'))ky-=1;if(keys.has('down'))ky+=1;
  if(kx||ky){const w=screenToWorld(kx,ky);ix=w.x;iy=w.y}}
 const amt=Math.hypot(ix,iy),moving=amt>DEAD,running=s.bHeld;
 if(moving){
  const speed=running?RUN_SPEED:WALK_SPEED;
  const nx=clamp(s.x+ix*speed*dt,0,WORLD),ny=clamp(s.y+iy*speed*dt,0,WORLD);
  const moved=Math.hypot(((nx-s.x)-(ny-s.y))*PX,((nx-s.x)+(ny-s.y))*PY);
  s.x=nx;s.y=ny;s.dx=ix/amt;s.dy=iy/amt;
  const ms=window.BattleNetworkPlayer?.getParameters?.().moveSpeed;
  const statScale=(Number.isFinite(ms)&&ms>0?ms:BASE_MOVE_SPEED)/BASE_MOVE_SPEED;
  // 歩行モーション素材は未作成のため、通常時は脚速度を落として歩行風に暫定表現する
  // （素材作成は動画生成上限リセット2026-12-29 16:59 JST後の残件）
  const phaseScale=running?SPEED_SCALE:WALK_PHASE_SCALE;
  s.phase+=moved*DIR_SPEED[dirIndex(s.dx,s.dy)]*phaseScale*statScale/STRIDE_PX;
 }
 render(moving,running);updateNear();
}
function showToast(text){
 toast.textContent=text;toast.classList.add('show');
 clearTimeout(s.toastTimer);s.toastTimer=setTimeout(()=>toast.classList.remove('show'),2200);
}
function missionOverlay(){return document.getElementById('missionSelectOverlay')}
function waveStatus(){return window.BattleNetworkWave?.getSnapshot?.().status}
function open(fromMissionSelect=false){
 if(s.open)return;
 // バトル側は既存の遷移用APIで一時停止する（弾消去を伴う。正式導線は未確定）
 if(window.BattleNetworkPlayer?.pauseForWaveTransition?.()===false)return;
 s.open=true;cachedZoom=null;s.fromMissionSelect=fromMissionSelect;s.ix=s.iy=0;keys.clear();setBHeld(false);
 // スタート画面（ミッション選択、z-index 180）が通常フィールドを覆うため、表示中は隠す
 const overlay=missionOverlay();if(overlay)overlay.hidden=true;
 root.classList.add('open');measure();applyActLayout();render(false,false);updateNear();
 s.last=performance.now();s.raf=requestAnimationFrame(tick);
}
function close(startMission=false){
 if(!s.open)return;
 const fromMissionSelect=s.fromMissionSelect;
 s.open=false;s.fromMissionSelect=false;cancelAnimationFrame(s.raf);joyReset();keys.clear();setBHeld(false);
 root.classList.remove('open');prompt.classList.remove('show');toast.classList.remove('show');
 if(startMission&&fromMissionSelect){
  // スタート画面から入った場合は、バトル地点でミッションを開始する
  void window.BattleNetworkWave?.startMission1?.();
  return;
 }
 // ミッション選択・クリア画面の状態ではバトルを再開せず、スタート画面表示へ戻す
 const status=waveStatus();
 if(status==='MISSION_SELECT'||status==='MISSION_CLEAR'){
  const overlay=missionOverlay();
  if(overlay&&status==='MISSION_SELECT')overlay.hidden=false;
  window.BattleNetworkPlayer?.pauseForWaveTransition?.();
 }else{
  window.BattleNetworkPlayer?.resumeAfterWaveTransition?.();
 }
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
function setBHeld(held){
 s.bHeld=held;
 actEls.B.classList.toggle('pressed',held);
}
['A','B','X','Y'].forEach(k=>{
 const el=actEls[k];
 const down=e=>{e.preventDefault();e.stopPropagation();el.setPointerCapture?.(e.pointerId);
  el.classList.add('pressed');if(k==='B')s.bHeld=true};
 const up=e=>{el.classList.remove('pressed');if(k==='B')s.bHeld=false};
 el.addEventListener('pointerdown',down);
 el.addEventListener('pointerup',up);
 el.addEventListener('pointercancel',up);
 el.addEventListener('lostpointercapture',up);
});
promptBtn.addEventListener('pointerdown',e=>{e.preventDefault();
 if(!s.near)return;
 if(s.near.id==='gate')close(true);else showToast(s.near.toast)});
// スタート画面（ミッション選択）のSTARTから入る先は通常フィールドにする。
// wave-system.jsが後から生成する画面のため、出現を待って捕捉段階で横取りする
(function hookMissionSelect(){
 let tries=0;
 const timer=setInterval(()=>{
  const overlay=missionOverlay();
  if(overlay){
   clearInterval(timer);
   overlay.addEventListener('click',e=>{
    if(e.target.closest?.('#missionSelectMission1')){
     e.preventDefault();e.stopPropagation();
     open(true);
    }
   },true);
  }else if(++tries>100)clearInterval(timer);
 },100);
})();
// デバッグ用の「ホーム」「バトルへ戻る」は設定画面の中へ入れる
(function addDebugButtons(){
 const list=document.querySelector('#settingsModal .settingsList');
 if(!list)return;
 const homeBtn=document.createElement('button');
 homeBtn.type='button';homeBtn.className='settingsItem';
 homeBtn.innerHTML='ホームへ（デバッグ）<small>通常フィールドへ移動</small>';
 const backBtn=document.createElement('button');
 backBtn.type='button';backBtn.className='settingsItem';
 backBtn.innerHTML='バトルへ戻る（デバッグ）<small>通常フィールドを閉じてバトル画面へ</small>';
 const closeSettings=()=>document.getElementById('closeSettings')?.click();
 homeBtn.addEventListener('click',()=>{closeSettings();open(false)});
 backBtn.addEventListener('click',()=>{closeSettings();close(false)});
 list.append(homeBtn,backBtn);
 // 通常フィールド表示中は配置編集画面が隠れてしまうため、コントローラー設定への遷移を止める（仮）
 document.getElementById('controllerSettingsItem')?.addEventListener('click',e=>{
  if(!s.open)return;
  e.preventDefault();e.stopPropagation();
  closeSettings();showToast('通常フィールド表示中はコントローラー設定を開けません（仮）');
 },true);
})();
// 設定画面を閉じたときにバトル側が再開してしまうため、通常フィールド表示中は再び一時停止する。
// スタート画面が再表示された場合も、通常フィールド表示中は隠し直す
(function watchOverlays(){
 const settings=document.getElementById('settingsModal');
 if(settings&&typeof MutationObserver==='function'){
  new MutationObserver(()=>{
   if(s.open&&!settings.classList.contains('open'))
    window.BattleNetworkPlayer?.pauseForWaveTransition?.();
  }).observe(settings,{attributes:true,attributeFilter:['class']});
 }
 let overlayTries=0;
 const timer=setInterval(()=>{
  const overlay=missionOverlay();
  if(overlay){
   clearInterval(timer);
   if(typeof MutationObserver==='function'){
    new MutationObserver(()=>{
     if(s.open&&!overlay.hidden)overlay.hidden=true;
    }).observe(overlay,{attributes:true,attributeFilter:['hidden']});
   }
  }else if(++overlayTries>100)clearInterval(timer);
 },100);
})();
const KEYMAP={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'left',d:'right',w:'up',s:'down'};
window.addEventListener('keydown',e=>{if(!s.open||settingsOpen())return;
 if(e.key==='b'||e.key==='B'){setBHeld(true);return}
 const k=KEYMAP[e.key];if(k){keys.add(k);e.preventDefault()}});
window.addEventListener('keyup',e=>{
 if(e.key==='b'||e.key==='B'){setBHeld(false);return}
 const k=KEYMAP[e.key];if(k)keys.delete(k)});
window.addEventListener('resize',()=>{if(s.open)measure()});
window.BattleNetworkHomeField=Object.freeze({open:()=>open(false),close:()=>close(false),isOpen:()=>s.open});
})();
