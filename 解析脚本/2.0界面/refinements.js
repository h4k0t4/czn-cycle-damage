let v2FoldSaveTimer;
const v2SeasonAliases=new Map(),v2DesktopFolded={has:item=>Boolean(item.v2RecordClosed),add(item){item.v2RecordClosed=true},delete(item){item.v2RecordClosed=false}};
function v2BootCardFamilies(){
  const families=new Map();
  for(const [id,group]of Object.entries(cardLibrary)){
    const m=/^(card_ds05_.+)_([1-4])_([1-4])$/.exec(id);if(!m||group.sourceSort!=='SORT_MEMORY')continue;
    if(!families.has(m[1]))families.set(m[1],[]);families.get(m[1]).push([id,group,Number(m[2]),Number(m[3])]);
  }
  for(const members of families.values()){
    members.sort((a,b)=>b[2]-a[2]||a[3]-b[3]);const canonical=members[0][0],versions={};
    for(const [id,group,quality,branch]of [...members].reverse()){for(const [version,value]of Object.entries(group.versions)){const match=/_(\d)_(\d)$/.exec(version);const q=match?Number(match[1]):quality,b=match?Number(match[2]):branch;versions[version]={...value,versionLabel:['','普通','稀有','传说','神话'][q]+' · '+['','自身攻击力','自身伤害总量','全队攻击力','全队伤害总量'][b]}}v2SeasonAliases.set(id,canonical);if(id!==canonical)group.seasonHidden=true}
    const merged={...members[0][1],versions:Object.fromEntries(Object.entries(versions).sort(([a],[b])=>Number(b.split('_').at(-2))-Number(a.split('_').at(-2))||Number(a.split('_').at(-1))-Number(b.split('_').at(-1)))),seasonFamily:true,defaultVersionId:canonical};delete merged.seasonHidden;
    cardLibrary[canonical]=merged;reviewedCardLibrary[canonical]=merged;
  }
  const desires=new Map();
  for(const [id,group]of Object.entries(cardLibrary))if(group.sourceSort==='SORT_DESIRE'){
    if(!desires.has(group.name))desires.set(group.name,[]);desires.get(group.name).push([id,group]);
  }
  const qualityNames={RARITY_COMMON:'普通',RARITY_RARE:'稀有',RARITY_LEGEND:'传说',RARITY_UNIQUE:'神话'};
  for(const members of desires.values()){
    if(members.length<2)continue;members.sort(([a],[b])=>b.localeCompare(a));const canonical=members[0][0],versions={};
    for(const [id,group]of [...members].reverse()){
      for(const [version,value]of Object.entries(group.versions))versions[version]={...value,versionLabel:'等级'+version.slice(-1)+' · '+(qualityNames[v2Assets.seasonalQualities[version]]??'赛季卡')};
      v2SeasonAliases.set(id,canonical);if(id!==canonical)group.seasonHidden=true;
    }
    const merged={...members[0][1],versions:Object.fromEntries(Object.entries(versions).sort(([a],[b])=>b.localeCompare(a))),seasonFamily:true,defaultVersionId:canonical};delete merged.seasonHidden;cardLibrary[canonical]=merged;reviewedCardLibrary[canonical]=merged;
  }
  libraryCards.splice(0,libraryCards.length,...Object.entries(cardLibrary).filter(([id,g])=>!g.seasonHidden).map(libraryCardPreset));
}
function v2ApplyRolePotentialDefaults(role,id){
  if(!id||role.v2PotentialDefaultOwner===id)return;
  const fields=['potentialStart','potentialUnique','potentialNeutral'],current=fields.map(k=>role[k]);
  const untouched=current.every(x=>x==null)||JSON.stringify(current)==='[10,10,5]'||JSON.stringify(current)==='[7,7,7]'&&role.v2PotentialDefaultOwner;
  if(untouched){const levels=v2Assets.roleRarities[id]==='RARITY_SR'?[7,7,7]:[10,10,5];fields.forEach((key,i)=>role[key]=levels[i])}
  role.v2PotentialDefaultOwner=id;
}
function v2RefineRecordHeaders(){
  v2SyncFoldButton();queueMicrotask(v2SyncFoldButton);
  editor.querySelectorAll('.record').forEach(record=>{const tools=record.querySelector('.v2-record-tools'),summary=record.querySelector(':scope>summary');if(tools&&summary&&tools.parentNode!==summary)summary.replaceChildren(tools)});
}
function v2SyncFoldButton(){
 const controls=document.querySelector('.v2-fold-actions'),button=controls?.querySelector('[data-v2-fold-toggle]');if(!button)return;
 controls.hidden=v2UI.section==='stats';const records=[...editor.querySelectorAll(`.role[data-role="${v2UI.role}"] .record`)].filter(r=>!r.hidden&&r.querySelector('[data-list]')?.dataset.list===v2UI.section);
 const all=records.length>0&&records.every(r=>r.open),some=records.some(r=>r.open);button.disabled=!records.length;button.dataset.state=all?'expanded':some?'mixed':'collapsed';button.setAttribute('aria-pressed',all?'true':some?'mixed':'false');button.innerHTML=all?'<span aria-hidden="true">↑</span> 一键收起':'<span aria-hidden="true">↓</span> 一键展开';button.title=records.filter(r=>r.open).length+'/'+records.length+' 项已展开';
}
function v2BootFoldControls(){
 const controls=document.createElement('span');controls.className='v2-fold-actions';controls.innerHTML='<button type="button" data-v2-fold-toggle aria-pressed="true">↑ 一键收起</button>';document.querySelector('.v2-search').before(controls);
 controls.onclick=()=>{v2SyncFoldButton();const button=controls.querySelector('button'),open=button.dataset.state!=='expanded',role=state.roles[v2UI.role];editor.querySelectorAll(`.role[data-role="${v2UI.role}"] .record`).forEach(record=>{const entry=record.querySelector('[data-list]');if(entry?.dataset.list!==v2UI.section||record.hidden)return;const item=role[entry.dataset.list][Number(entry.dataset.index)];if(open)v2DesktopFolded.delete(item);else v2DesktopFolded.add(item);record.open=open});v2SyncFoldButton();clearTimeout(v2FoldSaveTimer);v2FoldSaveTimer=setTimeout(persist,120)};
 editor.addEventListener('toggle',event=>{const record=event.target;if(record.matches('.record')&&record.isConnected){const entry=record.querySelector('[data-list]'),role=state.roles[Number(record.closest('[data-role]').dataset.role)],item=role?.[entry?.dataset.list]?.[Number(entry?.dataset.index)];if(item&&!document.body.classList.contains('m-active')){if(Boolean(item.v2RecordClosed)!==!record.open){item.v2RecordClosed=!record.open;clearTimeout(v2FoldSaveTimer);v2FoldSaveTimer=setTimeout(persist,120)}}}queueMicrotask(v2SyncFoldButton)},true);document.getElementById('v2-search').addEventListener('input',v2SyncFoldButton);document.querySelector('.v2-sections').addEventListener('click',()=>queueMicrotask(v2SyncFoldButton));v2SyncFoldButton();
}

function v2GroupAutoTags(fieldset,event){
  if(!fieldset)return;
  const automatic=new Set(event.autoCardTags??[]),nodes=[...fieldset.querySelectorAll('.tag-list>.tag')].filter(node=>automatic.has(node.querySelector('input')?.value));if(!nodes.length)return;
  const details=document.createElement('details');details.className='v2-auto-tags';const summary=document.createElement('summary');summary.textContent='自动标签（'+nodes.length+'）';const list=document.createElement('div');list.className='tag-list';list.append(...nodes);details.append(summary,list);fieldset.append(details);
}

function v2TurnHits(role,turn){return role.events.reduce((sum,event)=>{const ranges=parseTurnRanges(event.onlyTurn);return sum+(!ranges||ranges.some(([start,end])=>turn>=start&&turn<=end)?Number(event.count||0):0)},0)}
function v2CycleHits(role,turns){return role.events.reduce((sum,event)=>{
 const ranges=parseTurnRanges(event.onlyTurn);if(!ranges)return sum+Number(event.count||0)*turns;
 const active=ranges.map(([a,b])=>[Math.max(1,a),Math.min(turns,b)]).filter(([a,b])=>a<=b).sort(([a],[b])=>a-b);let length=0,start=0,end=-1;
 for(const [a,b]of active){if(a>end+1){if(end>=start)length+=end-start+1;start=a;end=b}else end=Math.max(end,b)}if(end>=start)length+=end-start+1;
 return sum+length*Number(event.count||0);
},0)}
