(()=>{
  // 特殊マスの床効果（2026-12-27 実装）。マグマ以外は仮値であり正式仕様ではない。
  // 判定は所属マス（足元中央点）基準。ダメージはプレイヤー・敵の両方に適用し、
  // 移動速度倍率と氷の滑りは現状プレイヤーのみに適用する（敵移動への適用は未接続）。
  const FIELD=window.BattleNetworkField;
  if(!FIELD)return;
  const T=FIELD.TERRAIN;

  const EFFECTS=Object.freeze({
    [T.NORMAL]:Object.freeze({speedMultiplier:1}),
    // 仮値: 1.0秒ごとに2ダメージ
    [T.POISON]:Object.freeze({speedMultiplier:1,damage:2,damageIntervalSeconds:1.0}),
    // ユーザー確定仕様（2026-12-27、原作準拠）: 乗ると50ダメージを受け、そのマスは
    // ノーマルパネルになる（一度きり）。属性弱点等は未実装
    [T.MAGMA]:Object.freeze({speedMultiplier:1,damage:50,consumeToTerrain:T.NORMAL}),
    // 穴は侵入不可（既存の移動衝突・trackOccupant が担当）。復活ありは field-grid の
    // 復活タイマー（仮値10秒、残り2秒で点滅）で通常マスへ戻る
    [T.HOLE]:Object.freeze({speedMultiplier:1}),
    // ひび割れは乗って離れると穴（復活あり）になる（field-grid trackOccupant が担当）
    [T.CRACKED]:Object.freeze({speedMultiplier:1}),
    // 氷: 速度倍率は等倍だが加減速が鈍く滑る（慣性）。仮値: 応答率2.2/秒
    [T.ICE]:Object.freeze({speedMultiplier:1,slippery:true,accelRatePerSecond:2.2}),
    // 草: 仮仕様として移動への影響なし。炎系被ダメージ増加は未接続（記録のみ）
    [T.GRASS]:Object.freeze({speedMultiplier:1}),
    // 水: 仮値 移動速度0.55倍
    [T.WATER]:Object.freeze({speedMultiplier:0.55}),
    // 砂: 仮値 移動速度0.75倍（水より軽い低下）
    [T.SAND]:Object.freeze({speedMultiplier:0.75})
  });
  // 氷以外の通常応答率（ほぼ即時）。氷から出た直後の滑り出し減衰にも使う
  const NORMAL_ACCEL_RATE_PER_SECOND=25;

  function effectOf(terrain){return EFFECTS[terrain]||EFFECTS[T.NORMAL]}
  function getSpeedMultiplier(terrain){return effectOf(terrain).speedMultiplier}
  function isSlippery(terrain){return effectOf(terrain).slippery===true}
  function getAccelRatePerSecond(terrain){
    const effect=effectOf(terrain);
    return effect.slippery?effect.accelRatePerSecond:NORMAL_ACCEL_RATE_PER_SECOND;
  }

  // field-grid.js の復活タイマーと同じ「バトル時間が進んでいる」条件
  function isBattleTimeAdvancing(){
    if(document.hidden)return false;
    const wave=window.BattleNetworkWave?.getSnapshot?.();
    if(!wave||wave.status!=='ACTIVE')return false;
    if(document.getElementById('customModal')?.classList.contains('open'))return false;
    if(document.getElementById('settingsModal')?.classList.contains('open'))return false;
    if(document.getElementById('battle')?.classList.contains('editMode'))return false;
    if(window.BattleNetworkAreaSteal?.isActive?.()===true)return false;
    if(window.BattleNetworkPlayer?.isDefeated?.()===true)return false;
    // テスト設定・ウェーブクリア待ち等のプレイヤー停止中もバトル時間は進まない
    if(window.BattleNetworkPlayer?.isPaused?.()===true)return false;
    return true;
  }

  const damageTimers=new Map(); // occupantKey -> {terrain, accumulatedSeconds}

  function applyFloorDamage(occupantKey,terrain,damage){
    let result=null;
    if(occupantKey==='player'){
      // 床ダメージは無敵時間・のけぞり・ココロ変動を介さずHPへ直接適用する（仮仕様、要否は未確定）
      result=window.BattleNetworkPlayerHealth?.applyDamage?.(damage)||null;
    }else if(occupantKey.startsWith('enemy:')){
      const id=Number(occupantKey.slice('enemy:'.length));
      result=window.BattleNetworkEnemy?.applyDamage?.(id,damage)||null;
    }
    window.dispatchEvent(new CustomEvent('battlenetwork:terraindamage',{
      detail:Object.freeze({occupantKey,terrain,damage,applied:result?.ok===true||result?.applied===true})
    }));
    return result;
  }

  function updateOccupant(occupantKey,x,y,seconds){
    const tile=FIELD.getTileAtWorld(x,y);
    const terrain=tile?tile.currentTerrain:T.NORMAL;
    const effect=effectOf(terrain);
    if(!effect.damage){
      damageTimers.delete(occupantKey);
      return;
    }
    if(effect.consumeToTerrain){
      // 一度きりの床効果: ダメージを与えてそのマスを別地形へ変える。
      // ダメージ後に地形を変える。処理は同期的なので、同一フレームに
      // 同じマスへ乗っている他の占有者へ二重に発動しない
      damageTimers.delete(occupantKey);
      applyFloorDamage(occupantKey,terrain,effect.damage);
      FIELD.setTerrain(tile.row,tile.col,effect.consumeToTerrain);
      return;
    }
    let entry=damageTimers.get(occupantKey);
    if(!entry||entry.terrain!==terrain){
      entry={terrain,accumulatedSeconds:0};
      damageTimers.set(occupantKey,entry);
    }
    entry.accumulatedSeconds+=seconds;
    while(entry.accumulatedSeconds>=effect.damageIntervalSeconds){
      entry.accumulatedSeconds-=effect.damageIntervalSeconds;
      applyFloorDamage(occupantKey,terrain,effect.damage);
    }
  }

  function update(seconds,options={}){
    if(!(seconds>0))return;
    if(options.force!==true&&!isBattleTimeAdvancing())return;
    const seen=new Set();
    const playerPos=window.BattleNetworkPlayer?.getPosition?.();
    if(playerPos&&window.BattleNetworkPlayer?.isDefeated?.()!==true){
      seen.add('player');
      updateOccupant('player',playerPos.x,playerPos.y,seconds);
    }
    const enemies=window.BattleNetworkEnemy?.getActiveEnemies?.()||[];
    for(const enemy of enemies){
      const key=`enemy:${enemy.id}`;
      seen.add(key);
      updateOccupant(key,enemy.x,enemy.y,seconds);
    }
    for(const key of Array.from(damageTimers.keys())){
      if(!seen.has(key))damageTimers.delete(key);
    }
  }

  let lastTick=performance.now();
  let wasAdvancing=false;
  function tick(now){
    const advancing=isBattleTimeAdvancing();
    const elapsed=Math.max(0,(now-lastTick)/1000);
    lastTick=now;
    if(advancing&&wasAdvancing)update(Math.min(elapsed,0.05),{force:true});
    wasAdvancing=advancing;
    requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange',()=>{
    lastTick=performance.now();
    if(document.hidden)wasAdvancing=false;
  });
  requestAnimationFrame(tick);

  window.BattleNetworkTerrainEffects=Object.freeze({
    EFFECTS,
    NORMAL_ACCEL_RATE_PER_SECOND,
    getSpeedMultiplier,
    isSlippery,
    getAccelRatePerSecond,
    update,
    getDamageTimerState:()=>Object.freeze(Array.from(damageTimers.entries()).map(([key,entry])=>
      Object.freeze({occupantKey:key,terrain:entry.terrain,accumulatedSeconds:entry.accumulatedSeconds})))
  });
})();
