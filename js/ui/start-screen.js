(()=>{ // スタート画面→セーブデータ選択→プラグイン→通常フィールド。セーブは通常フィールドでのみ可能
const shell=document.querySelector('.shell');if(!shell)return;
const SLOT_COUNT=3,SLOT_KEY=n=>'save_slot_'+n;
let mode='title',currentSlot=null,basePlayTimeSec=0,sessionStartMs=0,slots=[null,null,null],confirmAction=null,busy=false;

const root=document.createElement('section');
root.className='startScreen open';root.setAttribute('aria-label','スタート画面');
root.innerHTML=
 '<div class="startView startTitleView">'
 +'<div class="startEyebrow">BATTLE NETWORK</div>'
 +'<h1 class="startLogo">Battle<span>Network</span></h1>'
 +'<div class="startSub">ネクシア、プラグイン準備完了</div>'
 +'<div class="startTap">画面をタップ</div></div>'
 +'<div class="startView startSlotView" hidden>'
 +'<div class="startSlotHead"><span class="startSlotTitle">セーブデータを選択</span>'
 +'<button type="button" class="startBackBtn">もどる</button></div>'
 +'<div class="startSlots"></div>'
 +'<div class="startSlotNote"></div></div>'
 +'<div class="startView startPluginView" hidden>'
 +'<div class="pluginRing"></div><div class="pluginRing delay"></div>'
 +'<div class="pluginText">プラグイン！<small>ネクシア、トランスミッション！</small></div></div>';
shell.appendChild(root);
const titleView=root.querySelector('.startTitleView'),slotView=root.querySelector('.startSlotView'),
 pluginView=root.querySelector('.startPluginView'),slotsEl=root.querySelector('.startSlots'),
 slotTitle=root.querySelector('.startSlotTitle'),slotNote=root.querySelector('.startSlotNote'),
 backBtn=root.querySelector('.startBackBtn');

// 起動時にMISSION SELECTを出さない（表示は通常フィールドのバトル地点から）
(function hideMissionSelectAtBoot(){
 let tries=0;
 const timer=setInterval(()=>{
  const overlay=document.getElementById('missionSelectOverlay');
  if(overlay){
   clearInterval(timer);
   if(mode!=='done')overlay.hidden=true;
   if(typeof MutationObserver==='function'){
    new MutationObserver(()=>{if(mode!=='done'&&!overlay.hidden)overlay.hidden=true})
     .observe(overlay,{attributes:true,attributeFilter:['hidden']});
   }
  }else if(++tries>100)clearInterval(timer);
 },100);
})();

function show(view){
 titleView.hidden=view!=='title';slotView.hidden=view!=='slots';pluginView.hidden=view!=='plugin';
 root.classList.add('open');
}
function fmtDate(iso){
 const d=new Date(iso);if(isNaN(d))return'';
 const p=n=>String(n).padStart(2,'0');
 return `${d.getFullYear()}/${p(d.getMonth()+1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function fmtPlay(sec){
 sec=Math.max(0,Math.floor(sec||0));
 const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60);
 return h>0?`${h}時間${String(m).padStart(2,'0')}分`:`${m}分`;
}
async function loadSlots(){
 slots=[null,null,null];
 const db=window.BattleNetworkDB;
 if(!db)return;
 for(let n=1;n<=SLOT_COUNT;n++){
  try{const row=await db.get('save_meta',SLOT_KEY(n));slots[n-1]=row?.value||null}
  catch(e){console.warn('[StartScreen] slot load failed',n,e)}
 }
}
function renderSlots(){
 slotTitle.textContent=mode==='save'?'セーブするスロットを選択':'セーブデータを選択';
 slotNote.textContent=mode==='save'?'セーブは通常フィールドでのみ可能です':'空きスロットを選ぶと新規データで開始します';
 backBtn.textContent=mode==='save'?'とじる':'もどる';
 slotsEl.replaceChildren();
 slots.forEach((data,i)=>{
  const n=i+1,card=document.createElement('div');card.className='startSlotCard'+(data?'':' empty');
  const main=document.createElement('button');main.type='button';main.className='startSlotMain';
  if(data){
   main.innerHTML=`<span class="startSlotNo">DATA ${n}</span><strong>ネクシア</strong>`
    +`<span class="startSlotMeta">保存日時 ${fmtDate(data.savedAt)}</span>`
    +`<span class="startSlotMeta">プレイ時間 ${fmtPlay(data.playTimeSec)}</span>`
    +`<span class="startSlotAction">${mode==='save'?(confirmAction==='overwrite'+n?'上書きしますか？もう一度タップ':'上書きセーブ'):'つづきから'}</span>`;
  }else{
   main.innerHTML=`<span class="startSlotNo">DATA ${n}</span><strong class="startSlotEmpty">データなし</strong>`
    +`<span class="startSlotAction">${mode==='save'?'ここにセーブ':'新規データで開始'}</span>`;
  }
  main.addEventListener('click',()=>{void onSlotTap(n)});
  card.appendChild(main);
  if(data&&mode==='load'){
   const del=document.createElement('button');del.type='button';del.className='startSlotDelete';
   del.textContent=confirmAction==='delete'+n?'本当に削除？':'削除';
   del.addEventListener('click',()=>{void onDeleteTap(n)});
   card.appendChild(del);
  }
  slotsEl.appendChild(card);
 });
}
async function onDeleteTap(n){
 if(busy)return;
 if(confirmAction!=='delete'+n){confirmAction='delete'+n;renderSlots();return}
 confirmAction=null;busy=true;
 try{await window.BattleNetworkDB?.remove('save_meta',SLOT_KEY(n))}
 catch(e){console.warn('[StartScreen] slot delete failed',n,e)}
 busy=false;await loadSlots();renderSlots();
}
async function onSlotTap(n){
 if(busy)return;
 if(mode==='save'){await saveToSlot(n);return}
 const data=slots[n-1];
 currentSlot=n;basePlayTimeSec=data?.playTimeSec||0;sessionStartMs=Date.now();
 mode='plugin';show('plugin');
 setTimeout(()=>{
  mode='done';root.classList.remove('open');
  window.BattleNetworkHomeField?.openAt?.(data?.position||null);
 },1500);
}
async function saveToSlot(n){
 if(!window.BattleNetworkHomeField?.isOpen?.())return; // セーブは通常フィールドでのみ可能
 if(slots[n-1]&&n!==currentSlot&&confirmAction!=='overwrite'+n){
  confirmAction='overwrite'+n;renderSlots();return;
 }
 confirmAction=null;busy=true;
 const pos=window.BattleNetworkHomeField.getPosition?.()||null;
 const playTimeSec=basePlayTimeSec+(sessionStartMs?(Date.now()-sessionStartMs)/1000:0);
 const value={version:1,slot:n,savedAt:new Date().toISOString(),playTimeSec:Math.floor(playTimeSec),position:pos};
 let message;
 try{
  await window.BattleNetworkDB.put('save_meta',{key:SLOT_KEY(n),value});
  currentSlot=n;basePlayTimeSec=value.playTimeSec;sessionStartMs=Date.now();
  message=`DATA ${n} にセーブしました`;
 }catch(e){
  console.warn('[StartScreen] save failed',n,e);
  message='セーブに失敗しました';
 }
 busy=false;await loadSlots();renderSlots();slotNote.textContent=message;
}
titleView.addEventListener('pointerdown',async()=>{
 if(mode!=='title')return;
 mode='load';confirmAction=null;show('slots');await loadSlots();renderSlots();
});
backBtn.addEventListener('click',()=>{
 confirmAction=null;
 if(mode==='save'){mode='done';root.classList.remove('open');return}
 mode='title';show('title');
});
async function openSaveMenu(){
 if(!window.BattleNetworkHomeField?.isOpen?.())return false; // バトル中はセーブ不可
 mode='save';confirmAction=null;show('slots');await loadSlots();renderSlots();
 return true;
}
window.BattleNetworkStartScreen=Object.freeze({
 openSaveMenu,
 isOpen:()=>root.classList.contains('open'),
 getCurrentSlot:()=>currentSlot
});
show('title');
})();
