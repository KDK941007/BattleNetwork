(()=>{
  const battle=document.getElementById('battle');
  const scene=document.getElementById('scene');
  if(!battle||!scene)throw new Error('BattleNetworkBusterProjectile: battle/scene is not available.');

  const layer=document.createElement('div');
  layer.id='busterProjectileLayer';
  layer.style.position='absolute';
  layer.style.left='0';
  layer.style.top='0';
  layer.style.transformOrigin='0 0';
  layer.style.pointerEvents='none';
  layer.style.willChange='transform';
  layer.style.contain='layout paint style';
  layer.style.zIndex='6';
  battle.appendChild(layer);

  // 2026-12-27: バルカン等は生成イラスト素材（css/attack-effects.css の --fx-* data URI）。
  // バスター通常・チャージはユーザー指摘でアニメ風素材が不評のため、最初のグラデーション版
  // （bd1effd、白い芯＋色面＋尾）へ復帰。素材は右向きで update() の rotate で進行方向へ向ける。
  // 判定・弾速は未変更。
  const sprite=varName=>`var(${varName}) center/contain no-repeat`;
  // グラデーション多層化: 白熱芯→内側発光→外側発光→尾の光跡（主尾＋上下の細尾）。
  const orb=(core,inner,mid,edge)=>[
    `radial-gradient(ellipse 30% 46% at 80% 50%,#fff 0 22%,${core} 48%,transparent 72%)`,
    `radial-gradient(ellipse 42% 62% at 70% 50%,${core} 0 26%,${inner} 58%,transparent 82%)`,
    `radial-gradient(ellipse 58% 86% at 60% 50%,${inner} 0 30%,${mid} 62%,${edge} 88%,transparent 100%)`,
    `radial-gradient(ellipse 54% 15% at 32% 50%,${edge} 0 30%,transparent 72%)`,
    `radial-gradient(ellipse 44% 8% at 30% 34%,${mid} 0 24%,transparent 70%)`,
    `radial-gradient(ellipse 44% 8% at 30% 66%,${mid} 0 24%,transparent 70%)`
  ].join(',');
  const config=Object.freeze({
    normal:Object.freeze({width:52,height:26,border:'0',radius:'50%',background:orb('#eafcff','#8fe9ff','#2fb9ff','rgba(16,110,255,.85)'),boxShadow:'0 0 10px rgba(70,205,255,.65),0 0 22px rgba(30,140,255,.35)'}),
    charged:Object.freeze({width:84,height:44,border:'0',radius:'50%',background:orb('#fff6e0','#ffd166','#ff7a3c','rgba(225,25,25,.9)'),boxShadow:'0 0 16px rgba(255,110,50,.75),0 0 34px rgba(255,45,35,.4)'}),
    vulcan:Object.freeze({width:48,height:24,border:'0',background:sprite('--fx-bolt-vulcan')}),
    darkVulcan:Object.freeze({width:52,height:30,border:'0',background:sprite('--fx-bolt-dark')}),
    spread:Object.freeze({width:56,height:38,border:'0',background:sprite('--fx-bolt-spread')})
  });
  const LEGACY_TRANSLATE_X=9;
  const LEGACY_TRANSLATE_Y=34;
  // 発射高さ: ネクシア表示高約218px（136x1.6）の胸（上から約40%）= 地面から約130px。表示のみ、判定は未変更。
  const CHEST_HEIGHT_PX=130;
  // チャージ中オーブ: 矢印（回転する・足元位置）の疑似要素だと方向で位置が回ってしまうため、
  // 別要素としてネクシアの胸の高さ（地面からCHEST_HEIGHT_PX）へ置き、向き方向へ少し寄せる。表示のみ。
  const arrowEl=document.getElementById('arrow');
  const chargeOrb=document.createElement('div');
  chargeOrb.id='chargeOrb';
  chargeOrb.innerHTML='<div class="chargeOrbCore"></div>';
  chargeOrb.style.opacity='0';
  layer.appendChild(chargeOrb);
  function syncChargeOrb(){
    if(!arrowEl)return;
    const charging=arrowEl.classList.contains('charging');
    const ready=arrowEl.classList.contains('ready');
    if(!charging&&!ready){if(chargeOrb.style.opacity!=='0')chargeOrb.style.opacity='0';return}
    const m=/translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)\s*rotate\((-?[\d.]+)deg\)/.exec(arrowEl.style.transform||'');
    if(!m)return;
    const tx=parseFloat(m[1]),ty=parseFloat(m[2]),ang=parseFloat(m[3])*Math.PI/180;
    // 矢印translateは (pp.x, pp.y-36)。地面=ty+36、胸=地面-CHEST_HEIGHT_PX。
    const cx=tx+Math.cos(ang)*46;
    const cy=ty+36-CHEST_HEIGHT_PX+Math.sin(ang)*23;
    chargeOrb.className=ready?'ready':'charging';
    chargeOrb.style.opacity='1';
    chargeOrb.style.transform=`translate3d(${cx}px,${cy}px,0)`;
  }
  const DARK_VULCAN_ID=window.BattleNetworkDarkVulcanMaster?.CHIP_ID||'CHIP_DARK_VULCAN';
  const DARK_VULCAN_SHOTS=24;
  const vulcanPool=[];
  const darkVulcanPool=[];
  const spreadPool=[];
  let pendingDarkVulcanShots=0;
  let lastSceneTransform='';

  window.addEventListener('battlenetwork:evilchange',event=>{
    const reason=event.detail?.reason;
    const chipId=event.detail?.context?.chipId;
    if(reason==='DARK_CHIP'&&chipId===DARK_VULCAN_ID){
      pendingDarkVulcanShots=DARK_VULCAN_SHOTS;
      return;
    }
    if(reason==='WAVE_END'||reason==='WAVE_START')pendingDarkVulcanShots=0;
  });

  function syncTransform(){
    const next=scene.style.transform||'';
    if(next!==lastSceneTransform){
      layer.style.transform=next;
      lastSceneTransform=next;
    }
    syncChargeOrb();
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

  function createElement(kind,cfg){
    const el=document.createElement('div');
    el.className=`busterProjectile ${kind}`;
    el.dataset.projectileKind=kind;
    el.style.cssText=`position:absolute;width:${cfg.width}px;height:${cfg.height}px;border-radius:${cfg.radius||'0'};background:${cfg.background};border:${cfg.border};pointer-events:none;transform-origin:center;will-change:transform,opacity;contain:layout paint style;box-shadow:${cfg.boxShadow||'none'};filter:none;opacity:0;`;
    el.style.marginLeft=`${LEGACY_TRANSLATE_X-cfg.width/2}px`;
    el.style.marginTop=`${LEGACY_TRANSLATE_Y-cfg.height/2-CHEST_HEIGHT_PX}px`;
    return el;
  }

  function poolFor(kind){
    if(kind==='vulcan')return vulcanPool;
    if(kind==='darkVulcan')return darkVulcanPool;
    if(kind==='spread')return spreadPool;
    return null;
  }
  function visualKindFor(kind){
    if(kind==='vulcan'&&pendingDarkVulcanShots>0){
      pendingDarkVulcanShots--;
      return 'darkVulcan';
    }
    return kind;
  }
  function create(kind){
    const visualKind=visualKindFor(kind);
    const cfg=config[visualKind];
    if(!cfg)return null;
    const pool=poolFor(visualKind);
    let el=pool&&pool.length?pool.pop():null;
    if(!el){el=createElement(visualKind,cfg);layer.appendChild(el)}
    else if(el.parentElement!==layer)layer.appendChild(el);
    el.style.opacity='1';
    return el;
  }

  function update(el,sceneX,sceneY,angleDeg){
    if(!el||!Number.isFinite(sceneX)||!Number.isFinite(sceneY)||!Number.isFinite(angleDeg))return;
    el.style.transform=`translate3d(${sceneX-LEGACY_TRANSLATE_X}px,${sceneY-LEGACY_TRANSLATE_Y}px,0) rotate(${angleDeg}deg)`;
  }

  function remove(el){
    if(!el)return;
    const pool=poolFor(el.dataset.projectileKind);
    if(pool&&pool.length<6){
      el.style.opacity='0';
      el.style.transform='translate3d(-9999px,-9999px,0)';
      pool.push(el);
      return;
    }
    el.remove();
  }

  requestAnimationFrame(syncTransform);
  window.BattleNetworkBusterProjectile=Object.freeze({create,update,remove,refreshSize});
})();
