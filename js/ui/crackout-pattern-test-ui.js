(()=>{
  const FIELD=window.BattleNetworkField;
  const VIEW=window.BattleNetworkFieldView;
  const PLAYER=window.BattleNetworkPlayer;
  const ENEMY=window.BattleNetworkEnemy;
  const COMBAT_RANGE=window.BattleNetworkCombatRange;
  const scene=document.getElementById('scene');
  const aButton=document.getElementById('A');
  const queue=document.getElementById('queue');
  if(!FIELD||!VIEW||!PLAYER||!ENEMY||!COMBAT_RANGE||!scene||!aButton||!queue)return;

  const PX=VIEW.PROJECTION_X,PY=VIEW.PROJECTION_Y;
  const WORLD=VIEW.WORLD_SIZE;
  const TILE=VIEW.TILE_SIZE;
  const SW=VIEW.SCENE_WIDTH;
  let lastTileKey='';
  let triggerWatchId=0;
  let previewFrame=null;

  const previewSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const previewPath=document.createElementNS('http://www.w3.org/2000/svg','path');
  const w=TILE*PX*2,h=TILE*PY*2;
  previewSvg.dataset.testOnly='crackout-target-tile';
  previewSvg.setAttribute('viewBox',`0 0 ${w} ${h}`);
  previewSvg.style.cssText=`position:absolute;width:${w}px;height:${h}px;left:0;top:0;z-index:17;pointer-events:none;opacity:0;will-change:transform,opacity;contain:layout paint style;`;
  previewPath.setAttribute('d',`M ${w/2} 0 L ${w} ${h/2} L ${w/2} ${h} L 0 ${h/2} Z`);
  previewPath.setAttribute('fill','rgba(65,220,255,.16)');
  previewPath.setAttribute('stroke','rgba(143,242,255,.98)');
  previewPath.setAttribute('stroke-width','5');
  previewSvg.appendChild(previewPath);
  scene.appendChild(previewSvg);

  function normalizeDirection(direction){
    const x=Number(direction?.x)||0,y=Number(direction?.y)||0;
    const length=Math.hypot(x,y)||1;
    return{x:x/length,y:y/length};
  }
  function getTarget(){
    const position=PLAYER.getPosition();
    const d=normalizeDirection(PLAYER.getFacing());
    const x=position.x+d.x*TILE,y=position.y+d.y*TILE;
    if(x<0||x>=WORLD||y<0||y>=WORLD)return null;
    return FIELD.getTileAtWorld(x,y);
  }
  function project(x,y){return{x:(x-y)*PX+SW/2,y:(x+y)*PY}}
  function firstQueuedName(){return queue.querySelector('.q:not(.empty)')?.textContent?.trim()||''}
  function isCrackOutHeld(){return firstQueuedName()==='クラックアウト'}
  function placePreview(tile,active=false){
    if(!tile||!isCrackOutHeld()){
      previewSvg.style.opacity='0';
      lastTileKey='';
      return;
    }
    const key=`${tile.row}:${tile.col}`;
    if(key!==lastTileKey){
      const center=FIELD.tileToWorldCenter(tile.row,tile.col);
      const p=project(center.x,center.y);
      previewSvg.style.transform=`translate(${p.x-w/2}px,${p.y-h/2}px)`;
      lastTileKey=key;
    }
    previewPath.setAttribute('fill',active?'rgba(255,97,72,.22)':'rgba(65,220,255,.16)');
    previewPath.setAttribute('stroke',active?'rgba(255,221,121,.98)':'rgba(143,242,255,.98)');
    previewSvg.style.opacity='1';
  }
  function updatePreview(){placePreview(isCrackOutHeld()?getTarget():null,false)}
  function runPreviewFrame(){
    previewFrame=null;
    if(!isCrackOutHeld()){updatePreview();return}
    updatePreview();
    previewFrame=requestAnimationFrame(runPreviewFrame);
  }
  function syncPreviewTracking(){
    if(isCrackOutHeld()){
      if(previewFrame===null)previewFrame=requestAnimationFrame(runPreviewFrame);
    }else{
      if(previewFrame!==null){cancelAnimationFrame(previewFrame);previewFrame=null}
      updatePreview();
    }
  }
  function tileKey(tile){return `${tile.row}:${tile.col}`}

  // 地形の見た目は field-grid-renderer.js が terrainchange を受けて描画する。
  function isOccupiedByEnemy(tile){
    return ENEMY.getActiveEnemies().some(enemy=>{
      const enemyTile=FIELD.getTileAtWorld(enemy.x,enemy.y);
      return enemyTile?.row===tile.row&&enemyTile?.col===tile.col;
    });
  }

  function applyCrackOut(tile){
    if(!tile)return Object.freeze({applied:false,reason:'NO_TARGET',terrain:null});
    const current=tile.currentTerrain;
    if(current===FIELD.TERRAIN.HOLE){return Object.freeze({applied:false,reason:'ALREADY_HOLE',terrain:current})}
    const next=current===FIELD.TERRAIN.CRACKED?FIELD.TERRAIN.HOLE:(isOccupiedByEnemy(tile)?FIELD.TERRAIN.CRACKED:FIELD.TERRAIN.HOLE);
    const changed=FIELD.setTerrain(tile.row,tile.col,next);
    return Object.freeze({applied:true,reason:null,terrain:next});
  }

  function watchForCrackOutUse(tile,startToken,watchId,startTime){
    if(watchId!==triggerWatchId)return;
    const context=COMBAT_RANGE.getLastAttackContext?.();
    const token=context?.shotToken??null;
    if(token!==null&&token!==startToken){
      if(context?.sourceId==='CHIP_EXE4_S106'){
        placePreview(tile,true);
        applyCrackOut(tile);
        syncPreviewTracking();
      }
      return;
    }
    if(performance.now()-startTime>=700)return;
    requestAnimationFrame(()=>watchForCrackOutUse(tile,startToken,watchId,startTime));
  }

  aButton.addEventListener('pointerdown',()=>{
    if(!isCrackOutHeld())return;
    const tile=getTarget();
    if(!tile)return;
    const startToken=COMBAT_RANGE.getLastAttackContext?.()?.shotToken??null;
    const watchId=++triggerWatchId;
    requestAnimationFrame(()=>watchForCrackOutUse(tile,startToken,watchId,performance.now()));
  },{capture:true});

  const queueObserver=new MutationObserver(syncPreviewTracking);
  queueObserver.observe(queue,{childList:true,subtree:true,characterData:true});

  window.BattleNetworkCrackOut=Object.freeze({
    getTargetTile:()=>getTarget(),
    applyToTile:(row,col)=>applyCrackOut(FIELD.getTile(row,col)),
    isOccupiedByEnemy:(row,col)=>{const tile=FIELD.getTile(row,col);return !!tile&&isOccupiedByEnemy(tile)}
  });
  window.BattleNetworkCrackOutPatternTest=Object.freeze({getPattern:()=> 'D',getTargetTile:()=>getTarget()});
  syncPreviewTracking();
})();
