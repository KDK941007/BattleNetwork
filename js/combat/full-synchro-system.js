(()=>{
  const HUD=window.BattleNetworkPlayerHud;
  const MASTER=window.BattleNetworkMaster;
  const PLAYER_EL=document.getElementById('player');
  const SCENE=PLAYER_EL?.parentElement||null;
  if(!HUD||!MASTER||!PLAYER_EL||!SCENE)throw new Error('BattleNetworkFullSynchro: required dependency is missing.');

  const RESET_VALUE=153;
  const ringBack=document.createElement('div');
  const ringFront=document.createElement('div');
  ringBack.className='fullSynchroRingLayer back';
  ringFront.className='fullSynchroRingLayer front';
  ringBack.setAttribute('aria-hidden','true');
  ringFront.setAttribute('aria-hidden','true');
  SCENE.appendChild(ringBack);
  SCENE.appendChild(ringFront);

  let destroyed=false;
  let frameId=0;
  let lastTransform='';
  let lastDepth=null;
  let lastWidth=0;
  let lastHeight=0;
  let resizeObserver=null;

  function isEvilActive(){
    return window.BattleNetworkEvil?.isActive?.()===true||HUD.getKokoroState?.()==='EVIL';
  }

  function isActive(){
    if(isEvilActive())return false;
    return HUD.getKokoroValue?.()===255||HUD.getKokoroState?.()==='FULL_SYNCHRO';
  }

  function isAttackChip(chip){
    const power=Number(chip?.power);
    return Number.isFinite(power)&&power>0;
  }

  function isDarkChip(chip){
    const chipId=chip?.chipId??chip?.sourceId??null;
    if(!chipId)return false;
    return MASTER.getChipSpecialTypes?.(chipId)?.some(row=>row?.specialTypeId==='DARK')===true;
  }

  function applyToChip(chip){
    const beforePower=Number(chip?.power);
    if(!isActive()||!isAttackChip(chip)){
      return Object.freeze({chip,applied:false,reason:isActive()?'NO_ATTACK_POWER':'NOT_ACTIVE',beforePower:Number.isFinite(beforePower)?beforePower:null,afterPower:Number.isFinite(beforePower)?beforePower:null,resetValue:null});
    }
    if(isDarkChip(chip)){
      return Object.freeze({chip,applied:false,reason:'DARK_CHIP',beforePower,afterPower:beforePower,resetValue:null});
    }
    const afterPower=beforePower*2;
    const powered=Object.freeze({...chip,power:afterPower,fullSynchroApplied:true,fullSynchroBasePower:beforePower});
    HUD.setKokoroValue(RESET_VALUE);
    return Object.freeze({chip:powered,applied:true,reason:null,beforePower,afterPower,resetValue:RESET_VALUE});
  }

  function isCounterWindowActive(enemyId){
    const snapshot=window.BattleNetworkEnemyAI?.getBehaviorSnapshot?.(enemyId,'ATTACK');
    return snapshot?.fullSyncActive===true;
  }

  function triggerCounter(context={}){
    if(context.sourceType!=='CHIP'){
      return Object.freeze({applied:false,reason:'NOT_ATTACK_CHIP',before:HUD.getKokoroValue(),after:HUD.getKokoroValue()});
    }
    const state=HUD.getKokoroState?.();
    if(isEvilActive()||context.blockedByAnger===true||state==='ANGRY'||window.BattleNetworkSoulUnison?.isActive?.()===true){
      return Object.freeze({applied:false,reason:'EMOTION_PRIORITY',before:HUD.getKokoroValue(),after:HUD.getKokoroValue()});
    }
    const before=HUD.getKokoroValue();
    const after=HUD.setKokoroValue(255);
    return Object.freeze({applied:true,reason:null,before,after,enemyId:context.enemyId??null,sourceId:context.sourceId??null});
  }

  function applyRingSize(width,height){
    const nextWidth=Number(width);
    const nextHeight=Number(height);
    if(!Number.isFinite(nextWidth)||!Number.isFinite(nextHeight)||nextWidth<=0||nextHeight<=0)return;
    if(nextWidth===lastWidth&&nextHeight===lastHeight)return;
    lastWidth=nextWidth;
    lastHeight=nextHeight;
    // リング層はプレイヤー要素と同寸・同マージンで重ね、同じtransformで中心を一致させる。
    // 旧実装は層を2倍寸法にしてmarginを要素幅の半分だけ引いていたため、中心が右へ32.4pxずれていた
    for(const ring of [ringBack,ringFront]){
      ring.style.width=`${nextWidth}px`;
      ring.style.height=`${nextHeight}px`;
      ring.style.marginLeft=PLAYER_EL.style.marginLeft||'0px';
      ring.style.marginTop=PLAYER_EL.style.marginTop||'0px';
    }
  }

  function syncInitialRingSize(){
    applyRingSize(PLAYER_EL.offsetWidth,PLAYER_EL.offsetHeight);
  }

  function observeRingSize(){
    if(typeof ResizeObserver!=='function')return;
    resizeObserver=new ResizeObserver(entries=>{
      const entry=entries[0];
      if(!entry)return;
      const borderBox=entry.borderBoxSize;
      const box=Array.isArray(borderBox)?borderBox[0]:borderBox;
      const width=Number(box?.inlineSize)||PLAYER_EL.offsetWidth;
      const height=Number(box?.blockSize)||PLAYER_EL.offsetHeight;
      applyRingSize(width,height);
    });
    resizeObserver.observe(PLAYER_EL);
  }

  function syncDepth(){
    const position=window.BattleNetworkPlayer?.getPosition?.();
    const depth=position?window.BattleNetworkEnemy?.getDepthZAtWorld?.(position.x,position.y):null;
    if(!Number.isFinite(depth)||depth===lastDepth)return;
    lastDepth=depth;
    const playerDepth=depth+1;
    PLAYER_EL.style.zIndex=String(playerDepth);
    ringBack.style.zIndex=String(playerDepth-1);
    ringFront.style.zIndex=String(playerDepth+1);
  }

  function syncRingTransform(){
    const transform=PLAYER_EL.style.transform||'';
    if(transform!==lastTransform){
      lastTransform=transform;
      ringBack.style.transform=transform;
      ringFront.style.transform=transform;
    }
    syncDepth();
    if(!destroyed)frameId=requestAnimationFrame(syncRingTransform);
  }

  function syncVisual(snapshot=HUD.getKokoroSnapshot?.()){
    const active=snapshot?.state==='FULL_SYNCHRO'&&!isEvilActive();
    PLAYER_EL.classList.toggle('fullSynchro',active);
    ringBack.classList.toggle('active',active);
    ringFront.classList.toggle('active',active);
  }

  // 仮UI: リングサイズを実機で調整するスライダー。正式値決定後に定数固定して削除する
  const RING_SCALE_KEY='battleNetworkFullSynchroRingScaleTemp';
  const ringSizeControl=document.createElement('div');
  ringSizeControl.className='fullSynchroRingSizeControl';
  ringSizeControl.innerHTML='<span>リングサイズ</span><input type="range" min="30" max="120" step="1" aria-label="フルシンクロのリングサイズ"><span class="value"></span>';
  const ringSizeSlider=ringSizeControl.querySelector('input');
  const ringSizeValue=ringSizeControl.querySelector('.value');
  function applyRingScale(scale){
    const next=Math.min(1.2,Math.max(.3,Number(scale)||.7));
    document.documentElement.style.setProperty('--full-synchro-ring-scale',String(next));
    ringSizeSlider.value=String(Math.round(next*100));
    ringSizeValue.textContent=next.toFixed(2);
    return next;
  }
  let savedRingScale=null;
  try{savedRingScale=localStorage.getItem(RING_SCALE_KEY)}catch(error){}
  applyRingScale(savedRingScale===null?.7:Number(savedRingScale));
  ringSizeSlider.addEventListener('input',()=>{
    const next=applyRingScale(Number(ringSizeSlider.value)/100);
    try{localStorage.setItem(RING_SCALE_KEY,String(next))}catch(error){}
  });
  (SCENE.parentElement||SCENE).appendChild(ringSizeControl);

  const unsubscribe=typeof HUD.subscribeKokoro==='function'?HUD.subscribeKokoro(syncVisual):null;
  syncInitialRingSize();
  observeRingSize();
  syncVisual();
  syncRingTransform();

  window.BattleNetworkFullSynchro=Object.freeze({
    RESET_VALUE,
    isActive,
    isAttackChip,
    isDarkChip,
    applyToChip,
    isCounterWindowActive,
    triggerCounter,
    destroy(){
      destroyed=true;
      if(frameId)cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      if(typeof unsubscribe==='function')unsubscribe();
      PLAYER_EL.classList.remove('fullSynchro');
      ringBack.remove();
      ringFront.remove();
      ringSizeControl.remove();
    }
  });
})();