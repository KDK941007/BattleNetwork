(()=>{ // 通常フィールド（ホーム）: スタート画面→セーブ選択→プラグインで入る先。正式仕様は未確定（HANDOVER.md参照）
const battle=document.getElementById('battle');if(!battle)return;
// 投影・倍率・タイル寸法・ネクシア表示サイズはバトルと共通のfield-view.jsを使う。
// 数値を変える場合はバトル側を正としてfield-view.jsを変更し、両画面へ反映する。
const VIEW=window.BattleNetworkFieldView;if(!VIEW)return;
const WORLD=VIEW.WORLD_SIZE,TILE=VIEW.TILE_SIZE,SW=VIEW.SCENE_WIDTH,SH=VIEW.SCENE_HEIGHT,DEAD=.12;
const FRAMES=16,DIRS=16,STRIDE_PX=22,SPEED_SCALE=3.0,BASE_MOVE_SPEED=300;
const DIR_SPEED=[0.36,0.59,0.86,0.54,1.5,0.52,0.85,0.58,0.36,0.57,0.57,1.0,0.75,0.99,0.57,0.57];
// 移動速度は仮値。正式な移動速度・ステータス連動は未確定
// 通常は歩き（歩行シート）、B押下中は走り（走行シート）。歩行は歩幅が短い分、距離あたりの
// サイクル数が走行より多いため係数は1.2倍（暫定値、実機で歩幅感を見て調整）
const WALK_SPEED=240,RUN_SPEED=450,WALK_PHASE_SCALE=SPEED_SCALE*1.2;
// 歩行用方向別係数。初期値は走行DIR_SPEEDと同一（シート内2サイクルの方向は半分）。
// 歩行の脚振り幅実測で必要なら分離調整する（実機確認待ち）
const DIR_SPEED_WALK=[0.36, 0.59, 0.86, 0.54, 1.5, 0.52, 0.85, 0.58, 0.36, 0.57, 0.57, 1.0, 0.75, 0.99, 0.57, 0.57];
// バトルの実効倍率は共通関数のgetEffectiveZoom()で取得する。
// フィールド倍率とキャラ表示寸法の両方をこの倍率から決め、画面高比の固定値は使わない。
const zoom=VIEW.getEffectiveZoom;
const SPOTS=[
 {id:'shop',label:'ショップ（仮）',icon:'店',x:1008,y:1008,action:'調べる（仮）',toast:'ショップは未実装です（仮表示）'},
 {id:'mission',label:'ミッション受注（仮）',icon:'任',x:2592,y:1008,action:'調べる（仮）',toast:'ミッション受注は未実装です（仮表示）'},
 {id:'save',label:'セーブ',icon:'記',x:1800,y:900,action:'セーブする',toast:null},
 {id:'gate',label:'バトルへ（仮）',icon:'戦',x:1800,y:2736,action:'ミッション選択',toast:null}
];
const NEAR_RADIUS=280;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const proj=VIEW.project;
const screenToWorld=VIEW.screenDirectionToWorld;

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
// マス目はバトルと同じ180ワールド単位ごとのSVG格子（field-grid-renderer.jsと同じ描き方）
(function buildGrid(){
 const NS='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(NS,'svg');
 svg.setAttribute('class','homeGridSvg');
 svg.setAttribute('viewBox',`0 0 ${SW} ${SH}`);
 svg.setAttribute('preserveAspectRatio','none');
 svg.setAttribute('aria-hidden','true');
 const line=(a,b,edge)=>{const el=document.createElementNS(NS,'line');
  el.setAttribute('x1',a.x);el.setAttribute('y1',a.y);
  el.setAttribute('x2',b.x);el.setAttribute('y2',b.y);
  el.setAttribute('class','homeGridLine'+(edge?' edge':''));
  svg.appendChild(el)};
 for(let i=0;i<=WORLD/TILE;i++){
  line(proj(i*TILE,0),proj(i*TILE,WORLD),i===0||i===WORLD/TILE);
  line(proj(0,i*TILE),proj(WORLD,i*TILE),i===0||i===WORLD/TILE);
 }
 root.querySelector('.homeFloor').appendChild(svg);
})();
const spotEls=SPOTS.map(spot=>{
 const el=document.createElement('div');el.className='homeSpot';
 el.innerHTML=`<div class="homeSpotIcon">${spot.icon}</div><div class="homeSpotLabel">${spot.label}</div>`;
 const p=proj(spot.x,spot.y);el.style.left=p.x+'px';el.style.top=p.y+'px';
 world.appendChild(el);return el;
});
const playerEl=document.createElement('div');
playerEl.className='player nexiaSprite homePlayer';
// キャラ要素はワールド（縮小transform付き）の外に置くが、表示寸法はrender()で
// 共通関数のplayerDisplaySize(zoom)から指定し、バトル側と一致させる。
root.appendChild(playerEl);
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
 phase:0,curDir:null,lastKey:'',near:null,last:0,raf:0,toastTimer:0,bHeld:false,mode:'',missionSelectOpen:false};
let viewW=0,viewH=0,joyId=null,joyRect=null;
const keys=new Set();

function measure(){viewW=root.clientWidth;viewH=root.clientHeight}
function dirIndex(dx,dy){const a=VIEW.directionAngleDegrees(dx,dy);
 if(s.curDir!==null){let d=a-s.curDir*22.5;d=((d%360)+540)%360-180;if(Math.abs(d)<=16)return s.curDir}
 s.curDir=((Math.round(a/22.5)%DIRS)+DIRS)%DIRS;return s.curDir}
function render(moving,running){
 const p=proj(s.x,s.y),z=zoom();
 const camera=VIEW.cameraTarget(s,viewW,viewH,z),camX=camera.x,camY=camera.y;
 world.style.transform=`scale(${z}) translate(${-camX}px,${-camY}px)`;
 // キャラは画面座標で配置し、寸法はバトルと共通のplayerDisplaySize(zoom)で指定する。
 // 足元（セル下端中央）をワールド座標の投影位置に合わせる
 const playerSize=VIEW.playerDisplaySize(z),ph=playerSize.height,pw=playerSize.width;
 playerEl.style.height=ph+'px';playerEl.style.width=pw+'px';
 const sx=(p.x-camX)*z,sy=(p.y-camY)*z;
 playerEl.style.transform=`translate(${sx-pw/2}px,${sy-ph}px)`;
 const dir=dirIndex(s.dx,s.dy),frame=moving?Math.floor(s.phase)%FRAMES:0;
 const key=(moving?(running?'run':'walk'):'idle')+':'+dir+':'+frame;
 if(key!==s.lastKey){s.lastKey=key;
  playerEl.classList.toggle('nexiaRunning',moving&&running);
  playerEl.classList.toggle('nexiaWalking',moving&&!running);
  // シート内位置は%指定にし、実効倍率で決まる要素サイズへ自動追従させる
  playerEl.style.backgroundSize=moving?(FRAMES*100)+'% '+(DIRS*100)+'%':(DIRS*100)+'% 100%';
  playerEl.style.backgroundPosition=moving?`${frame/(FRAMES-1)*100}% ${dir/(DIRS-1)*100}%`:`${dir/(DIRS-1)*100}% 0%`;}
 const mode=!moving?'':(running?'走り':'歩き');
 if(mode!==s.mode){s.mode=mode;title.textContent='通常フィールド（仮）'+(mode?'・'+mode:'')}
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
 if(settingsOpen()||s.missionSelectOpen||window.BattleNetworkStartScreen?.isOpen?.())return; // 設定・ミッション選択・セーブ画面表示中は移動を止める
 let ix=s.ix,iy=s.iy;
 if(keys.size){let kx=0,ky=0;
  if(keys.has('left'))kx-=1;if(keys.has('right'))kx+=1;
  if(keys.has('up'))ky-=1;if(keys.has('down'))ky+=1;
  if(kx||ky){const w=screenToWorld(kx,ky);ix=w.x;iy=w.y}}
 const amt=Math.hypot(ix,iy),moving=amt>DEAD,running=s.bHeld;
 if(moving){
  const speed=running?RUN_SPEED:WALK_SPEED;
  const nx=clamp(s.x+ix*speed*dt,0,WORLD),ny=clamp(s.y+iy*speed*dt,0,WORLD);
  const delta=VIEW.projectDelta(nx-s.x,ny-s.y),moved=Math.hypot(delta.x,delta.y);
  s.x=nx;s.y=ny;s.dx=ix/amt;s.dy=iy/amt;
  const ms=window.BattleNetworkPlayer?.getParameters?.().moveSpeed;
  const statScale=(Number.isFinite(ms)&&ms>0?ms:BASE_MOVE_SPEED)/BASE_MOVE_SPEED;
  const phaseScale=running?SPEED_SCALE:WALK_PHASE_SCALE;
  const dirSpeed=(running?DIR_SPEED:DIR_SPEED_WALK)[dirIndex(s.dx,s.dy)];
  s.phase+=moved*dirSpeed*phaseScale*statScale/STRIDE_PX;
 }
 render(moving,running);updateNear();
}
function showToast(text){
 toast.textContent=text;toast.classList.add('show');
 clearTimeout(s.toastTimer);s.toastTimer=setTimeout(()=>toast.classList.remove('show'),2200);
}
function missionOverlay(){return document.getElementById('missionSelectOverlay')}
function waveStatus(){return window.BattleNetworkWave?.getSnapshot?.().status}
function open(fromMissionSelect=false,position=null){
 if(s.open)return;
 if(position&&Number.isFinite(position.x)&&Number.isFinite(position.y)){
  s.x=clamp(position.x,0,WORLD);s.y=clamp(position.y,0,WORLD);
 }
 // バトル側は既存の遷移用APIで一時停止する（弾消去を伴う。正式導線は未確定）
 if(window.BattleNetworkPlayer?.pauseForWaveTransition?.()===false)return;
 s.open=true;s.fromMissionSelect=fromMissionSelect;s.ix=s.iy=0;keys.clear();setBHeld(false);
 // MISSION SELECT（z-index 180）はバトル地点から開く時以外、通常フィールド表示中は隠す
 const overlay=missionOverlay();if(overlay)overlay.hidden=true;
 root.classList.add('open');measure();applyActLayout();render(false,false);updateNear();
 s.last=performance.now();s.raf=requestAnimationFrame(tick);
}
function close(startMission=false){
 if(!s.open)return;
 const fromMissionSelect=s.fromMissionSelect;
 s.open=false;s.fromMissionSelect=false;cancelAnimationFrame(s.raf);joyReset();keys.clear();setBHeld(false);
 root.classList.remove('open');prompt.classList.remove('show');toast.classList.remove('show');
 if(startMission){
  void window.BattleNetworkWave?.startMission1?.();
  return;
 }
 // ミッション未開始・クリア状態ではバトルを再開しない。MISSION SELECTは起動時・復帰時に出さない
 const status=waveStatus();
 if(status==='MISSION_SELECT'||status==='MISSION_CLEAR'){
  const overlay=missionOverlay();if(overlay)overlay.hidden=true;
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
function openMissionSelect(){
 const overlay=missionOverlay();
 if(!overlay){showToast('ミッション選択を開けません');return}
 s.missionSelectOpen=true;overlay.hidden=false;
}
function closeMissionSelect(){
 s.missionSelectOpen=false;
 const overlay=missionOverlay();if(overlay)overlay.hidden=true;
}
function closeToBattle(){
 // MISSION SELECTでミッションを選んだ時: 通常フィールドを閉じ、開始処理はwave-system側に任せる
 s.open=false;s.missionSelectOpen=false;cancelAnimationFrame(s.raf);joyReset();keys.clear();setBHeld(false);
 root.classList.remove('open');prompt.classList.remove('show');toast.classList.remove('show');
 const overlay=missionOverlay();if(overlay)overlay.hidden=true;
}
promptBtn.addEventListener('pointerdown',e=>{e.preventDefault();
 if(!s.near)return;
 if(s.near.id==='gate')openMissionSelect();
 else if(s.near.id==='save'){
  if(!window.BattleNetworkStartScreen?.openSaveMenu)showToast('セーブ画面を開けません');
  else void window.BattleNetworkStartScreen.openSaveMenu();
 }
 else showToast(s.near.toast)});
// MISSION SELECTは通常フィールドのバトル地点から開く。キャンセルで通常フィールドへ戻る。
// ミッションクリア・中断後は通常フィールドへ戻す（起動時にMISSION SELECTは出さない）
(function hookMissionSelect(){
 let tries=0;
 const timer=setInterval(()=>{
  const overlay=missionOverlay();
  if(overlay){
   clearInterval(timer);
   const panel=overlay.querySelector('.missionSelectPanel');
   if(panel&&!overlay.querySelector('.missionSelectCancel')){
    const cancel=document.createElement('button');
    cancel.type='button';cancel.className='missionSelectCancel';cancel.textContent='もどる';
    cancel.style.cssText='margin-top:12px;min-height:38px;padding:0 22px;border:1px solid rgba(140,236,255,.7);border-radius:8px;background:rgba(5,24,34,.85);color:#eafaff;font-weight:900;position:relative;z-index:1';
    cancel.addEventListener('click',()=>closeMissionSelect());
    panel.appendChild(cancel);
   }
   overlay.addEventListener('click',e=>{
    if(e.target.closest?.('#missionSelectMission1')&&s.open)closeToBattle();
   },true);
   document.getElementById('missionClearReturn')?.addEventListener('click',e=>{
    e.preventDefault();e.stopPropagation();
    window.BattleNetworkWave?.returnToMissionSelect?.();
    open(false);
   },true);
   document.getElementById('missionAbortConfirm')?.addEventListener('click',()=>{
    setTimeout(()=>{if(!s.open)open(false)},0);
   });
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
// MISSION SELECTが再表示された場合も、バトル地点から開いた時以外は隠し直す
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
     if(s.open&&!s.missionSelectOpen&&!overlay.hidden)overlay.hidden=true;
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
window.BattleNetworkHomeField=Object.freeze({open:()=>open(false),openAt:position=>open(false,position),close:()=>close(false),isOpen:()=>s.open,getPosition:()=>Object.freeze({x:s.x,y:s.y})});
})();
