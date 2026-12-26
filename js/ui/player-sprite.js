(()=>{ // ネクシア16方向スプライト（動画生成方式）: 向きは22.5度刻み、走行フレームは移動距離に同期
const player=document.getElementById('player');if(!player)return;
const CELL_W=108,CELL_H=136,FRAMES=16,DIRS=16,STRIDE_PX=22;
// ステータス連動: 移動スピード(moveSpeed)の基準値。脚の回転速度に(moveSpeed/基準値)を乗じ、
// 移動スピードのステータスが上がるほど距離同期分に加えて脚自体も速く回る仕様（2026-12-26ユーザー決定）
const BASE_MOVE_SPEED=300;
// 方向別速度係数（方向インデックス順、0=右・4=下・8=左・12=上）。画面移動速度が速い真横ほど係数を下げ、
// 脚先端の見た目速度（振り幅×回転速度）を全方向で揃える。真横・斜め上・真北は振り幅が大きく係数を下げる。
// 真南は脚が手前に動くため2D計測では小さく出るが、係数上限1.5で頭打ち（実測2026-12-26）。
// 上方向（インデックス10〜14）は実機で速く見えたため追加で約0.82〜0.9倍（2026-12-26）
const DIR_SPEED=[0.36,0.59,0.86,1.08,1.5,1.04,0.85,0.58,0.36,0.57,0.57,1.0,0.75,0.99,0.57,0.57];
// テスト用: 表示サイズ倍率（判定・HitBoxには影響しない）。正式化時にUIごと外す
const SIZE_KEY='bn-nexia-sprite-scale-v2';
let scale=parseFloat(localStorage.getItem(SIZE_KEY));
if(!(scale>=0.8&&scale<=2.0))scale=1.6;
// テスト用: 走行アニメーション速度倍率（方向別係数の相対関係は維持）。正式化時にUIごと外す
const SPEED_KEY='bn-nexia-run-speed-v2';
let speedScale=parseFloat(localStorage.getItem(SPEED_KEY));
if(!(speedScale>=0.5&&speedScale<=4.0))speedScale=3.0; // 正式値3.0倍（2026-12-26ユーザー決定）
let lastPos=null,phase=0,lastKey='',curDir=null,lastMoving=null,lastDir=0,lastFrame=0;
function applyScale(){
 player.style.width=(CELL_W*scale)+'px';
 player.style.height=(CELL_H*scale)+'px';
 // game.jsのtranslateは108×136前提（足元中央アンカー）なのでmarginで補正
 player.style.marginLeft=(-(CELL_W*scale-CELL_W)/2)+'px';
 player.style.marginTop=(-(CELL_H*scale-CELL_H))+'px';
 player.style.backgroundSize=lastMoving
  ?(CELL_W*FRAMES*scale)+'px '+(CELL_H*DIRS*scale)+'px'
  :(CELL_W*DIRS*scale)+'px '+(CELL_H*scale)+'px';
 player.style.backgroundPosition=lastMoving
  ?`${-lastFrame*CELL_W*scale}px ${-lastDir*CELL_H*scale}px`
  :`${-lastDir*CELL_W*scale}px 0px`;
}
function dirIndex(dx,dy){const a=Math.atan2((dx+dy)*.36,(dx-dy)*.72)*180/Math.PI;
 if(curDir!==null){let d=a-curDir*22.5;d=((d%360)+540)%360-180;if(Math.abs(d)<=16)return curDir}
 curDir=((Math.round(a/22.5)%DIRS)+DIRS)%DIRS;return curDir}
function tick(){requestAnimationFrame(tick);
 const api=window.BattleNetworkPlayer;if(!api||!api.getPosition||!api.getFacing)return;
 const pos=api.getPosition(),face=api.getFacing();
 let moved=0;
 if(lastPos){const wx=pos.x-lastPos.x,wy=pos.y-lastPos.y;
  // フレーム進行は画面座標の移動距離基準（ワールド基準だと投影で方向により脚の速さがばらつく）
  moved=Math.hypot((wx-wy)*.72,(wx+wy)*.36)}
 lastPos={x:pos.x,y:pos.y};
 const moving=moved>0.01;
 const dir=dirIndex(face.x,face.y);
 // 位相はフレーム単位で累積（方向別係数を掛けても方向切替時にフレームが跳ばない）
 if(moving){const ms=api.getParameters?api.getParameters().moveSpeed:BASE_MOVE_SPEED;
  const statScale=(Number.isFinite(ms)&&ms>0?ms:BASE_MOVE_SPEED)/BASE_MOVE_SPEED;
  phase+=moved*DIR_SPEED[dir]*speedScale*statScale/STRIDE_PX}
 const frame=moving?Math.floor(phase)%FRAMES:0;
 const key=(moving?'run':'idle')+':'+dir+':'+frame;
 if(key===lastKey)return;lastKey=key;
 lastMoving=moving;lastDir=dir;lastFrame=frame;
 player.classList.add('nexiaSprite');
 player.classList.toggle('nexiaRunning',moving);
 applyScale();
}
// テスト用サイズ・速さスライダーUI（正式化時にこのブロックごと削除）
const ui=document.createElement('div');
ui.style.cssText='position:fixed;left:8px;top:96px;z-index:9999;display:flex;flex-direction:column;gap:4px;'
 +'background:rgba(0,20,30,.55);color:#cfefff;font:12px sans-serif;padding:4px 8px;border-radius:8px;touch-action:none';
function sliderRow(text,min,max,initial,onInput){
 const row=document.createElement('div');
 row.style.cssText='display:flex;align-items:center;gap:6px';
 const label=document.createElement('span');label.textContent=text;
 const slider=document.createElement('input');
 slider.type='range';slider.min=String(min);slider.max=String(max);slider.step='0.05';slider.value=String(initial);
 slider.style.width='110px';
 const value=document.createElement('span');value.textContent=initial.toFixed(2)+'x';
 slider.addEventListener('input',()=>{
  const v=parseFloat(slider.value);
  value.textContent=v.toFixed(2)+'x';
  onInput(v);
 });
 row.append(label,slider,value);
 return row;
}
ui.append(
 sliderRow('サイズ',0.8,2.0,scale,v=>{
  scale=v;
  localStorage.setItem(SIZE_KEY,String(scale));
  applyScale();
 }),
 sliderRow('速さ',0.5,4.0,speedScale,v=>{
  speedScale=v;
  localStorage.setItem(SPEED_KEY,String(speedScale));
 })
);
['touchstart','touchmove','touchend','mousedown','mousemove','mouseup','pointerdown','pointermove','pointerup']
 .forEach(t=>ui.addEventListener(t,e=>e.stopPropagation(),{passive:true}));
document.body.appendChild(ui);
applyScale();
requestAnimationFrame(tick);
})();
