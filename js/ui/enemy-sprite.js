(()=>{ // メットール移動・攻撃・被弾モーション（2026-12-30組み込み、仮仕様）
  // シート: 横8列×縦3行（行0=歩行8、行1=攻撃8、行2=被弾4+中立）。反転は内側レイヤーのscaleX(-1)（enemy-sprite.css）。
  // 優先順位: 被弾 > 攻撃 > 歩行 > 中立。麻痺中は現フレーム静止。撃破時は既存FXに任せる。
  const ENEMY=window.BattleNetworkEnemy,VIEW=window.BattleNetworkFieldView;
  if(!ENEMY||!VIEW)return;
  const COLS=8,ROWS=3;
  const ROW={WALK:0,ATTACK:1,HIT:2};
  const NEUTRAL={row:2,col:4};
  // 歩行は移動距離連動（ネクシアplayer-sprite.js方式）。速度95world/sで1周期約0.8秒目安の仮値、実機調整対象
  const STRIDE_PX=8,MOVE_EPS=0.02;
  // 被弾4フレーム約260ms（見た目のみ、硬直・攻撃中断は追加しない仮仕様）
  const HIT_MS=260;
  const states=new Map();
  function stateFor(id){
    let s=states.get(id);
    if(!s){s={x:null,y:null,hp:null,phase:0,hitAt:-Infinity,lastKey:''};states.set(id,s)}
    return s;
  }
  function attackFrame(atk,now){
    if(!atk)return null;
    if(atk.phase==='TELEGRAPH'){
      const total=Math.max(1,atk.fireAt-atk.startedAt),t=(now-atk.startedAt)/total;
      if(t<0.18)return 0;          // 中立
      if(t<0.42)return 1;          // 構え（沈む）
      if(t<0.68)return 2;          // 振りかぶり途中
      return 3;                    // 頂点保持（フルシンクロ窓含む）
    }
    if(atk.phase==='PROJECTILE'){
      const sinceFire=now-atk.firedAt;
      if(sinceFire<45)return 4;    // 叩きつけ途中
      if(sinceFire<125)return 5;   // 着地（両拳地面）
      return 6;                    // 起き上がり途中（弾飛行中）
    }
    if(atk.phase==='RECOVERY'){
      const total=Math.max(1,atk.recoveryUntil-atk.recoveryStartedAt),t=(now-atk.recoveryStartedAt)/total;
      return t<0.5?6:7;           // 起き上がり途中→中立へ
    }
    return null;
  }
  function tick(now){
    requestAnimationFrame(tick);
    const enemies=ENEMY.getEnemies();
    const els=[...document.querySelectorAll('.enemyPrototype:not([data-enemy-delete-clone])')];
    const seen=new Set();
    enemies.forEach((enemy,index)=>{
      const el=els[index];if(!el)return;
      const layer=el.querySelector(':scope > .mettaurSpriteLayer');if(!layer)return;
      seen.add(enemy.id);
      const s=stateFor(enemy.id);
      // 被弾検知: HP減少で発火（バスター・チップ・地形すべてapplyDamage経由）。撃破時は発火しない
      if(s.hp!==null&&enemy.hp!==null&&enemy.hp<s.hp&&!enemy.isDefeated)s.hitAt=now;
      s.hp=enemy.hp;
      // 移動量（画面座標）で歩行位相を進める
      let moved=0;
      if(s.x!==null){const d=VIEW.projectDelta(enemy.x-s.x,enemy.y-s.y);moved=Math.hypot(d.x,d.y)}
      s.x=enemy.x;s.y=enemy.y;
      if(enemy.isDefeated||el.classList.contains('statusParalyzed'))return; // 静止（麻痺・撃破）
      if(moved>MOVE_EPS)s.phase+=moved/STRIDE_PX;
      const atk=window.BattleNetworkEnemy1Shockwave?.getAttackState?.(enemy.id)||null;
      // 攻撃中は攻撃方向の画面X符号で向きを確定（移動停止中もプレイヤー方向を向く）
      if(atk&&atk.phase!=='IDLE'&&Number.isFinite(atk.screenDx)){
        if(atk.screenDx>0.5)el.classList.add('mettaurFlip');
        else if(atk.screenDx<-0.5)el.classList.remove('mettaurFlip');
      }
      let row,col;
      const hitElapsed=now-s.hitAt;
      const atkCol=attackFrame(atk,now);
      if(hitElapsed<HIT_MS){row=ROW.HIT;col=Math.min(3,Math.floor(hitElapsed/HIT_MS*4))}
      else if(atkCol!==null){row=ROW.ATTACK;col=atkCol}
      else if(moved>MOVE_EPS){row=ROW.WALK;col=Math.floor(s.phase)%COLS}
      else{row=NEUTRAL.row;col=NEUTRAL.col}
      const key=row+':'+col;
      if(key===s.lastKey)return;
      s.lastKey=key;
      layer.style.backgroundPosition=`${col/(COLS-1)*100}% ${row/(ROWS-1)*100}%`;
    });
    for(const id of [...states.keys()])if(!seen.has(id))states.delete(id);
  }
  requestAnimationFrame(tick);
})();
