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

  // 2026-12-27: 単色楕円から、白い芯＋色面＋尾のグラデーションへ改修。
  // 性能規約により連射系（vulcan/spread）に box-shadow/filter は付けない。
  const orb=(core,mid,edge)=>`radial-gradient(ellipse 40% 60% at 76% 50%,#fff 0 24%,${core} 46%,transparent 70%),radial-gradient(ellipse at 56% 50%,${core} 0 30%,${mid} 60%,${edge} 88%,transparent 100%),linear-gradient(90deg,transparent 0 6%,${edge} 42%,transparent 78%)`;
  const config=Object.freeze({
    normal:Object.freeze({width:34,height:16,border:'0',background:orb('#c9f6ff','#3fc9ff','rgba(20,120,255,.85)'),boxShadow:'0 0 8px rgba(70,205,255,.7)'}),
    charged:Object.freeze({width:58,height:28,border:'0',background:orb('#ffe9c9','#ff7a3c','rgba(230,30,30,.9)'),boxShadow:'0 0 14px rgba(255,80,50,.8)'}),
    vulcan:Object.freeze({width:36,height:16,border:'0',background:orb('#fffbe0','#ffe14d','rgba(255,160,30,.85)')}),
    darkVulcan:Object.freeze({width:40,height:19,border:'0',background:orb('#f3dcff','#a04fe0','rgba(60,10,110,.95)'),boxShadow:'0 0 8px rgba(170,90,240,.75)'}),
    spread:Object.freeze({width:42,height:19,border:'0',background:orb('#eaffff','#6fe3ff','rgba(30,160,255,.85)')})
  });
  const LEGACY_TRANSLATE_X=9;
  const LEGACY_TRANSLATE_Y=34;
  const FLOOR_CLEARANCE=20;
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
    el.style.cssText=`position:absolute;width:${cfg.width}px;height:${cfg.height}px;border-radius:50%;background:${cfg.background};border:${cfg.border};pointer-events:none;transform-origin:center;will-change:transform,opacity;contain:layout paint style;box-shadow:${cfg.boxShadow||'none'};filter:none;opacity:0;`;
    el.style.marginLeft=`${LEGACY_TRANSLATE_X-cfg.width/2}px`;
    el.style.marginTop=`${LEGACY_TRANSLATE_Y-cfg.height-FLOOR_CLEARANCE}px`;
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
