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
  // 2026-12-27: バスター通常・チャージはグラデーションの方向性を維持したまま、
  // 事前描画Canvasで4倍解像度の素材を焼き込む（多重発光・尾の流線と粒子・レンズ型の芯・
  // チャージ弾の放電と渦）。実行時は背景画像の表示のみで、filter/box-shadowは使わない。
  function makeCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
  function rng(seed){let t=seed;return()=>{t=(t*1103515245+12345)&0x7fffffff;return t/0x7fffffff}}
  function boltSprite(w,h,pal,charged,seed){
    const c=makeCanvas(w,h),x=c.getContext('2d'),u=w/52,cy=h/2,rand=rng(seed);
    x.globalCompositeOperation='lighter';
    // 外側発光（多重）
    for(const [rx,ry,a] of [[.46,.48,.16],[.36,.40,.22],[.27,.32,.30]]){
      const g=x.createRadialGradient(w*.62,cy,0,w*.62,cy,w*rx);
      g.addColorStop(0,pal.glow+a+')');g.addColorStop(1,pal.glow+'0)');
      x.fillStyle=g;x.save();x.translate(w*.62,cy);x.scale(1,ry/rx);x.translate(-w*.62,-cy);
      x.beginPath();x.arc(w*.62,cy,w*rx,0,7);x.fill();x.restore();
    }
    // 尾の流線
    for(let i=-4;i<=4;i++){
      const off=i*h*.055,len=w*(.52-Math.abs(i)*.045);
      const g=x.createLinearGradient(w*.68-len,0,w*.68,0);
      g.addColorStop(0,pal.tail+'0)');g.addColorStop(.55,pal.tail+(i===0?.55:.30)+')');g.addColorStop(1,pal.tail+'.85)');
      x.strokeStyle=g;x.lineWidth=(i===0?2.6:1.3)*u;x.lineCap='round';
      x.beginPath();x.moveTo(w*.68-len,cy+off*1.7);
      x.bezierCurveTo(w*.68-len*.55,cy+off*2.1,w*.68-len*.25,cy+off*.5,w*.68,cy+off*.35);x.stroke();
    }
    // 尾の粒子
    for(let i=0;i<(charged?90:55);i++){
      const t=Math.pow(rand(),1.4),px=w*(.66-t*.58),spread=h*.30*t+.02*h;
      const py=cy+(rand()*2-1)*spread,r=(0.5+rand()*1.5)*(1-t*.6)*u;
      x.fillStyle=pal.spark+(0.75*(1-t)+.1)+')';
      x.beginPath();x.arc(px,py,r,0,7);x.fill();
    }
    x.globalCompositeOperation='source-over';
    // 本体: 尖った尾＋丸い頭の涙型
    const body=()=>{x.beginPath();
      x.moveTo(w*.965,cy);
      x.bezierCurveTo(w*.93,cy-h*.30,w*.78,cy-h*.42,w*.60,cy-h*.36);
      x.bezierCurveTo(w*.42,cy-h*.28,w*.20,cy-h*.10,w*.045,cy);
      x.bezierCurveTo(w*.20,cy+h*.10,w*.42,cy+h*.28,w*.60,cy+h*.36);
      x.bezierCurveTo(w*.78,cy+h*.42,w*.93,cy+h*.30,w*.965,cy);x.closePath()};
    const bg=x.createLinearGradient(w*.05,0,w*.97,0);
    bg.addColorStop(0,pal.edge);bg.addColorStop(.38,pal.mid);bg.addColorStop(.68,pal.inner);bg.addColorStop(.9,pal.core);bg.addColorStop(1,'#ffffff');
    body();x.fillStyle=bg;x.fill();
    // 上下の陰影（レンズ面）
    x.save();body();x.clip();
    const vg=x.createLinearGradient(0,cy-h*.42,0,cy+h*.42);
    vg.addColorStop(0,'rgba(255,255,255,.55)');vg.addColorStop(.32,'rgba(255,255,255,0)');
    vg.addColorStop(.72,'rgba(0,0,60,0)');vg.addColorStop(1,pal.shade);
    x.fillStyle=vg;x.fillRect(0,0,w,h);
    // 芯の白熱部
    const cg=x.createRadialGradient(w*.80,cy,0,w*.80,cy,w*.20);
    cg.addColorStop(0,'rgba(255,255,255,.98)');cg.addColorStop(.45,pal.coreA+'.85)');cg.addColorStop(1,pal.coreA+'0)');
    x.fillStyle=cg;x.save();x.translate(w*.80,cy);x.scale(1,.62);x.translate(-w*.80,-cy);
    x.beginPath();x.arc(w*.80,cy,w*.20,0,7);x.fill();x.restore();
    x.restore();
    // 輪郭のリムライト
    body();x.strokeStyle=pal.rim;x.lineWidth=1.1*u;x.stroke();
    // スペキュラハイライト
    x.save();x.translate(w*.82,cy-h*.17);x.rotate(-.35);
    const sg=x.createRadialGradient(0,0,0,0,0,w*.09);
    sg.addColorStop(0,'rgba(255,255,255,.95)');sg.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=sg;x.scale(1,.42);x.beginPath();x.arc(0,0,w*.09,0,7);x.fill();x.restore();
    if(charged){
      x.globalCompositeOperation='lighter';
      // 渦の弧
      for(let i=0;i<3;i++){
        x.strokeStyle=pal.spark+(.5-i*.12)+')';x.lineWidth=(1.6-i*.35)*u;x.lineCap='round';
        x.beginPath();x.ellipse(w*.66,cy,w*(.30+i*.045),h*(.40+i*.05),-.28,Math.PI*(.15+i*.5),Math.PI*(1.05+i*.5));x.stroke();
      }
      // 放電
      for(let i=0;i<9;i++){
        const a=rand()*Math.PI*2,r0=w*.17,r1=w*(.26+rand()*.13);
        let px=w*.72+Math.cos(a)*r0,py=cy+Math.sin(a)*r0*.62;
        x.strokeStyle='rgba(255,240,200,'+(.55+rand()*.4)+')';x.lineWidth=.8*u;
        x.beginPath();x.moveTo(px,py);
        for(let k=1;k<=3;k++){const t=k/3;
          px=w*.72+Math.cos(a)*(r0+(r1-r0)*t)+(rand()*2-1)*3*u;
          py=cy+Math.sin(a)*(r0+(r1-r0)*t)*.62+(rand()*2-1)*3*u;x.lineTo(px,py)}
        x.stroke();
      }
      x.globalCompositeOperation='source-over';
    }
    return c.toDataURL('image/png');
  }
  function orbSprite(size,pal,ready,seed){
    const c=makeCanvas(size,size),x=c.getContext('2d'),u=size/64,cy=size/2,rand=rng(seed);
    x.globalCompositeOperation='lighter';
    for(const [r,a] of [[.5,.14],[.4,.2],[.31,.3]]){
      const g=x.createRadialGradient(cy,cy,0,cy,cy,size*r);
      g.addColorStop(0,pal.glow+a+')');g.addColorStop(1,pal.glow+'0)');
      x.fillStyle=g;x.beginPath();x.arc(cy,cy,size*r,0,7);x.fill();
    }
    // 周囲の粒子
    for(let i=0;i<(ready?70:45);i++){
      const a=rand()*Math.PI*2,r=size*(.30+rand()*.18);
      x.fillStyle=pal.spark+(.25+rand()*.55)+')';
      x.beginPath();x.arc(cy+Math.cos(a)*r,cy+Math.sin(a)*r,(0.5+rand()*1.4)*u,0,7);x.fill();
    }
    x.globalCompositeOperation='source-over';
    const bg=x.createRadialGradient(size*.42,size*.38,0,cy,cy,size*.30);
    bg.addColorStop(0,'#ffffff');bg.addColorStop(.35,pal.core);bg.addColorStop(.68,pal.mid);bg.addColorStop(.92,pal.edge);bg.addColorStop(1,pal.edgeA+'0)');
    x.fillStyle=bg;x.beginPath();x.arc(cy,cy,size*.30,0,7);x.fill();
    x.strokeStyle=pal.rim;x.lineWidth=1.1*u;x.beginPath();x.arc(cy,cy,size*.285,0,7);x.stroke();
    x.save();x.translate(size*.42,size*.36);x.rotate(-.4);x.scale(1,.5);
    const sg=x.createRadialGradient(0,0,0,0,0,size*.11);
    sg.addColorStop(0,'rgba(255,255,255,.95)');sg.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=sg;x.beginPath();x.arc(0,0,size*.11,0,7);x.fill();x.restore();
    if(ready){
      x.globalCompositeOperation='lighter';
      for(let i=0;i<10;i++){
        const a=rand()*Math.PI*2;let px=cy+Math.cos(a)*size*.29,py=cy+Math.sin(a)*size*.29;
        x.strokeStyle='rgba(255,240,200,'+(.5+rand()*.45)+')';x.lineWidth=.8*u;
        x.beginPath();x.moveTo(px,py);
        for(let k=1;k<=3;k++){const r=size*(.29+.06*k);
          px=cy+Math.cos(a)*r+(rand()*2-1)*3*u;py=cy+Math.sin(a)*r+(rand()*2-1)*3*u;x.lineTo(px,py)}
        x.stroke();
      }
      x.globalCompositeOperation='source-over';
    }
    return c.toDataURL('image/png');
  }
  const BLUE={core:'#eafcff',coreA:'rgba(190,246,255,',inner:'#8fe9ff',mid:'#2fb9ff',edge:'rgba(16,110,255,.9)',glow:'rgba(50,180,255,',tail:'rgba(90,215,255,',spark:'rgba(200,248,255,',rim:'rgba(220,250,255,.85)',shade:'rgba(0,40,160,.35)',edgeA:'rgba(16,110,255,'};
  const ORANGE={core:'#fff6e0',coreA:'rgba(255,232,190,',inner:'#ffd166',mid:'#ff7a3c',edge:'rgba(225,25,25,.92)',glow:'rgba(255,110,50,',tail:'rgba(255,170,80,',spark:'rgba(255,236,200,',rim:'rgba(255,244,214,.9)',shade:'rgba(140,10,10,.35)',edgeA:'rgba(225,25,25,'};
  try{
    const root=document.documentElement.style;
    root.setProperty('--fx-buster-normal',`url("${boltSprite(208,104,BLUE,false,12345)}")`);
    root.setProperty('--fx-buster-charged',`url("${boltSprite(336,176,ORANGE,true,67890)}")`);
    root.setProperty('--fx-charge-blue',`url("${orbSprite(256,BLUE,false,24680)}")`);
    root.setProperty('--fx-charge-orange',`url("${orbSprite(256,ORANGE,true,13579)}")`);
  }catch(error){/* Canvas不可時はCSS側グラデーションへフォールバック */}
  const config=Object.freeze({
    normal:Object.freeze({width:52,height:26,border:'0',radius:'0',background:sprite('--fx-buster-normal')}),
    charged:Object.freeze({width:84,height:44,border:'0',radius:'0',background:sprite('--fx-buster-charged')}),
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
