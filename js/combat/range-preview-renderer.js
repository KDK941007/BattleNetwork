(()=>{
  const battle=document.getElementById('battle');
  const scene=document.getElementById('scene');
  const field=window.BattleNetworkField;
  const view=window.BattleNetworkFieldView;
  if(!battle||!scene||!field||!view)return;

  const layer=document.createElement('div');
  layer.id='combatPreviewLayer';
  layer.style.position='absolute';
  layer.style.left='0';
  layer.style.top='0';
  layer.style.transformOrigin='0 0';
  layer.style.pointerEvents='none';
  layer.style.willChange='transform';
  layer.style.zIndex='4';
  battle.appendChild(layer);

  let lastSceneTransform='';
  function syncLayerTransform(){
    const next=scene.style.transform||'';
    if(next!==lastSceneTransform){
      layer.style.transform=next;
      lastSceneTransform=next;
    }
    requestAnimationFrame(syncLayerTransform);
  }
  requestAnimationFrame(syncLayerTransform);

  const SVG_NS='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(SVG_NS,'svg');
  const polygon=document.createElementNS(SVG_NS,'polygon');
  const ellipse=document.createElementNS(SVG_NS,'ellipse');
  svg.setAttribute('class','battleRangeOverlay');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('preserveAspectRatio','none');
  polygon.setAttribute('class','battleRangeShape');
  ellipse.setAttribute('class','battleRangeShape');
  polygon.style.opacity='0';
  ellipse.style.opacity='0';
  svg.append(polygon,ellipse);
  layer.appendChild(svg);

  let width=0,height=0,px=0,py=0,visible=false,hideGeneration=0,activeShape='';
  let lastRangeType='',lastPolygonGeometry='',lastPolygonTransform='',lastEllipseGeometry='',lastEllipseTransform='';

  function perfMeasure(name,fn){const perf=window.BattleNetworkPerfTest;return perf?.measure?perf.measure(name,fn):fn()}
  function perfTrace(name,detail=''){window.BattleNetworkPerfTest?.trace?.(name,detail)}

  function applyProjectionSize(nextWidth,nextHeight){
    nextWidth=Number(nextWidth);nextHeight=Number(nextHeight);
    if(!(nextWidth>0)||!(nextHeight>0))return false;
    if(nextWidth===width&&nextHeight===height)return true;
    width=nextWidth;height=nextHeight;
    layer.style.width=`${width}px`;
    layer.style.height=`${height}px`;
    px=view.PROJECTION_X;py=view.PROJECTION_Y;
    svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
    lastPolygonGeometry='';lastPolygonTransform='';lastEllipseGeometry='';lastEllipseTransform='';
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
  function setActiveShape(next){
    if(activeShape===next)return;
    activeShape=next;
    polygon.style.opacity=next==='polygon'?'1':'0';
    ellipse.style.opacity=next==='ellipse'?'1':'0';
  }
  function applyHidden(){if(!visible)return;svg.classList.remove('show');visible=false;perfTrace('range:hidden')}
  function hide(){const generation=++hideGeneration;perfMeasure('range hide',()=>queueMicrotask(()=>{if(generation===hideGeneration)applyHidden()}))}

  function renderForwardShape(shape){
    if(!shape.origin||!shape.direction||!Number.isFinite(shape.lengthWorld)||!Number.isFinite(shape.widthWorld))return false;
    const half=shape.widthWorld/2;
    const geometry=`0,${-half} ${shape.lengthWorld},${-half} ${shape.lengthWorld},${half} 0,${half}`;
    if(geometry!==lastPolygonGeometry){polygon.setAttribute('points',geometry);lastPolygonGeometry=geometry}

    const dir=shape.direction,normal=shape.normal||{x:-dir.y,y:dir.x},origin=project(shape.origin);
    const a=px*(dir.x-dir.y),b=py*(dir.x+dir.y),c=px*(normal.x-normal.y),d=py*(normal.x+normal.y);
    const transform=`matrix(${a} ${b} ${c} ${d} ${origin.x} ${origin.y})`;
    if(transform!==lastPolygonTransform){polygon.setAttribute('transform',transform);lastPolygonTransform=transform}
    setActiveShape('polygon');
    return true;
  }

  function renderCircle(shape){
    if(!shape.center||!Number.isFinite(shape.radiusWorld))return false;
    const rx=Math.SQRT2*shape.radiusWorld*px,ry=Math.SQRT2*shape.radiusWorld*py;
    const geometry=`${rx}|${ry}`;
    if(geometry!==lastEllipseGeometry){ellipse.setAttribute('cx','0');ellipse.setAttribute('cy','0');ellipse.setAttribute('rx',rx);ellipse.setAttribute('ry',ry);lastEllipseGeometry=geometry}
    const center=project(shape.center),transform=`translate(${center.x} ${center.y})`;
    if(transform!==lastEllipseTransform){ellipse.setAttribute('transform',transform);lastEllipseTransform=transform}
    setActiveShape('ellipse');
    return true;
  }

  function render(shape){
    return perfMeasure('range render',()=>{
      ++hideGeneration;
      if(!shape||!width||!height)return applyHidden();
      const rendered=shape.rangeTypeId==='CIRCLE'?renderCircle(shape):renderForwardShape(shape);
      if(!rendered)return applyHidden();
      const rangeType=(shape.rangeTypeId||'').toLowerCase();
      if(rangeType!==lastRangeType){polygon.dataset.rangeType=rangeType;ellipse.dataset.rangeType=rangeType;lastRangeType=rangeType}
      if(!visible){svg.classList.add('show');visible=true;perfTrace('range:shown',rangeType)}
    })
  }

  refreshProjection();
  window.BattleNetworkRangePreview=Object.freeze({render,hide,refreshProjection});
})();
