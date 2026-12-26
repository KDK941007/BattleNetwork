(()=>{
  const battle=document.getElementById('battle');
  const scene=document.getElementById('scene');
  const editTopBar=document.getElementById('editTopBar');
  const resetButton=document.getElementById('resetSettings');
  const field=window.BattleNetworkField;
  const view=window.BattleNetworkFieldView;
  const playerApi=window.BattleNetworkPlayer;
  if(!battle||!scene||!editTopBar||!field||!view||!playerApi)return;

  // 旧キーV1は初期値バグ（未保存時に下限0.20で動く）や古い保存値に引きずられるため使わない。
  // 保存値を確実に切り離すためV2へ移行し、未保存時は既定0.58から始める（2026-12-27）
  const STORAGE_KEY=view.CAMERA_STORAGE_KEY;
  const MIN_ZOOM=view.CAMERA_MIN_ZOOM;
  const MAX_ZOOM=view.CAMERA_MAX_ZOOM;
  const DEFAULT_ZOOM=view.CAMERA_DEFAULT_ZOOM;
  const FOLLOW=view.CAMERA_FOLLOW;

  let zoom=view.loadZoom();
  let cameraX=0,cameraY=0,initialized=false,lastTime=performance.now();
  let battleWidth=battle.clientWidth,battleHeight=battle.clientHeight;

  function applyBattleSize(width,height){
    const nextWidth=Number(width),nextHeight=Number(height);
    if(Number.isFinite(nextWidth)&&nextWidth>0)battleWidth=nextWidth;
    if(Number.isFinite(nextHeight)&&nextHeight>0)battleHeight=nextHeight;
    initialized=false;
  }

  function refreshBattleSize(){applyBattleSize(battle.clientWidth,battle.clientHeight)}

  if(typeof ResizeObserver==='function'){
    const resizeObserver=new ResizeObserver(entries=>{
      const entry=entries[0];
      if(entry)applyBattleSize(entry.contentRect?.width,entry.contentRect?.height);
    });
    resizeObserver.observe(battle);
  }else{
    window.addEventListener('resize',refreshBattleSize,{passive:true});
  }

  const control=document.createElement('label');
  control.id='cameraZoomControl';
  control.innerHTML='<span class="cameraZoomLabel">カメラ倍率</span><input id="cameraZoomSlider" type="range" min="20" max="62" step="1"><span id="cameraZoomValue"></span>';
  editTopBar.insertBefore(control,resetButton||null);

  const slider=control.querySelector('#cameraZoomSlider');
  const valueLabel=control.querySelector('#cameraZoomValue');

  function updateUi(){
    slider.value=String(Math.round(zoom*100));
    valueLabel.textContent=`×${zoom.toFixed(2)}`;
  }

  function saveZoom(){localStorage.setItem(STORAGE_KEY,String(zoom))}

  function setZoom(value,save=true){
    const next=view.clampZoom(value);
    if(!Number.isFinite(next))return;
    zoom=next;
    initialized=false;
    updateUi();
    if(save)saveZoom();
  }

  slider.addEventListener('input',()=>setZoom(Number(slider.value)/100,true));
  slider.addEventListener('pointerdown',event=>event.stopPropagation());
  slider.addEventListener('pointermove',event=>event.stopPropagation());
  slider.addEventListener('click',event=>event.stopPropagation());

  if(resetButton){
    resetButton.addEventListener('click',()=>setZoom(DEFAULT_ZOOM,true));
  }

  function getCameraTarget(){
    return view.cameraTarget(playerApi.getPosition(),battleWidth,battleHeight,zoom);
  }

  function loop(now){
    const dt=Math.min((now-lastTime)/1000,.05);
    lastTime=now;
    const target=getCameraTarget();
    if(!initialized){
      cameraX=target.x;
      cameraY=target.y;
      initialized=true;
    }else{
      const follow=1-Math.pow(1-FOLLOW,dt*60);
      cameraX+=(target.x-cameraX)*follow;
      cameraY+=(target.y-cameraY)*follow;
    }
    scene.style.transform=`scale(${zoom}) translate(${-cameraX}px,${-cameraY}px)`;
    requestAnimationFrame(loop);
  }

  updateUi();
  requestAnimationFrame(loop);

  window.BattleNetworkCameraZoomSettings=Object.freeze({
    get:()=>zoom,
    set:value=>setZoom(value,true),
    getRange:()=>Object.freeze({min:MIN_ZOOM,max:MAX_ZOOM,step:.01,default:DEFAULT_ZOOM}),
    getCameraState:()=>Object.freeze({zoom,cameraX,cameraY})
  });
})();
