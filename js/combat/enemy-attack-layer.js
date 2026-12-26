(()=>{
  const battle=document.getElementById('battle');
  const scene=document.getElementById('scene');
  const FIELD=window.BattleNetworkField;
  const VIEW=window.BattleNetworkFieldView;
  if(!battle||!scene||!FIELD||!VIEW)throw new Error('BattleNetworkEnemyAttackLayer: required dependency is missing.');

  const layer=document.createElement('div');
  layer.id='enemyAttackLayer';
  layer.style.position='absolute';
  layer.style.left='0';
  layer.style.top='0';
  layer.style.transformOrigin='0 0';
  layer.style.pointerEvents='none';
  layer.style.willChange='transform';
  layer.style.contain='layout paint style';
  layer.style.zIndex='8';
  battle.appendChild(layer);

  const PX=VIEW.PROJECTION_X,PY=VIEW.PROJECTION_Y,SW=VIEW.SCENE_WIDTH;
  let lastSceneTransform='';

  const project=VIEW.project;
  function syncTransform(){
    const next=scene.style.transform||'';
    if(next!==lastSceneTransform){layer.style.transform=next;lastSceneTransform=next}
    requestAnimationFrame(syncTransform);
  }
  function applySize(width,height){
    const nextWidth=Number(width),nextHeight=Number(height);
    if(nextWidth>0)layer.style.width=`${nextWidth}px`;
    if(nextHeight>0)layer.style.height=`${nextHeight}px`;
  }
  function refreshSize(){applySize(scene.clientWidth,scene.clientHeight)}

  if(typeof ResizeObserver==='function'){
    const resizeObserver=new ResizeObserver(entries=>{
      const entry=entries[0];
      if(entry)applySize(entry.contentRect?.width,entry.contentRect?.height);
    });
    resizeObserver.observe(scene);
  }else{
    window.addEventListener('resize',refreshSize,{passive:true});
  }
  refreshSize();

  function createTelegraph(){
    const el=document.createElement('div');
    el.className='enemyTestTelegraph';
    el.style.cssText='opacity:0;position:absolute;height:6px;transform-origin:0 50%;background:linear-gradient(90deg,rgba(255,60,60,.25),rgba(255,90,70,.85) 55%,#ffd66d);border:0;border-radius:4px;box-shadow:0 0 7px rgba(255,80,60,.55);pointer-events:none;will-change:transform,opacity;contain:layout paint style;';
    layer.appendChild(el);
    return el;
  }
  function showTelegraph(el,origin,end){
    if(!el||!origin||!end)return;
    const a=project(origin.x,origin.y),b=project(end.x,end.y);
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)*180/Math.PI;
    el.style.width=`${length}px`;
    el.style.transform=`translate3d(${a.x}px,${a.y-98}px,0) rotate(${angle}deg)`;
    el.style.opacity='1';
  }
  function hideTelegraph(el){if(el)el.style.opacity='0'}

  // 2026-12-27: 生成イラスト素材（--fx-bolt-enemy、右向き）へ差し替え。
  // 進行方向は前回位置との差分から求めて回転させる（表示のみ、判定・速度は未変更）。
  const projectileState=new WeakMap();
  function createProjectile(){
    const el=document.createElement('div');
    el.className='enemyTestProjectile';
    el.style.cssText='opacity:0;position:absolute;width:46px;height:30px;border-radius:0;background:var(--fx-bolt-enemy) center/contain no-repeat;border:0;box-shadow:none;filter:none;pointer-events:none;transform-origin:center;will-change:transform,opacity;contain:layout paint style;';
    layer.appendChild(el);
    return el;
  }
  function showProjectile(el,x,y){if(!el)return;projectileState.delete(el);updateProjectile(el,x,y);el.style.opacity='1'}
  function updateProjectile(el,x,y){
    if(!el||!Number.isFinite(x)||!Number.isFinite(y))return;
    const p=project(x,y);
    let state=projectileState.get(el);
    if(!state){state={x:p.x,y:p.y,angle:0};projectileState.set(el,state)}
    const dx=p.x-state.x,dy=p.y-state.y;
    if(Math.hypot(dx,dy)>0.5)state.angle=Math.atan2(dy,dx)*180/Math.PI;
    state.x=p.x;state.y=p.y;
    el.style.transform=`translate3d(${p.x-23}px,${p.y-110}px,0) rotate(${state.angle}deg)`;
  }
  function hideProjectile(el){if(el)el.style.opacity='0'}
  function createAreaMarker(){
    const el=document.createElement('div');
    el.className='enemyTestAreaMarker';
    el.style.cssText='opacity:0;position:absolute;border-radius:50%;pointer-events:none;transform-origin:center;will-change:transform,opacity;contain:layout paint style;';
    layer.appendChild(el);
    return el;
  }
  function placeArea(el,center,radiusWorld){
    if(!el||!center||!Number.isFinite(radiusWorld))return false;
    const p=project(center.x,center.y);
    const radiusX=radiusWorld*Math.SQRT2*PX;
    const radiusY=radiusWorld*Math.SQRT2*PY;
    el.style.width=`${radiusX*2}px`;
    el.style.height=`${radiusY*2}px`;
    el.style.transform=`translate3d(${p.x-radiusX}px,${p.y-radiusY}px,0)`;
    return true;
  }
  function showAreaTelegraph(el,center,radiusWorld){
    if(!placeArea(el,center,radiusWorld))return;
    el.style.border='2px solid rgba(255,86,86,.95)';
    el.style.background='rgba(255,70,70,.20)';
    el.style.opacity='1';
  }
  function showAreaImpact(el,center,radiusWorld){
    if(!placeArea(el,center,radiusWorld))return;
    el.style.border='3px solid rgba(255,236,126,.98)';
    el.style.background='rgba(255,108,74,.62)';
    el.style.opacity='.96';
  }
  function hideArea(el){if(el)el.style.opacity='0'}

  function destroy(el){el?.remove()}

  requestAnimationFrame(syncTransform);
  window.BattleNetworkEnemyAttackLayer=Object.freeze({createTelegraph,showTelegraph,hideTelegraph,createProjectile,showProjectile,updateProjectile,hideProjectile,createAreaMarker,showAreaTelegraph,showAreaImpact,hideArea,destroy,refreshSize});
})();
