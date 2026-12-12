const v2CollapsedAnalysisRoles=new Set();
function v2BootDamageAnalysis(){
  const outer=document.getElementById('damage-summary-panel'),panel=outer.querySelector('section.panel'),original=panel.querySelector(':scope > details');
  const details=document.createElement('div');details.append(...original.childNodes);original.replaceWith(details);
  panel.classList.add('v2-analysis-panel');details.classList.add('v2-analysis-shell');
  const oldHeading=document.getElementById('summary-title'),heading=document.createElement('h2');heading.id=oldHeading.id;heading.textContent='伤害分析（aDPS分析）';oldHeading.replaceWith(heading);
  const controls=document.createElement('div');controls.id='v2-analysis-controls';controls.className='v2-analysis-controls';
  const fields=document.createElement('div');fields.className='v2-analysis-fields';
  const cycleLabel=document.getElementById('cycles').closest('label');cycleLabel.firstChild.nodeValue='循环回合数';cycleLabel.classList.add('v2-analysis-cycles');
  fields.append(cycleLabel,document.getElementById('damage-mode').closest('label'),document.getElementById('defense').closest('label'));
  const mitigation=document.createElement('label');mitigation.className='v2-analysis-mitigation';mitigation.innerHTML='实际承伤系数<output id="v2-defense-factor"></output>';fields.append(mitigation,document.getElementById('correction').closest('label'));
  const notes=document.createElement('details');notes.className='v2-analysis-notes';notes.open=true;notes.innerHTML='<summary>计算说明</summary>';details.querySelectorAll(':scope > p.hint:not(#status)').forEach(node=>notes.append(node));
  const recalc=document.getElementById('recalculate');recalc.hidden=true;controls.append(fields,notes,details.querySelector('.turn-picker'),recalc);
  details.querySelectorAll(':scope > .toolbar').forEach(node=>node.remove());
  const scroll=document.createElement('div');scroll.id='v2-analysis-scroll';scroll.className='v2-analysis-scroll';
  scroll.append(...[document.getElementById('summary'),details.querySelector('.damage-chart'),document.getElementById('status')].filter(Boolean));
  const raidPanel=[...outer.children].find(node=>node!==panel);if(raidPanel)scroll.append(raidPanel);
  details.append(controls,scroll);
  v2BootAnalysisTeams();
  const makeCollapse=(nodes,className)=>{
    const wrap=document.createElement('div'),inner=document.createElement('div');
    wrap.className='v2-analysis-collapse '+className;inner.className='v2-analysis-collapse-inner';
    inner.append(...nodes);wrap.append(inner);return wrap;
  };
  const parameterCollapse=makeCollapse([heading,fields],'v2-analysis-parameters');
  const noteCollapse=makeCollapse([notes],'v2-analysis-description');
  controls.prepend(parameterCollapse,noteCollapse);
  let compression=0;
  const updateCompression=()=>{
    const description=Math.min(1,compression/120),parameters=Math.max(0,(compression-120)/120);
    for(const [wrap,progress] of [[noteCollapse,description],[parameterCollapse,parameters]]){
      wrap.style.gridTemplateRows=(1-progress)+'fr';wrap.firstElementChild.style.opacity=String(1-progress);wrap.inert=progress===1;
    }
    details.style.setProperty('--v2-collapse-progress',description);
    details.classList.toggle('v2-analysis-compact',compression===240);
  };
  const advance=delta=>{
    if(delta>0){
      const consumed=Math.min(delta,240-compression);compression+=consumed;
      updateCompression();if(delta>consumed)scroll.scrollTop+=delta-consumed;
    }else{
      const consumed=Math.min(-delta,scroll.scrollTop);scroll.scrollTop-=consumed;
      compression=Math.max(0,compression+delta+consumed);updateCompression();
    }
  };
  details.addEventListener('wheel',event=>{
    if(event.ctrlKey||!event.deltaY)return;
    event.preventDefault();advance(event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?scroll.clientHeight:1));
  },{passive:false});
  // Scrollbar dragging and keyboard scrolling also keep the header collapsed over results.
  scroll.addEventListener('scroll',()=>{if(scroll.scrollTop>0&&compression<240){compression=240;updateCompression()}},{passive:true});
  let touchY;
  details.addEventListener('touchstart',event=>{touchY=event.touches.length===1?event.touches[0].clientY:undefined},{passive:true});
  details.addEventListener('touchmove',event=>{
    if(touchY===undefined||event.touches.length!==1||event.target.closest('input,select,button,a'))return;
    const next=event.touches[0].clientY;event.preventDefault();advance(touchY-next);touchY=next;
  },{passive:false});
  summary.addEventListener('click',event=>{
    if(event.target.closest('button,a,input,select'))return;
    const cell=event.target.closest('td,th'),row=cell?.parentElement;
    if(!row||cell!==row.firstElementChild)return;
    cell.querySelector('[data-v2-analysis-role],[data-damage-detail]')?.click();
  });
  summary.addEventListener('click',event=>{const button=event.target.closest('[data-v2-analysis-role]');if(!button)return;const index=Number(button.dataset.v2AnalysisRole);if(v2CollapsedAnalysisRoles.has(index))v2CollapsedAnalysisRoles.delete(index);else v2CollapsedAnalysisRoles.add(index);v2ApplyAnalysisFolds()});
  new MutationObserver(v2DecorateRaidContributions).observe(raidResults,{childList:true,subtree:true});
}
function v2ApplyAnalysisFolds(){
  summary.querySelectorAll('[data-v2-analysis-role]').forEach(button=>{const folded=v2CollapsedAnalysisRoles.has(Number(button.dataset.v2AnalysisRole));button.setAttribute('aria-expanded',String(!folded));button.querySelector('.v2-fold-arrow').textContent=folded?'▸':'▾'});
  summary.querySelectorAll('[data-v2-analysis-owner]').forEach(row=>{const folded=v2CollapsedAnalysisRoles.has(Number(row.dataset.v2AnalysisOwner));row.hidden=folded||(row.classList.contains('damage-detail')&&!openDamageDetails.has(row.id.replace('damage-detail-','')))});
}
function v2AfterDamageSummary(result){
  const output=document.getElementById('v2-defense-factor');if(!output)return;
  const coefficient=890/(890+Number(state.combat?.defense??0));output.textContent='×'+coefficient.toFixed(4)+' · 减伤 '+(100*(1-coefficient)).toFixed(2)+'%';
  const chartHead=document.querySelector('.damage-chart .chart-head');
  if(chartHead){
    let titleGroup=chartHead.querySelector('.v2-chart-heading');
    if(!titleGroup){titleGroup=document.createElement('div');titleGroup.className='v2-chart-heading';titleGroup.append(document.getElementById('chart-title'));chartHead.prepend(titleGroup)}
    const caption=document.querySelector('#chart > p.hint');
    if(caption){titleGroup.querySelector('p')?.remove();titleGroup.append(caption)}
  }
  if(!result)return;
  const table=summary.querySelector(':scope > .table-wrap > table');if(!table)return;const rows=[...table.tBodies[0].rows];let owner=-1;
  for(const row of rows){
    const eventButton=row.querySelector('[data-damage-detail]');
    if(eventButton){const [index]=eventButton.dataset.damageDetail.split('-').map(Number);row.dataset.v2AnalysisOwner=String(index);row.classList.add('v2-analysis-event');const model=result.groups[index].events.find(event=>event.id===eventButton.dataset.damageDetail);const share=result.selectedTotal?100*model.total/result.selectedTotal:0;row.style.setProperty('--v2-row-share',Math.max(0,Math.min(100,share))+'%')}
    else if(row.classList.contains('damage-detail')){
      row.dataset.v2AnalysisOwner=String(owner);const id=row.id.replace('damage-detail-',''),model=contributionEvents.get(id)?.event;
      row.querySelectorAll('.damage-metrics > div').forEach(metric=>{const label=metric.querySelector('dt').textContent;if(['潜能倍率加成','条件追加倍率','伤害基础'].includes(label)||(model?.hit.damageStat==='defense'?['局内攻击力','局内百分比攻击力']:['局内防御力']).includes(label))metric.remove()});
      if(model?.hit.damageStat==='defense'){const metric=document.createElement('div');metric.innerHTML='<dt>局内百分比防御力</dt><dd>'+pct(model.hit.defensePercent)+'</dd>';row.querySelector('.damage-metrics').append(metric)}
    }else{
      owner++;row.classList.add('v2-analysis-event');row.style.setProperty('--v2-row-share',(result.selectedTotal?Math.max(0,Math.min(100,100*result.groups[owner].total/result.selectedTotal)):0)+'%');const cell=row.querySelector('th');if(!cell)continue;const image=v2Portrait(state.roles[owner]);cell.innerHTML=`<button type="button" class="v2-analysis-role" data-v2-analysis-role="${owner}" aria-expanded="true"><span class="v2-fold-arrow">▾</span>${image?`<img src="${image}" alt="">`:''}<strong>${escapeHtml(result.groups[owner].name)}小计</strong></button>`;
    }
  }
  v2ApplyAnalysisFolds();
  document.querySelectorAll('#cumulative-breakdown tbody tr').forEach(row=>{const cell=row.lastElementChild;const share=Number(cell.textContent.replace(/[%,，\s]/g,''));if(Number.isFinite(share)){row.classList.add('v2-analysis-event');row.style.setProperty('--v2-row-share',Math.max(0,Math.min(100,share))+'%')}});
  v2DecorateRaidContributions();
}
function v2DecorateRaidContributions(){
  raidResults.querySelectorAll('[data-raid-event] table').forEach(table=>{
    if(table.dataset.v2Ranked)return;table.dataset.v2Ranked='true';const detail=table.closest('[data-raid-event]'),model=raidDetailContext?.events.get(detail.dataset.raidEvent)?.event;
    if(!model)return;const body=table.tBodies[0],rows=[...body.rows],baseline=rows.shift();
    const value=row=>Number(row.cells[2].textContent.replace(/[^0-9.\-]/g,''))||0;
    rows.sort((a,b)=>value(b)-value(a));body.replaceChildren(baseline,...rows);
    const th=document.createElement('th');th.textContent='占事件贡献';table.tHead.rows[0].append(th);
    for(const row of [baseline,...rows]){const ratio=model.total?100*value(row)/model.total:0;const cell=document.createElement('td');cell.textContent=pct(ratio);row.append(cell);row.classList.add('v2-analysis-event');row.style.setProperty('--v2-row-share',Math.max(0,Math.min(100,ratio))+'%')}
    if(table.tFoot){table.tFoot.rows[0].cells[0].colSpan=3;const cell=table.tFoot.rows[0].insertCell();cell.textContent=model.total?'100%':'—';table.tFoot.rows[0].cells[0].colSpan=2;}
  });
}

function v2BootAnalysisTeams(){
 const side=document.createElement('aside');side.id='v2-analysis-teams';side.innerHTML='<h3>本机配队</h3><div class="v2-analysis-team-list"></div>';
 document.getElementById('damage-summary-panel').prepend(side);
 const source=document.getElementById('v2-team-list'),list=side.querySelector('div');
 const refresh=()=>{list.innerHTML=source.innerHTML};refresh();new MutationObserver(refresh).observe(source,{childList:true});
 side.addEventListener('click',event=>{const button=event.target.closest('[data-v2-team]');if(button)v2RequestSwitchTeam(button.dataset.v2Team)});
 const pull=document.createElement('button');pull.type='button';pull.id='v2-compare-local';pull.textContent='读取本机配队';document.getElementById('compare-add-current').after(pull);
 pull.onclick=()=>{v2SaveTeams();for(const team of v2UI.teams){const existing=compareTeams.find(t=>t.v2LocalTeamId===team.id),snapshot={label:team.name,roles:structuredClone(team.state.roles),v2LocalTeamId:team.id};if(existing)Object.assign(existing,snapshot);else compareTeams.push(snapshot)}renderComparison();compareStatus.textContent='已读取 '+v2UI.teams.length+' 支本机配队（含当前编辑）';};
}
