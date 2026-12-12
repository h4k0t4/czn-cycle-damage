function v2EquipmentDescription(item){return String(item.description??'').replace(/<br[^>]*>/gi,'\n').replace(/<[^>]*>/g,'').replaceAll('$','').replaceAll('[fc]','').replaceAll('[nfc]','').replaceAll('[/fc]','').replaceAll('[/]','').replace(/#[A-Za-z0-9_]+#/g,'【数值待核对】')}
const v2ReferenceKey='czn-v2-reference-library-v1';
function v2ValidateReference(data){
  if(data?.format!=='czn-reference-library'||data.version!==1||!data.cards||typeof data.cards!=='object'||Array.isArray(data.cards)||!Array.isArray(data.equipment))throw Error('请选择本资料库导出的资料 JSON');
  for(const [id,group]of Object.entries(data.cards)){
    if(!Object.hasOwn(cardLibrary,id)||typeof group.name!=='string'||typeof group.owner!=='string'||!group.versions||!Object.keys(group.versions).length)throw Error('卡牌数据无效：'+id);
    for(const [version,v]of Object.entries(group.versions))if(!Object.hasOwn(cardLibrary[id].versions,version)||typeof v.desc!=='string'||!['string','number'].includes(typeof v.cost)||!Array.isArray(v.effects)||v.effects.some(e=>e!==null&&(!e||!Number.isFinite(e.rate))))throw Error('卡牌版本数据无效：'+version);
  }
  for(const item of data.equipment)if(!v2Assets.equipment.some(e=>e.id===item.id)||typeof item.name!=='string'||typeof item.description!=='string'||!Array.isArray(item.effects)||item.effects.some(e=>!e||typeof e.name!=='string'||!Number.isFinite(e.amount)||!buffTypes.some(([type])=>type===e.type)||!['self','team','others','role-0','role-1','role-2'].includes(e.scope??'self')||!Array.isArray(e.tags??[])||(e.tags??[]).some(t=>typeof t!=='string')||!Number.isFinite(e.coverage??100)||(e.coverage??100)<0||(e.coverage??100)>100||!['fixed','growth','layers'].includes(buffMode(e))||['layers','maxStacks'].some(field=>e[field]!=null&&(!Number.isSafeInteger(e[field])||e[field]<0))))throw Error('装备数据无效：'+item.id);
  return data;
}
function v2ApplyReference(data){
  for(const [id,group]of Object.entries(data.cards)){
    cardLibrary[id]=structuredClone(group);if(Object.hasOwn(reviewedCardLibrary,id))reviewedCardLibrary[id]=cardLibrary[id];
  }
  libraryCards.splice(0,libraryCards.length,...Object.entries(cardLibrary).map(libraryCardPreset));
  for(const item of data.equipment){const target=v2Assets.equipment.find(e=>e.id===item.id);Object.assign(target,{name:item.name,description:/#[A-Za-z0-9_]+#/.test(item.description)&&! /#[A-Za-z0-9_]+#/.test(target.description)?target.description:item.description,effects:structuredClone(item.effects)});}
  v2BootCardFamilies();
}
function v2BootReferenceLibrary(){
  try{const saved=JSON.parse(localStorage.getItem(v2ReferenceKey)||'null');if(saved)v2ApplyReference(v2ValidateReference(saved))}catch{}
  const title=document.getElementById('data-library-title'),intro=dataLibrary.querySelector('p.hint'),actions=dataLibrary.querySelector('.role-picker-actions');
  intro.textContent='浏览卡牌、增益与装备。增益可单独编辑；导入资料更新关联卡牌信息，已有队伍增益保留其独立数值。';
  const buffs=document.createElement('section');buffs.id='v2-library-buffs';
  for(const child of [...dataLibrary.children])if(child!==title&&child!==intro&&child!==actions)buffs.append(child);
  dataLibrary.insertBefore(buffs,actions);
  const nav=document.createElement('div');nav.className='v2-library-tabs';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','资料分类');
  nav.innerHTML=['cards','buffs','equipment'].map((key,i)=>`<button type="button" role="tab" id="v2-library-tab-${key}" aria-controls="v2-library-${key}" data-library-tab="${key}" aria-selected="${key==='buffs'}">${['卡牌','增益','装备'][i]}</button>`).join('');intro.after(nav);
  const browse=document.createElement('section');browse.id='v2-library-browser';browse.hidden=true;
  browse.innerHTML='<label>搜索资料<input type="search" id="v2-library-search" placeholder="名称、角色或效果；支持拼音"></label><div id="v2-library-results"></div><button type="button" id="v2-library-more">加载更多</button>';
  dataLibrary.insertBefore(browse,actions);let kind='buffs',limit=60;
  buffs.setAttribute('role','tabpanel');buffs.setAttribute('aria-labelledby','v2-library-tab-buffs');
  const plain=text=>String(text??'').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]*>/g,'');
  function render(){
    if(kind==='buffs')return;
    browse.id='v2-library-'+kind;browse.setAttribute('role','tabpanel');browse.setAttribute('aria-labelledby','v2-library-tab-'+kind);
    const query=normalizePresetSearch(document.getElementById('v2-library-search').value);
    const match=text=>!query||Number.isFinite(presetRank(text,query));
    let rows=kind==='cards'?Object.entries(cardLibrary).filter(([id,g])=>!g.seasonHidden&&match([g.name,g.owner,id,...Object.values(g.versions).map(v=>v.desc)].join(' '))):v2Assets.equipment.filter(e=>match(e.name+' '+e.description));
    const count=rows.length;document.getElementById('v2-library-results').innerHTML=`<p class="hint">显示 ${Math.min(limit,count)} / ${count} 条</p>`+rows.slice(0,limit).map(row=>{
      if(kind==='cards'){const [id,g]=row;return `<details class="v2-reference-entry"><summary><strong>${escapeHtml(g.name)}</strong><span>${escapeHtml(g.owner||'通用卡牌')} · ${Object.keys(g.versions).length} 个版本</span></summary>${Object.entries(g.versions).map(([key,v])=>`<div class="v2-reference-version"><strong>${escapeHtml(/_rsp(\d+)$/.test(key)?'闪光 '+key.match(/_rsp(\d+)$/)[1]:key===(g.defaultVersionId??id)?'原版':'其他版本')}</strong> · ${escapeHtml(v.cost)} 费<p>${escapeHtml(plain(v.desc))||'暂无说明'}</p></div>`).join('')}</details>`}
      const item=row;return `<details class="v2-reference-entry"><summary><img class="v2-reference-icon" src="${v2Assets.icons[item.icon]}" alt="" loading="lazy"><strong>${escapeHtml(item.name)}</strong><span>${{weapon:'武器',armor:'护甲',accessory:'饰品'}[item.slot]} · ${escapeHtml(item.rarity)}</span></summary><p>${escapeHtml(v2EquipmentDescription(item))||'暂无说明'}</p>${item.effects.map(e=>`<p>${escapeHtml(e.name)} · ${escapeHtml(buffTypes.find(([k])=>k===plainBuffType(e.type))?.[1]??e.type)} ${e.amount}${e.maxStacks!=null?' · 上限 '+e.maxStacks+' 层':''}</p>`).join('')}</details>`;
    }).join('');document.getElementById('v2-library-more').hidden=count<=limit;
  }
  nav.addEventListener('click',event=>{const button=event.target.closest('[data-library-tab]');if(!button)return;kind=button.dataset.libraryTab;limit=60;nav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',String(b===button)));buffs.hidden=kind!=='buffs';browse.hidden=kind==='buffs';document.getElementById('pick-data-library').hidden=kind!=='buffs';document.getElementById('export-data-library').hidden=kind!=='buffs';render()});
  document.getElementById('v2-library-search').oninput=()=>{limit=60;render()};document.getElementById('v2-library-more').onclick=()=>{limit+=60;render()};
  const update=document.createElement('button');update.type='button';update.id='v2-reference-import';update.textContent='更新卡牌／装备资料';
  const download=document.createElement('button');download.type='button';download.textContent='导出卡牌／装备资料';
  const file=document.createElement('input');file.type='file';file.accept='.json,application/json';file.hidden=true;update.onclick=()=>file.click();
  const status=document.createElement('p');status.className='hint';status.setAttribute('role','status');status.textContent='卡牌／装备支持导出 JSON 后修改再导入；更新保存在本浏览器。增益修改可在增益页签导入或编辑。';actions.before(status);
  file.onchange=async()=>{try{if(!file.files[0])return;const data=v2ValidateReference(JSON.parse(await file.files[0].text()));localStorage.setItem(v2ReferenceKey,JSON.stringify(data));v2ApplyReference(data);render();renderEditor();renderSummary();persist();status.textContent='资料已更新并保存到本浏览器。'}catch(error){status.textContent='更新失败：'+error.message}finally{file.value=''}};
  download.onclick=()=>{const data={format:'czn-reference-library',version:1,cards:cardLibrary,equipment:v2Assets.equipment.map(({id,name,description,effects})=>({id,name,description,effects}))},url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='CZN-reference-library.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
  actions.prepend(update,download);dataLibrary.append(file);
}
