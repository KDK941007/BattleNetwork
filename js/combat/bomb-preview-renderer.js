(()=>{
  const scene=document.getElementById('scene');
  const layer=document.getElementById('combatPreviewLayer');
  const field=window.BattleNetworkField;
  const view=window.BattleNetworkFieldView;
  if(!scene||!layer||!field||!view)return;

  const SVG_NS='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(SVG_NS,'svg');
  const path=document.createElementNS(SVG_NS,'path');
  svg.setAttribute('class','bombTrajectoryOverlay');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('preserveAspectRatio','none');
  path.setAttribute('class','bombTrajectoryPath');
  svg.appendChild(path);
  layer.appendChild(svg);

  let width=0,height=0,px=0,py=0,visible=false,lastPath='',lastTransform='';
  function perfMeasure(name,fn){const perf=window.BattleNetworkPerfTest;return perf?.measure?perf.measure(name,fn):fn()}
  function perfTrace(name,detail=''){window.BattleNetworkPerfTest?.trace?.(name,detail)}

  function applyProjectionSize(nextWidth,nextHeight){
    nextWidth=Number(nextWidth);nextHeight=Number(nextHeight);
    if(!(nextWidth>0)||!(nextHeight>0))return false;
    if(nextWidth===width&&nextHeight===height)return true;
    width=nextWidth;height=nextHeight;
    px=view.PROJECTION_X;py=view.PROJECTION_Y;
    svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
    lastPath='';lastTransform='';
    return true;
  }

  function refreshProjection(){return applyProjectionSize(scene.clientWidth,scene.clientHeight)}

  if(typeof ResizeObserver==='function'){
    const resizeObserver=new ResizeObserver(entries=>{
      const entry=entries[0];
      if(entry)applyProjectionSize(entry.contentRect?.width,entry.contentRect?.height);
    });
    resizeObserver.observe(scene);
  }else{
    window.addEventListener('resize',refreshProjection,{passive:true});
  }

  function project(point){return view.project(point.x,point.y)}
  function hide(){return perfMeasure('bomb hide',()=>{if(!visible)return;svg.classList.remove('show');visible=false;perfTrace('bomb:hidden')})}

  function render(origin,target){
    return perfMeasure('bomb render',()=>{
      if(!origin||!target||!width||!height)return hide();

      const originScreen=project(origin);
      const dx=target.x-origin.x,dy=target.y-origin.y;
      const endX=(dx-dy)*px,endY=(dx+dy)*py;
      const startY=-30;
      const apexLift=field.TILE_SIZE*py*1.35;
      const controlX=endX/2;
      const controlY=(startY+endY)/2-apexLift*2;
      const nextPath=`M 0 ${startY} Q ${controlX} ${controlY} ${endX} ${endY}`;
      if(nextPath!==lastPath){path.setAttribute('d',nextPath);lastPath=nextPath}

      const transform=`translate(${originScreen.x} ${originScreen.y})`;
      if(transform!==lastTransform){path.setAttribute('transform',transform);lastTransform=transform}

      if(!visible){svg.classList.add('show');visible=true;perfTrace('bomb:shown')}
    })
  }

  refreshProjection();
  window.BattleNetworkBombPreview=Object.freeze({render,hide,refreshProjection});
})();
