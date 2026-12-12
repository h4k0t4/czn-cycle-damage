const v2UI={role:0,section:'stats',advanced:new Set(),allAdvanced:false,activeId:'',teams:[],deletedTeams:[],ready:false};
const v2TeamKey='czn-v2-team-workspace-v1';
const v2ThemeKey='czn-v2-theme-v1';
const v2Themes=[['mint','浅色 · 薄荷绿'],['ice','浅色 · 冰川蓝'],['lavender','浅色 · 雾藤紫'],['graphite','深色 · 石墨紫'],['ink-red','浅色 · 朱砂红'],['night','深色 · 靛夜紫']];
function v2Icon(name){
  const paths={team:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',chart:'<path d="M3 3v18h18M7 14l4-4 4 3 5-7"/>',compare:'<path d="M9 3H3v6M3 3l7 7M15 21h6v-6M21 21l-7-7M15 3h6v6M21 3l-7 7M9 21H3v-6M3 21l7-7"/>',rift:'<path d="M13 2L3 14h8l-1 8 11-12h-8z"/>',library:'<path d="M4 3h4v18H4zM11 3h4v18h-4zM18 3l4 17-4 1-4-17"/>',stats:'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 10h6M9 8h6M17 16h6"/>',cards:'<rect x="4" y="6" width="14" height="16" rx="2"/><path d="M8 2h12v16"/>',events:'<path d="M4 3l17 17M3 4l4 1-2 2-1-4M20 3L3 20M21 4l-4 1 2 2 1-4M2 17l5 5M17 22l5-5"/>',buffs:'<path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="9"/>',star:'<path d="M12 2c1.5 6 4 8.5 10 10-6 1.5-8.5 4-10 10C10.5 16 8 13.5 2 12c6-1.5 8.5-4 10-10z"/>'};
  return `<svg class="v2-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]??paths.star}</svg>`;
}
function v2SyncQuickPosition(){
  const work=document.querySelector('.v2-work'),nav=document.querySelector('.workspace-nav');if(!work||!nav)return;
  document.documentElement.style.setProperty('--v2-quick-top',Math.max(nav.getBoundingClientRect().bottom+18,work.getBoundingClientRect().top)+'px');
}
function v2SyncNavHeight(){document.documentElement.style.setProperty('--v2-nav-height',(document.querySelector('.workspace-nav').getBoundingClientRect().height||72)+'px');v2SyncQuickPosition()}
function v2RevealEditorStart(){
  document.getElementById('v2-editor-panel').scrollTop=0;
}
function v2TabKeys(event,selector){
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  const buttons=[...event.currentTarget.querySelectorAll(selector)],index=buttons.indexOf(event.target.closest(selector));if(index<0)return;
  event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
  buttons[next].click();event.currentTarget.querySelectorAll(selector)[next]?.focus({preventScroll:true});
}
function v2SetTheme(theme,save=true){
  const selected=(theme==='custom'&&v2CustomTheme)||v2Themes.some(([key])=>key===theme)?theme:'mint';
  document.body.dataset.v2Theme=selected;
  for(const token of v2ThemeTokens)document.body.style.removeProperty(token);
  if(selected==='custom')for(const [key,value] of Object.entries(v2CustomTheme.colors))document.body.style.setProperty(key,value);
  document.documentElement.style.colorScheme=selected==='custom'?v2CustomTheme.mode:['graphite','night'].includes(selected)?'dark':'light';
  const picker=document.getElementById('v2-theme');if(picker)picker.value=selected;
  if(save)try{localStorage.setItem(v2ThemeKey,selected)}catch{}
}
function v2Title(){return state.roles.map(roleDisplayName).join(' / ')}
function v2ReadTeams(){try{const saved=JSON.parse(localStorage.getItem(v2TeamKey));if(Array.isArray(saved?.teams)){v2UI.teams=saved.teams.filter(t=>typeof t.id==='string'&&typeof t.name==='string'&&t.state?.roles?.length===3&&validateConfig({format:'czn-cycle-damage',version:1,state:t.state}));v2UI.deletedTeams=(saved.deletedTeams??[]).filter(record=>record.team?.state?.roles?.length===3&&validateConfig({format:'czn-cycle-damage',version:1,state:record.team.state})).slice(-10);v2UI.activeId=saved.activeId??''}}catch{}}
function v2SaveTeams(){
  if(!v2UI.ready)return;
  const current=v2UI.teams.find(t=>t.id===v2UI.activeId);
  if(current)current.state=structuredClone(state);
  try{localStorage.setItem(v2TeamKey,JSON.stringify({activeId:v2UI.activeId,teams:v2UI.teams,deletedTeams:v2UI.deletedTeams}))}catch{document.getElementById('config-status').textContent='本机配队保存失败，请下载配置 JSON。'}
  v2RefreshHeader();
}
function v2Portrait(role){const owner=resolveCardOwner(role.name);const canonical={'妮娅':'尼娅','娜迦':'娜嘉','达利安':'达莉安'};return v2Portraits[owner]??v2Portraits[canonical[role.name]??role.name]}
function v2RefreshHeader(){
  if(!v2UI.ready)return;
  const title=document.getElementById('v2-team-name');
  const current=v2UI.teams.find(t=>t.id===v2UI.activeId);
  if(document.activeElement!==title)title.value=current?.name??v2Title();
  document.getElementById('v2-role-tabs').innerHTML=state.roles.map((role,index)=>{
    const image=v2Portrait(role);
    return `<button type="button" role="tab" id="v2-role-${index}" data-v2-role="${index}" aria-controls="roles" tabindex="${index===v2UI.role?0:-1}" aria-selected="${index===v2UI.role}" aria-label="编辑${escapeHtml(roleDisplayName(role))}">${image?`<img src="${image}" alt="${escapeHtml(role.name)}头像">`:`<span class="v2-avatar-fallback">${index+1}</span>`}<span>${escapeHtml(roleDisplayName(role))}<small title="${state.cycles}回合累计${v2CycleHits(role,state.cycles)} hit；第${selectedTurn}回合${v2TurnHits(role,selectedTurn)} hit">卡组：${role.cards.reduce((n,c)=>n+Number(c.copies||0),0)}张 · 伤害：${v2TurnHits(role,selectedTurn)} hit · 增益${role.buffs.length}</small></span></button>`;
  }).join('');
  document.getElementById('v2-counts').textContent=`${state.roles.reduce((n,r)=>n+r.events.length,0)}个伤害事件 · ${state.roles.reduce((n,r)=>n+r.buffs.length,0)}条增益`;
  document.getElementById('v2-team-list').innerHTML=v2UI.teams.map(t=>`<div class="v2-team-row"><button type="button" data-v2-team="${escapeHtml(t.id)}" ${t.id===v2UI.activeId?'aria-current="true"':''}>${escapeHtml(t.name)}</button><button type="button" class="v2-copy-team" data-v2-copy-team="${escapeHtml(t.id)}" aria-label="复制配队${escapeHtml(t.name)}" title="复制配队"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="7" y="7" width="14" height="14" rx="2"/><path d="M17 7V3H3v14h4"/></svg></button><button type="button" class="v2-delete-team" data-v2-delete-team="${escapeHtml(t.id)}" aria-label="删除配队${escapeHtml(t.name)}" title="删除配队"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/></svg></button></div>`).join('');
  const quickTitle=document.querySelector('.v2-current-preview h2');if(quickTitle)quickTitle.textContent=current?.name??'当前配队';
  v2RefreshRecovery();v2SyncQuickPosition();
}
function v2ApplyFilter(){
  if(!v2UI.ready)return;
  const query=normalizePresetSearch(document.getElementById('v2-search').value);
  const role=state.roles[v2UI.role];let shown=0;
  editor.querySelectorAll(`.role[data-role="${v2UI.role}"] .record`).forEach(record=>{
    const entry=record.querySelector('[data-list]');
    const item=role[entry.dataset.list][Number(entry.dataset.index)];
    const values=[recordName(role,entry.dataset.list,item),item.name,...(item.tags??[]),item.note,item.referenceText].filter(value=>typeof value==='string'&&value);
    record.hidden=Boolean(query)&&!values.some(value=>Number.isFinite(presetRank(value,query)));
    if(!record.hidden&&entry.dataset.list===v2UI.section)shown++;
  });
  document.getElementById('v2-no-match').hidden=v2UI.section==='stats'||shown>0;
}
function v2AfterRender(){
  if(!v2UI.ready)return;
  const labels={stats:'出伤面板',cards:'卡组构筑',events:'伤害事件',buffs:'存档增益'};
  document.getElementById('v2-section-title').textContent=labels[v2UI.section];
  document.getElementById('v2-shell').dataset.section=v2UI.section;
  if(!document.getElementById('v2-frozen-class')){const job=document.createElement('div');job.id='v2-frozen-class';document.getElementById('v2-role-tabs').after(job)}
  document.getElementById('v2-editor-panel').setAttribute('aria-labelledby','v2-section-'+v2UI.section);
  document.querySelectorAll('[data-v2-section]').forEach(button=>{const active=button.dataset.v2Section===v2UI.section;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current')});
  document.getElementById('v2-search').hidden=v2UI.section==='stats';
  document.getElementById('v2-add').hidden=v2UI.section==='stats';
  document.getElementById('v2-add').textContent='＋ 新增'+({cards:'卡牌',events:'事件',buffs:'增益'}[v2UI.section]??'条目');
  document.getElementById('v2-advanced-toggle').hidden=v2UI.section==='stats';
  editor.querySelectorAll('.role[data-role]').forEach(container=>{
    const roleIndex=Number(container.dataset.role);
    container.hidden=roleIndex!==v2UI.role;container.open=true;
    container.querySelector('.role-identity').hidden=v2UI.section!=='stats';
    v2RenderStats(container,state.roles[roleIndex],roleIndex);
    container.querySelectorAll('.role-group').forEach(group=>{
      const suffix=group.dataset.fold.split('-').pop();group.hidden=suffix!==v2UI.section;group.open=true;
      if(['cards','events','buffs'].includes(suffix)){const add=document.createElement('button');add.type='button';add.className='v2-bottom-add';add.dataset.v2BottomAdd=suffix;add.textContent='添加';add.setAttribute('aria-label','添加'+({cards:'卡牌',events:'伤害事件',buffs:'增益'}[suffix]));group.append(add)}
    });
    container.querySelectorAll('.record').forEach((record)=>{
      record.open=true;
      const entry=record.querySelector('.entry[data-list]');
      const key=`${roleIndex}-${entry.dataset.list}-${entry.dataset.index}`;
      const list=entry.dataset.list;
      const tools=document.createElement('div');tools.className='v2-record-tools';
      tools.innerHTML=`<span class="v2-record-name">${escapeHtml(recordName(state.roles[roleIndex],list,state.roles[roleIndex][list][Number(entry.dataset.index)]))}</span><span class="v2-item-actions"><button type="button" data-v2-copy>复制</button><button type="button" data-v2-delete>删除</button></span>`;
      if(state.roles[roleIndex][list][Number(entry.dataset.index)].v2DefaultSource){const linked=document.createElement('small');linked.className='v2-linked-equipment';linked.textContent='默认绑定';tools.querySelector('.v2-record-name').after(linked)}
      if(state.roles[roleIndex][list][Number(entry.dataset.index)].v2EquipmentSource){const linked=document.createElement('small');linked.className='v2-linked-equipment';linked.textContent='装备联动';tools.querySelector('.v2-record-name').after(linked)}
      record.prepend(tools);
      if(list==='buffs'){
        const main=document.createElement('div');main.className='v2-buff-main';
        const timing=document.createElement('div');timing.className='v2-buff-timing';
        const tags=entry.querySelector('.tag-editor');
        const other=document.createElement('div');other.className='v2-buff-extra';
        for(const child of [...entry.children]){
          if(child===tags||child.matches('.remove'))continue;
          const field=child.querySelector('[data-field]')?.dataset.field;
          if(['onlyTurn','coverage','scope'].includes(field))timing.append(child);
          else if(child.matches('.preset-name')||['type','mode','amount','layers'].includes(field))main.append(child);
          else other.append(child);
        }
        timing.prepend(timing.querySelector('[data-field="onlyTurn"]').closest('label'));
        v2RenderBuffMode(main,other,state.roles[roleIndex].buffs[Number(entry.dataset.index)]);
        entry.append(main,timing);if(tags)entry.append(tags);
        if(other.children.length){
          const advanced=document.createElement('details');advanced.className='v2-more';advanced.dataset.v2More=key;advanced.open=v2UI.allAdvanced||v2UI.advanced.has(key);
          advanced.innerHTML='<summary>更多参数与触发说明</summary>';advanced.append(other);entry.append(advanced);
          advanced.hidden=![...other.children].some(child=>!child.hidden&&child.style.display!=='none');
        }
      }else if(list==='events'){
        v2RenderEvent(entry,state.roles[roleIndex],state.roles[roleIndex].events[Number(entry.dataset.index)]);
      }
    });
  });
  v2RefineRecordHeaders();v2RefreshHeader();v2ApplyFilter();v2UpdateShares();v2SyncEventControls();
}
let v2TeamSwitchTimer;
function v2RequestSwitchTeam(id){clearTimeout(v2TeamSwitchTimer);v2TeamSwitchTimer=setTimeout(()=>v2SwitchTeam(id),80)}
function v2SwitchTeam(id){
  if(id===v2UI.activeId)return;
  clearTimeout(v2FoldSaveTimer);
  v2SaveTeams();const team=v2UI.teams.find(t=>t.id===id);if(!team)return;
  if(id!==v2UI.activeId){const previous=v2UI.teams.find(item=>item.id===v2UI.activeId);if(previous)v2UI.previousTeam={name:previous.name,state:structuredClone(state)}}
  state=structuredClone(team.state);migrateWeaponAttack(state.roles);v2MigrateEquipment();v2UI.activeId=id;v2UI.advanced.clear();
  document.getElementById('v2-search').value='';cycles.value=state.cycles;syncCombat();renderEditor();renderSummary();persist();
}
function v2CreateTeam(copy){
  v2SaveTeams();const current=copy?structuredClone(state):initialState();
  const id=makeId();v2UI.teams.push({id,name:copy?(v2UI.teams.find(t=>t.id===v2UI.activeId)?.name??'配队')+' · 副本':'新配队',state:current});
  v2SwitchTeam(id);
}
function v2Boot(){
  const themeLabel=document.createElement('label');themeLabel.className='v2-theme-control';
  themeLabel.innerHTML='<span>配色</span><select id="v2-theme" aria-label="配色预设">'+v2Themes.map(([key,label])=>`<option value="${key}">${label}</option>`).join('')+'</select>';
  document.querySelector('.workspace-nav').append(themeLabel);
  v2BootThemeFiles(themeLabel);
  let theme='mint';try{theme=localStorage.getItem(v2ThemeKey)??theme}catch{}
  v2SetTheme(theme,false);document.getElementById('v2-theme').addEventListener('change',event=>{if(event.target.value==='import'){document.getElementById('v2-theme-file').click();event.target.value=document.body.dataset.v2Theme}else if(event.target.value==='export'){v2ExportTheme();event.target.value=document.body.dataset.v2Theme}else v2SetTheme(event.target.value)});
  v2ReadTeams();
  if(!v2UI.teams.length){const id=makeId();v2UI.teams.push({id,name:v2Title(),state:structuredClone(state)});v2UI.activeId=id}
  if(!v2UI.teams.some(t=>t.id===v2UI.activeId))v2UI.activeId=v2UI.teams[0].id;
  state=structuredClone(v2UI.teams.find(t=>t.id===v2UI.activeId).state);migrateWeaponAttack(state.roles);v2MigrateEquipment();cycles.value=state.cycles;syncCombat();
  v2UI.ready=true;
  const nav=document.querySelector('.workspace-nav');
  const brand=document.createElement('div');brand.className='v2-brand';brand.innerHTML=v2Icon('star')+'<span>卡厄思梦境循环伤害计算器</span><small>2.0</small>';nav.prepend(brand);
  const navTitles={config:['team','队伍编辑'],damage:['chart','伤害分析'],compare:['compare','配队对比'],rift:['rift','S5大龟裂得分']};
  nav.querySelectorAll('[data-view-target]').forEach(button=>{const [icon,label]=navTitles[button.dataset.viewTarget];button.innerHTML=v2Icon(icon)+`<span>${label}</span>`});
  document.querySelectorAll('[data-v2-section]').forEach(button=>{const label={stats:'出伤面板',cards:'卡组构筑',events:'伤害事件',buffs:'存档增益'}[button.dataset.v2Section];button.innerHTML=v2Icon(button.dataset.v2Section)+`<span>${label}</span>`});
  // The original trigger and dialog must both live outside the hidden config view.
  const libraryButton=document.getElementById('open-data-library');libraryButton.innerHTML=v2Icon('library')+'<span>资料库</span>';nav.insertBefore(libraryButton,themeLabel);
  document.body.append(dataLibrary);
  document.getElementById('data-library-title').textContent='资料库';
  dataLibrary.querySelector('p.hint').textContent='查找、编辑并管理增益预设；资料库修改不会自动覆盖已录入的队伍增益。';
  v2BootReferenceLibrary();
  const fileTools=document.querySelector('#config-view > .toolbar');
  fileTools.classList.add('v2-file-toolbar');
  const fileActions=document.createElement('div');fileActions.className='v2-file-actions';fileActions.setAttribute('aria-label','配置文件与角色组合');fileActions.append(fileTools);document.querySelector('.v2-context').append(fileActions);
  const newTeam=document.getElementById('v2-new-team');newTeam.className='v2-new-team-tile';newTeam.innerHTML='<span aria-hidden="true">＋</span><span class="v2-sr-only">新建配队</span>';newTeam.setAttribute('aria-label','新建配队');document.getElementById('v2-team-list').after(newTeam);
  v2ArrangeTeamTools();
  v2SyncNavHeight();window.addEventListener('resize',v2SyncNavHeight);
  if(typeof ResizeObserver==='function')new ResizeObserver(v2SyncNavHeight).observe(document.querySelector('.workspace-nav'));
  if(typeof ResizeObserver==='function')new ResizeObserver(v2SyncQuickPosition).observe(document.querySelector('.v2-context'));
  window.addEventListener('scroll',v2SyncQuickPosition,{passive:true});
  document.getElementById('v2-team-toggle').addEventListener('click',event=>{const folded=document.getElementById('v2-shell').classList.toggle('v2-folded');event.currentTarget.setAttribute('aria-expanded',String(!folded))});
  document.getElementById('v2-role-tabs').addEventListener('click',event=>{const button=event.target.closest('[data-v2-role]');if(!button)return;v2UI.role=Number(button.dataset.v2Role);document.getElementById('v2-search').value='';renderEditor();v2RevealEditorStart()});
  document.querySelector('.v2-sections').addEventListener('click',event=>{const button=event.target.closest('[data-v2-section]');if(!button)return;v2UI.section=button.dataset.v2Section;document.getElementById('v2-search').value='';renderEditor();v2RevealEditorStart()});
  document.getElementById('v2-role-tabs').addEventListener('keydown',event=>v2TabKeys(event,'[data-v2-role]'));
  document.querySelector('.v2-sections').addEventListener('keydown',event=>v2TabKeys(event,'[data-v2-section]'));
  document.getElementById('v2-search').addEventListener('input',v2ApplyFilter);
  document.getElementById('v2-add').addEventListener('click',()=>editor.querySelector(`.role[data-role="${v2UI.role}"] [data-add="${v2UI.section}"]`)?.click());
  document.getElementById('v2-team-list').addEventListener('click',event=>{const copy=event.target.closest('[data-v2-copy-team]');if(copy){v2CopyTeam(copy.dataset.v2CopyTeam);return}const deletion=event.target.closest('[data-v2-delete-team]');if(deletion){v2DeleteTeam(deletion.dataset.v2DeleteTeam);return}const button=event.target.closest('[data-v2-team]');if(button)v2RequestSwitchTeam(button.dataset.v2Team)});
  document.getElementById('v2-new-team').addEventListener('click',()=>v2CreateTeam(false));
  document.getElementById('v2-clone-team').addEventListener('click',()=>v2CreateTeam(true));
  document.getElementById('v2-team-name').addEventListener('change',event=>{const team=v2UI.teams.find(t=>t.id===v2UI.activeId);if(team)team.name=event.target.value.trim()||v2Title();v2SaveTeams()});
  document.getElementById('v2-advanced-toggle').addEventListener('click',event=>{v2UI.allAdvanced=!v2UI.allAdvanced;event.currentTarget.setAttribute('aria-pressed',String(v2UI.allAdvanced));event.currentTarget.textContent=v2UI.allAdvanced?'收起参数':'展开参数';editor.querySelectorAll('.v2-more').forEach(details=>details.open=v2UI.allAdvanced)});
  editor.addEventListener('toggle',event=>{const key=event.target.dataset.v2More;if(!key)return;if(event.target.open)v2UI.advanced.add(key);else v2UI.advanced.delete(key)},true);
  editor.addEventListener('click',event=>{
    const button=event.target.closest('[data-v2-copy],[data-v2-delete]');if(!button)return;event.preventDefault();event.stopImmediatePropagation();
    const record=button.closest('.record');if(button.hasAttribute('data-v2-delete')){record.querySelector('[data-remove]')?.click();return}const entry=record.querySelector('[data-list]');const index=Number(entry.dataset.index),list=entry.dataset.list;const role=state.roles[Number(entry.closest('[data-role]').dataset.role)];
    const item=structuredClone(role[list][index]);if(list==='cards')item.id=makeId();
    if(list==='buffs')for(const key of Object.keys(item))if(/^(attached|generated|detached)/.test(key)||key==='v2EquipmentSource'||key.startsWith('v2Default')||key==='v2ExclusiveGroup'||key==='v2Stacking')delete item[key];
    role[list].splice(index+1,0,item);renderEditor();renderSummary();persist();
  },true);
  document.getElementById('v2-frozen').addEventListener('wheel',event=>{
    if(event.ctrlKey||!event.deltaY)return;
    const panel=document.getElementById('v2-editor-panel');
    event.preventDefault();
    panel.scrollTop+=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?panel.clientHeight:1);
  },{passive:false});
  v2BootFoldControls();v2BootEquipment();v2BootEventControls();v2BootListControls();v2BootTeamRecovery();v2BootDamageAnalysis();
  v2SaveTeams();
}

function v2UpdateShares(result=v2UI.shareResult){
  v2UI.shareResult=result;
  if(v2UI.ready)v2RefreshHeader();
  if(!v2UI.ready)return;
  editor.querySelectorAll('.record').forEach(record=>{
    const entry=record.querySelector('[data-list]');if(!entry)return;
    const owner=Number(entry.closest('[data-role]').dataset.role),index=Number(entry.dataset.index),list=entry.dataset.list;
    const name=record.querySelector('.v2-record-name');if(name)name.textContent=recordName(state.roles[owner],list,state.roles[owner][list][index]);
    const tools=record.querySelector('.v2-record-tools');
    tools.classList.toggle('v2-damage-title',list==='events');
    if(list!=='events')return;
    const event=result?.groups[owner]?.events[index];
    const share=result?.selectedTotal>0?Math.max(0,Math.min(100,100*(event?.total??0)/result.selectedTotal)):0;
    tools.style.setProperty('--v2-share',share+'%');
    let label=tools.querySelector('.v2-share-label');if(!label){label=document.createElement('small');label.className='v2-share-label';name.after(label)}
    label.textContent=result?share.toFixed(1)+'%':'—';label.title='占全队当前速览回合'+(state.combat?.mode==='points'?'伤害':'倍率');
  });
}

function v2RoleClass(role){
  const owner=resolveCardOwner(role.name);const canonical={'妮娅':'尼娅','娜迦':'娜嘉','达利安':'达莉安'};
  return v2Assets.roleClasses[owner]??v2Assets.roleClasses[canonical[role.name]??role.name];
}
function v2NeedsDefense(role){
  return ['vanguard','controller'].includes(v2RoleClass(role))||role.events.some(event=>event.damageStat==='defense')||role.cards.some(card=>cardVersion(card)?.effects?.some(effect=>effect.damageStat==='defense'));
}
function v2RenderStats(container,role,index){
  const identity=container.querySelector('.role-identity');
  const job=v2Assets.classes[v2RoleClass(role)];
  const badge=document.createElement('div');badge.className='v2-class-badge';badge.innerHTML=job?`<img src="${job.icon}" alt=""><span>${escapeHtml(job.name)}</span>`:'<span>职业未识别</span>';if(index===v2UI.role){const canonical={'妮娅':'尼娅','娜迦':'娜嘉','达利安':'达莉安'},owner=resolveCardOwner(role.name);const attribute=v2Assets.attributes[v2Assets.roleAttributes[owner]??v2Assets.roleAttributes[canonical[role.name]??role.name]];const badges=document.getElementById('v2-frozen-class');badges.replaceChildren();if(attribute){const attr=document.createElement('div');attr.className='v2-class-badge v2-attribute-badge';attr.dataset.attribute=attribute.name;attr.innerHTML=`<img src="${attribute.icon}" alt=""><span>${escapeHtml(attribute.name)}</span>`;badges.append(attr)}badges.append(badge)}
  const group=container.querySelector(`[data-fold="${index}-stats"]`),grid=group.querySelector('.stat-grid');
  const primary=['atk','partnerAtk','foodAtk','weaponAtk','crit','critDamage','element',['ranger','hunter'].includes(v2RoleClass(role))?'extra':'dot'];
  if(v2NeedsDefense(role))primary.push('def','partnerDef','foodDef','weaponDef');
  const main=document.createElement('div');main.className='stat-grid v2-basic-stats';
  const advanced=document.createElement('details');advanced.className='v2-stat-more';advanced.dataset.v2StatMore=String(index);advanced.open=v2UI.statExpanded?.has(index)??false;
  advanced.innerHTML='<summary>其他属性</summary><div class="stat-grid"></div>';const extra=advanced.lastElementChild;
  const labels=new Map([...grid.children].filter(child=>child.matches('label')).map(child=>[child.querySelector('[data-field]')?.dataset.field,child]));
  for(const key of primary){const label=labels.get(key);if(label){main.append(label);labels.delete(key)}}
  labels.delete('weakness');
  for(const label of labels.values())extra.append(label);
  for(const key of ['weaponAtk','weaponDef']){const label=main.querySelector(`[data-field="${key}"]`)?.closest('label')??extra.querySelector(`[data-field="${key}"]`)?.closest('label');if(label)label.firstChild.nodeValue=key==='weaponAtk'?'装备固定攻击力':'装备固定防御力'}
  const potentials=document.createElement('div');potentials.className='v2-potential-row';
  potentials.innerHTML=[['potentialStart','基础卡牌潜能等级'],['potentialUnique','独有卡牌潜能等级'],['potentialNeutral','中立卡牌潜能等级']].map(([key,label])=>field(label,key,role[key]??0,'number','min="0" max="10" step="1"')).join('');
  const equipment=document.createElement('div');equipment.className='v2-equipment';
  equipment.innerHTML='<span class="v2-equipment-label">装备</span>'+['weapon','armor','accessory'].map(slot=>{const selected=v2Assets.equipment.find(item=>item.id===role.v2Equipment?.[slot]?.id);const label={weapon:'武器',armor:'护甲',accessory:'饰品'}[slot];return `<button type="button" data-v2-equipment="${slot}" data-v2-owner="${index}" aria-label="选择${label}" title="${escapeHtml(selected?.name??'选择'+label)}">${selected?`<img src="${v2Assets.icons[selected.icon]}" alt="${escapeHtml(selected.name)}">`:'<span aria-hidden="true">＋</span>'}<small>${label}</small></button>`}).join('');
  identity.append(equipment);grid.replaceWith(main,potentials,advanced);group.querySelectorAll(':scope > p.hint').forEach(node=>node.remove());
}
function v2EquipmentEffects(item){
  if(item.assault&&!item.reviewedDefaults)return [];
  return (item.effects??[]).map(effect=>({...effect,...(builtinEdits.get(effectKey(effect))??{})}));
}
function v2LinkEquipment(role,slot,item){
  role.buffs=role.buffs.filter(buff=>buff.v2EquipmentSource?.slot!==slot);
  if(!item)return;
  const signature=buff=>JSON.stringify([buff.name,buff.type,buff.amount,buff.scope??'self',buff.tags??[],buff.mode??'fixed',buff.layers??1,buff.coverage??100,buff.onlyTurn??'']);
  for(const effect of v2EquipmentEffects(item)){
    if(role.buffs.some(buff=>!buff.v2EquipmentSource&&signature(buff)===signature(effect)))continue;
    role.buffs.push({...structuredClone(effect),...(/不可叠加/.test(item.description)?{v2Stacking:'nonstack'}:{}),v2EquipmentSource:{slot,id:item.id,key:effectKey(effect)}});
  }
}
function v2MigrateEquipment(){
  for(const role of state.roles)for(const [slot,gear] of Object.entries(role.v2Equipment??{})){
    if(gear.tier==='6')gear.tier='5';
    const item=v2Assets.equipment.find(item=>item.id===gear.id);if(!item)continue;
    if(/不可叠加/.test(item.description))for(const buff of role.buffs)if(buff.v2EquipmentSource?.id===item.id&&buff.v2EquipmentSource?.slot===slot)buff.v2Stacking='nonstack';
    if(item.assault){if(item.reviewedDefaults){if(!gear.reviewedDefaultsVersion){v2LinkEquipment(role,slot,item);gear.reviewedDefaultsVersion=1}}else role.buffs=role.buffs.filter(buff=>!(buff.v2EquipmentSource?.slot===slot&&buff.v2EquipmentSource?.id===gear.id));gear.effectsLinked=true;continue}
    if(gear.effectsLinked)continue;
    v2LinkEquipment(role,slot,item);gear.effectsLinked=true;
  }
}
function v2BootEquipment(){
  const dialog=document.createElement('dialog');dialog.id='v2-equipment-dialog';dialog.className='v2-equipment-dialog';
  dialog.innerHTML='<div class="v2-equip-head"><h2 id="v2-equip-title">选择装备</h2><button type="button" data-v2-equip-close aria-label="关闭装备选择">关闭</button></div><div class="v2-equip-controls"><input type="search" id="v2-equip-search" aria-label="搜索装备" placeholder="名称、全拼或首字母"><label>掉落档位<select id="v2-equip-tier"></select></label><button type="button" id="v2-equip-clear">卸下此槽</button></div><div class="v2-equip-body"><div id="v2-equip-results"></div><section id="v2-equip-preview" aria-live="polite"></section></div><div class="v2-equip-footer"><span class="hint">装备效果按已核对的增益预设添加；触发回合、覆盖率和层数可在存档增益调整。</span><button type="button" id="v2-equip-confirm" disabled>装备并添加增益</button></div>';
  document.body.append(dialog);dialog.setAttribute('aria-labelledby','v2-equip-title');
  let owner=0,slot='weapon',pending=null;
  const tier=document.getElementById('v2-equip-tier');
  function statValue(item,level){const key={weapon:'atk',armor:'def',accessory:'hp'}[item.slot];return v2Assets.qualityStats[item.rarityKey]?.[key]?.[Number(level)-1]??null}
  function preview(item){pending=item;const label={weapon:'攻击',armor:'防御',accessory:'生命值'}[item.slot];tier.innerHTML=[1,2,3,4,5].map(id=>`<option value="${id}">${id}档 · ${label}${statValue(item,id)??'待核对'}</option>`).join('');tier.value='5';
    const effects=v2EquipmentEffects(item);document.getElementById('v2-equip-preview').innerHTML=`<img class="v2-preview-icon" src="${v2Assets.icons[item.icon]}" alt=""><h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.rarity)} · 五档 · ${label}${statValue(item,5)??'待核对'}${item.assault?' · 出击装备':''}</p><p class="v2-effect-description">${escapeHtml(v2EquipmentDescription(item))}</p><h4>${item.assault&&!item.reviewedDefaults?'出击增益待核对，暂不自动添加':'将添加的增益（'+effects.length+'条）'}</h4>${effects.length?effects.map(effect=>`<p>${escapeHtml(effect.name)} · ${escapeHtml(buffTypes.find(([key])=>key===effect.type)?.[1]??'增益')} ${effect.amount}${effect.tags?.length?' · '+escapeHtml(effect.tags.join('、')):''}</p>`).join(''):item.assault?'<p class="hint">基础属性仍按品质及所选档位填入。</p>':'<p class="hint">没有已核对的伤害增益，保留效果预览，不生成占位增益。</p>'}`;document.getElementById('v2-equip-confirm').disabled=false;document.getElementById('v2-equip-confirm').textContent=item.assault&&!item.reviewedDefaults?'装备（增益待核对）':'装备并添加增益';
  }
  function results(){const query=document.getElementById('v2-equip-search').value;const items=v2Assets.equipment.filter(item=>item.slot===slot&&Number.isFinite(presetRank(item.name,query))).sort((a,b)=>Number(a.assault)-Number(b.assault)||presetRank(a.name,query)-presetRank(b.name,query)||a.name.localeCompare(b.name,'zh'));document.getElementById('v2-equip-results').innerHTML=items.length?items.map(item=>`<button type="button" data-v2-equip-id="${item.id}" aria-pressed="${pending?.id===item.id}"><img src="${v2Assets.icons[item.icon]}" alt=""><span>${escapeHtml(item.name)}<small>${escapeHtml(item.rarity)}${item.assault?' · 出击／增益待核对':''}</small></span></button>`).join(''):'<p class="hint">没有匹配装备</p>'}
  function select(item){const role=state.roles[owner];role.v2Equipment??={};role.v2EquipmentManualSlots??={};role.v2EquipmentManualSlots[slot]=true;const chosenTier=tier.value||item?.defaultTier||'5';if(item)role.v2Equipment[slot]={id:item.id,tier:chosenTier,effectsLinked:true,manual:true};else delete role.v2Equipment[slot];const value=item?statValue(item,chosenTier):0;if(slot==='weapon'&&value!==null)role.weaponAtk=value;if(slot==='armor'&&value!==null)role.weaponDef=value;v2LinkEquipment(role,slot,item);dialog.close();renderEditor();renderSummary();persist()}
  editor.addEventListener('click',event=>{const button=event.target.closest('[data-v2-equipment]');if(!button)return;owner=Number(button.dataset.v2Owner);slot=button.dataset.v2Equipment;pending=null;tier.innerHTML='<option value="5">请先选择装备</option>';document.getElementById('v2-equip-title').textContent='选择'+({weapon:'武器',armor:'护甲',accessory:'饰品'}[slot]);document.getElementById('v2-equip-search').value='';document.getElementById('v2-equip-preview').innerHTML='<p class="hint">点击左侧装备预览效果，再确认选用。</p>';document.getElementById('v2-equip-confirm').disabled=true;results();dialog.showModal()});
  dialog.querySelector('[data-v2-equip-close]').addEventListener('click',()=>dialog.close());
  document.getElementById('v2-equip-search').addEventListener('input',results);
  document.getElementById('v2-equip-clear').addEventListener('click',()=>select(null));
  document.getElementById('v2-equip-confirm').addEventListener('click',()=>{if(pending)select(pending)});
  document.getElementById('v2-equip-results').addEventListener('click',event=>{const button=event.target.closest('[data-v2-equip-id]');if(button){preview(v2Assets.equipment.find(item=>item.id===button.dataset.v2EquipId));results()}});
  v2UI.statExpanded=new Set();editor.addEventListener('toggle',event=>{if(!event.target.hasAttribute('data-v2-stat-more'))return;const index=Number(event.target.dataset.v2StatMore);if(event.target.open)v2UI.statExpanded.add(index);else v2UI.statExpanded.delete(index)},true);
  editor.addEventListener('change',event=>{if(event.target.matches('.role-identity [data-field="name"]'))renderEditor()});
}

function v2PotentialFactor(role,event){if(event.tags?.includes('固定伤害'))return 1;const key={start:'potentialStart',unique:'potentialUnique',neutral:'potentialNeutral'}[event.potentialCategory];return 1+(key?Number(role[key]??0)*.02:0)}
function v2RenderEvent(entry,role,event){
  entry.classList.add('v2-event-entry');
  const first=document.createElement('div');first.className='v2-event-main';
  const second=document.createElement('div');second.className='v2-event-secondary';
  const get=key=>entry.querySelector(`[data-field="${key}"]`)?.closest('label');
  const name=get('name'),card=get('cardId'),rate=get('rate'),count=get('count'),turn=get('onlyTurn'),stat=get('damageStat'),category=get('potentialCategory'),conditional=get('conditionalRate');
  const tags=entry.querySelector('.tag-editor'),weakness=entry.querySelector('.weakness-toggle'),remove=entry.querySelector('[data-remove]');
  entry.querySelector('[data-source-search]')?.closest('label').remove();
  const select=card.querySelector('select');select.hidden=true;
  const search=document.createElement('input');search.type='search';search.dataset.v2CardSearch='';search.autocomplete='off';search.placeholder='搜索关联卡牌、全拼或首字母';search.setAttribute('role','combobox');search.setAttribute('aria-label','搜索关联卡牌');search.setAttribute('aria-expanded','false');search.setAttribute('aria-controls','v2-event-card-menu');search.value=select.selectedOptions[0]?.textContent??'';card.append(search);
  rate.firstChild.nodeValue='基础倍率（含潜能，%）';rate.querySelector('input').dataset.v2EffectiveRate='';
  stat.firstChild.nodeValue='伤害基础';stat.classList.add('v2-damage-stat-switch');stat.querySelector('select').hidden=true;const segment=document.createElement('span');segment.className='v2-stat-segment';segment.dataset.value=event.damageStat??'attack';stat.append(segment);for(const [value,text] of [['attack','攻击力'],['defense','防御力']]){const button=document.createElement('button');button.type='button';button.dataset.v2DamageStat=value;button.textContent=text;button.setAttribute('aria-pressed',String((event.damageStat??'attack')===value));segment.append(button)}
  first.append(name,card,rate,count);category.hidden=true;conditional.hidden=true;second.append(turn,stat,category,conditional);if(weakness){weakness.querySelector('input').hidden=true;const button=document.createElement('button');button.type='button';button.dataset.v2WeaknessToggle='';weakness.childNodes.forEach(node=>{if(node.nodeType===3)node.textContent=''});weakness.append(button);second.append(weakness);}
  entry.querySelectorAll('.event-reference-panel').forEach(node=>node.remove());
  entry.replaceChildren(first,second,tags,remove);
  v2GroupAutoTags(tags,event);
}
function v2SyncEventControls(){
  if(!v2UI.ready)return;
  editor.querySelectorAll('.v2-event-entry').forEach(entry=>{
    const role=state.roles[Number(entry.closest('[data-role]').dataset.role)],event=role.events[Number(entry.dataset.index)];
    entry.querySelectorAll('[data-v2-damage-stat]').forEach(button=>button.setAttribute('aria-pressed',String((event.damageStat??'attack')===button.dataset.v2DamageStat)));
    const input=entry.querySelector('[data-v2-effective-rate]');const raw=event.rateMode==='card'?followedRate(event,role):event.rate;
    if(input&&document.activeElement!==input){input.value=raw==null?'':String(Number((raw*v2PotentialFactor(role,event)).toFixed(6)));input.removeAttribute('title')}
    const conditional=entry.querySelector('[data-field="conditionalRate"]')?.closest('label');if(conditional)conditional.hidden=true;
    entry.querySelector('.v2-stat-segment').dataset.value=event.damageStat??'attack';
    const weak=entry.querySelector('[data-field="weakness"]');weak.disabled=!v2WeaknessEligible(event);weak.closest('label').title=weak.disabled?'只有卡牌伤害可享受弱点伤害':'';weak.checked=!weak.disabled&&Boolean(event.weakness??role.weakness);const weakButton=entry.querySelector('[data-v2-weakness-toggle]');weakButton.disabled=weak.disabled;weakButton.setAttribute('aria-pressed',String(weak.checked));weakButton.textContent=weak.checked?'关闭弱点伤害':'启用弱点伤害';
  });
  const bulk=document.getElementById('v2-all-weakness');if(!bulk)return;bulk.closest('label').hidden=v2UI.section!=='events';
  const role=state.roles[v2UI.role],values=role.events.filter(v2WeaknessEligible).map(event=>event.weakness??role.weakness??false);bulk.disabled=!values.length;bulk.checked=values.length?values.every(Boolean):false;bulk.indeterminate=values.some(Boolean)&&!values.every(Boolean);const bulkButton=document.getElementById('v2-bulk-weakness-button');bulkButton.disabled=bulk.disabled;bulkButton.setAttribute('aria-pressed',String(bulk.checked));bulkButton.textContent=bulk.checked?'关闭弱点伤害':'启用弱点伤害';
}
function v2BootEventControls(){
  const label=document.createElement('label');label.className='v2-bulk-weakness';label.innerHTML='<input type="checkbox" id="v2-all-weakness" hidden><button type="button" id="v2-bulk-weakness-button">启用弱点伤害</button>';document.querySelector('.v2-work-toolbar').append(label);
  label.querySelector('button').addEventListener('click',event=>{event.preventDefault();const input=label.querySelector('input');input.checked=!input.checked;input.dispatchEvent(new Event('change',{bubbles:true}))});
  label.querySelector('input').addEventListener('change',event=>{const role=state.roles[v2UI.role];role.weakness=event.target.checked;role.events.filter(v2WeaknessEligible).forEach(item=>item.weakness=event.target.checked);renderEditor();renderSummary();persist()});
  for(const type of ['input','change']){
    editor.addEventListener(type,event=>{const input=event.target;if(input.matches('.role [data-field]')&&!input.closest('[data-list]')&&['atk','def','weaponAtk','weaponDef'].includes(input.dataset.field)&&input.value==='')input.value='0'},true);
    editor.addEventListener(type,event=>{const input=event.target;if(!input.matches('[data-v2-effective-rate]'))return;event.stopImmediatePropagation();if(!input.value||!Number.isFinite(input.valueAsNumber)||!input.validity.valid)return;const entry=input.closest('[data-list]'),role=state.roles[Number(entry.closest('[data-role]').dataset.role)],item=role.events[Number(entry.dataset.index)];item.rate=input.valueAsNumber/v2PotentialFactor(role,item);delete item.rateMode;renderSummary();persist();},true);
    editor.addEventListener(type,v2SyncEventControls);
  }
  editor.addEventListener('focusout',event=>{if(event.target.matches('[data-v2-effective-rate]'))queueMicrotask(v2SyncEventControls)});
  editor.addEventListener('click',event=>{const segment=event.target.closest('.v2-stat-segment');if(!segment)return;const button=event.target.closest('[data-v2-damage-stat]');const select=segment.closest('label').querySelector('select');select.value=select.value==='attack'?'defense':'attack';select.dispatchEvent(new Event('change',{bubbles:true}))});
  editor.addEventListener('click',event=>{const button=event.target.closest('[data-v2-weakness-toggle]');if(!button||button.disabled)return;event.preventDefault();const input=button.closest('label').querySelector('[data-field="weakness"]');input.checked=!input.checked;input.dispatchEvent(new Event('change',{bubbles:true}))});
  const menu=document.createElement('div');menu.id='v2-event-card-menu';menu.className='v2-event-card-menu';menu.setAttribute('role','listbox');menu.hidden=true;document.body.append(menu);
  let active=null,choices=[],cursor=0;
  function close(){menu.hidden=true;active?.setAttribute('aria-expanded','false');active=null}
  function show(input,query=''){active=input;const entry=input.closest('[data-list]'),role=state.roles[Number(entry.closest('[data-role]').dataset.role)];choices=[{id:'',name:'无关联卡牌'},...eventSourceCards(role)].filter(card=>Number.isFinite(presetRank(card.sourceLabel||card.name||'',query))).sort((a,b)=>presetRank(a.sourceLabel||a.name,query)-presetRank(b.sourceLabel||b.name,query));cursor=0;menu.innerHTML=choices.length?choices.map((card,index)=>`<button type="button" role="option" data-v2-card-option="${index}">${escapeHtml(card.sourceLabel||card.name||'未命名卡牌')}</button>`).join(''):'<p>没有匹配卡牌</p>';const rect=input.getBoundingClientRect();menu.style.left=rect.left+'px';menu.style.top=(rect.bottom+4)+'px';menu.style.width=Math.max(280,rect.width)+'px';menu.hidden=false;input.setAttribute('aria-expanded','true')}
  function choose(index){if(!active||!choices[index])return;const select=active.closest('label').querySelector('[data-field="cardId"]');select.value=choices[index].id;close();select.dispatchEvent(new Event('change',{bubbles:true}));}
  editor.addEventListener('click',event=>{if(event.target.matches('[data-v2-card-search]'))show(event.target)});
  editor.addEventListener('input',event=>{if(event.target.matches('[data-v2-card-search]'))show(event.target,event.target.value)});
  editor.addEventListener('keydown',event=>{if(!event.target.matches('[data-v2-card-search]'))return;if(event.key==='Escape'){close();return}if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();if(menu.hidden)show(event.target);else cursor=(cursor+(event.key==='ArrowDown'?1:-1)+choices.length)%Math.max(1,choices.length);menu.querySelectorAll('button').forEach((button,i)=>button.setAttribute('aria-selected',String(i===cursor)))}if(event.key==='Enter'&&!menu.hidden){event.preventDefault();choose(cursor)}});
  menu.addEventListener('click',event=>{const button=event.target.closest('[data-v2-card-option]');if(button)choose(Number(button.dataset.v2CardOption))});
  document.addEventListener('pointerdown',event=>{if(!menu.contains(event.target)&&event.target!==active)close()});
  document.getElementById('v2-editor-panel').addEventListener('scroll',close,{passive:true});
}

function v2WeaknessEligible(event){const tags=tagsFrom(event.tags);return tags.includes('卡牌伤害')&&!tags.includes('固定伤害')}

function v2ActorAttribute(role){
  const canonical={'妮娅':'尼娅','娜迦':'娜嘉','达利安':'达莉安'};const owner=resolveCardOwner(role.name);
  return v2Assets.attributes[v2Assets.roleAttributes[owner]??v2Assets.roleAttributes[canonical[role.name]??role.name]]?.name;
}

function v2RenderBuffMode(main,other,buff){
  const mode=main.querySelector('[data-field="mode"]');mode.hidden=true;
  const picker=document.createElement('select');picker.dataset.v2BuffMode='';picker.setAttribute('aria-label','增益生效方式');
  const selected=buffMode(buff)==='growth'?(buff.start==='next'?'growth-next':'growth-current'):buffMode(buff);
  picker.innerHTML=options([['fixed','固定数值'],['layers','层数堆叠'],['growth-current','成长（当回合）'],['growth-next','成长（下回合）']],selected);mode.after(picker);
  const start=other.querySelector('[data-growth-start]');if(start){start.hidden=true;start.style.display='none'}
  const cap=other.querySelector('[data-growth-cap]');if(cap){cap.hidden=buffMode(buff)!=='growth';cap.style.display=cap.hidden?'none':'';main.insertBefore(cap,main.querySelector('[data-field="amount"]').closest('label'))}
  main.classList.toggle('v2-buff-counted',['layers','growth'].includes(buffMode(buff)));
}
function v2BootListControls(){
  editor.addEventListener('change',event=>{const select=event.target.closest('[data-v2-buff-mode]');if(!select)return;const entry=select.closest('[data-list]'),role=state.roles[Number(entry.closest('[data-role]').dataset.role)],buff=role.buffs[Number(entry.dataset.index)];
    buff.type=plainBuffType(buff.type);buff.mode=select.value.startsWith('growth-')?'growth':select.value;
    if(buff.mode==='growth')buff.start=select.value==='growth-next'?'next':'current';if(buff.mode==='layers')buff.layers??=1;
    renderEditor();renderSummary();persist();
  });
  editor.addEventListener('click',event=>{const button=event.target.closest('[data-v2-bottom-add]');if(!button)return;const list=button.dataset.v2BottomAdd;button.closest('[data-role]').querySelector(`[data-add="${list}"]`).click()});
}

function v2ArrangeTeamTools(){
  const context=document.querySelector('.v2-context'),info=document.createElement('div');info.className='v2-current-team';info.append(document.querySelector('.v2-team-name'),document.getElementById('v2-counts'));context.insertBefore(info,context.querySelector('.v2-file-actions'));
  document.getElementById('mix-config').textContent='从多份配置组合配队';
  const heading=document.querySelector('#v2-teams h3'),header=document.createElement('div');header.className='v2-sidebar-head';heading.before(header);header.append(heading);
  const clone=document.getElementById('v2-clone-team');clone.textContent='';clone.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="7" y="7" width="14" height="14" rx="2"/><path d="M17 7V3H3v14h4"/></svg>';clone.setAttribute('aria-label','复制当前配队');clone.title='复制当前配队';header.append(clone);
  const status=document.getElementById('config-status');header.after(status);status.setAttribute('role','status');
  let timer;new MutationObserver(()=>{clearTimeout(timer);if(status.textContent.trim())timer=setTimeout(()=>status.textContent='',4500)}).observe(status,{childList:true,characterData:true,subtree:true});
}
function v2DeleteTeam(id){
  v2SaveTeams();const index=v2UI.teams.findIndex(team=>team.id===id);if(index<0)return;
  v2UI.deletedTeams.push({team:structuredClone(v2UI.teams[index]),index});v2UI.deletedTeams=v2UI.deletedTeams.slice(-10);
  const wasActive=id===v2UI.activeId;if(wasActive)v2UI.previousTeam={name:v2UI.teams[index].name,state:structuredClone(state)};v2UI.teams.splice(index,1);
  if(!v2UI.teams.length)v2UI.teams.push({id:makeId(),name:'新配队',state:initialState()});
  if(wasActive)v2SwitchTeam(v2UI.teams[Math.min(index,v2UI.teams.length-1)].id);else v2SaveTeams();
}

function v2CopyTeam(id){
  v2SaveTeams();const source=v2UI.teams.find(team=>team.id===id);if(!source)return;
  const copy={id:makeId(),name:source.name+' · 副本',state:structuredClone(source.state)};v2UI.teams.splice(v2UI.teams.indexOf(source)+1,0,copy);v2SwitchTeam(copy.id);
}
function v2RefreshRecovery(){
  const box=document.getElementById('v2-restore-team');if(!box)return;
  const last=v2UI.deletedTeams.at(-1);box.hidden=!last;if(last)box.textContent='↶ 恢复「'+last.team.name+'」';
}
function v2RestoreTeam(){
  v2SaveTeams();const record=v2UI.deletedTeams.pop();if(!record)return;
  if(v2UI.teams.some(team=>team.id===record.team.id))record.team.id=makeId();
  v2UI.teams.splice(Math.min(record.index,v2UI.teams.length),0,record.team);v2SwitchTeam(record.team.id);
}
function v2BootTeamRecovery(){
  const restore=document.createElement('button');restore.type='button';restore.id='v2-restore-team';restore.hidden=true;restore.setAttribute('aria-label','恢复最近删除的配队');document.getElementById('v2-new-team').after(restore);restore.addEventListener('click',v2RestoreTeam);
  const current=document.createElement('section');current.className='v2-current-preview';current.append(...floatingDamage.childNodes);floatingDamage.append(current);
  const previous=document.createElement('section');previous.id='v2-previous-preview';previous.className='v2-previous-preview';previous.innerHTML='<h2 id="v2-previous-name">切换配队后显示</h2><p class="hint" id="v2-previous-turn"></p><dl><div><dt id="v2-previous-unit">本回合伤害</dt><dd id="v2-previous-current">—</dd></div><div><dt>截至本回合累计</dt><dd id="v2-previous-total">—</dd></div></dl>';floatingDamage.append(previous);v2RefreshRecovery();
}
function v2UpdatePreviousPreview(){
  const box=document.getElementById('v2-previous-preview');if(!box)return;
  const snapshot=v2UI.previousTeam;if(!snapshot)return;
  const mode=state.combat?.mode??'rate',turn=Number(selectedTurn),end=Math.min(turn,snapshot.state.cycles);
  const display=mode==='points'?value=>format.format(value):pct;
  document.getElementById('v2-previous-name').textContent=snapshot.name;
  document.getElementById('v2-previous-turn').textContent='第 '+turn+' 回合'+(turn>snapshot.state.cycles?' · 循环已结束':'');
  document.getElementById('v2-previous-unit').textContent=mode==='points'?'本回合伤害':'本回合倍率';
  if(end>10000){document.getElementById('v2-previous-current').textContent=document.getElementById('v2-previous-total').textContent='—';return}
  let cache=v2UI.previousQuickCache;
  if(!cache||cache.snapshot!==snapshot||cache.mode!==mode||cache.turn!==turn){
    const result=calculate(snapshot.state.roles,end,end,{...combatDefaults,...snapshot.state.combat,mode});
    cache=v2UI.previousQuickCache={snapshot,mode,turn,current:turn>snapshot.state.cycles?0:result.selectedTotal,total:result.total};
  }
  document.getElementById('v2-previous-current').textContent=display(cache.current);document.getElementById('v2-previous-total').textContent=display(cache.total);
}
