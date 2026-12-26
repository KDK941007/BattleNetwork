(()=>{ // ネクシア16方向スプライト（動画生成方式）: 向きは22.5度刻み、走行フレームは移動距離に同期
const player=document.getElementById('player');if(!player)return;
const CELL_W=108,CELL_H=136,FRAMES=16,DIRS=16,STRIDE_PX=18;
let lastPos=null,dist=0,lastKey='',curDir=null;
function dirIndex(dx,dy){const a=Math.atan2((dx+dy)*.36,(dx-dy)*.72)*180/Math.PI;
 if(curDir!==null){let d=a-curDir*22.5;d=((d%360)+540)%360-180;if(Math.abs(d)<=16)return curDir}
 curDir=((Math.round(a/22.5)%DIRS)+DIRS)%DIRS;return curDir}
function tick(){requestAnimationFrame(tick);
 const api=window.BattleNetworkPlayer;if(!api||!api.getPosition||!api.getFacing)return;
 const pos=api.getPosition(),face=api.getFacing();
 let moved=0;
 if(lastPos){moved=Math.hypot(pos.x-lastPos.x,pos.y-lastPos.y);dist+=moved}
 lastPos={x:pos.x,y:pos.y};
 const moving=moved>0.01;
 const dir=dirIndex(face.x,face.y);
 const frame=moving?Math.floor(dist/STRIDE_PX)%FRAMES:0;
 const key=(moving?'run':'idle')+':'+dir+':'+frame;
 if(key===lastKey)return;lastKey=key;
 player.classList.add('nexiaSprite');
 player.classList.toggle('nexiaRunning',moving);
 player.style.backgroundPosition=moving?`${-frame*CELL_W}px ${-dir*CELL_H}px`:`${-dir*CELL_W}px 0px`;
}
requestAnimationFrame(tick);
})();
