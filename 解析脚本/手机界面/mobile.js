(() => {
  const byId=id=>document.getElementById(id),nav=document.querySelector('.workspace-nav');
  const mobile=window.matchMedia?.('(max-width:900px)')??{matches:false,addEventListener(){}},moves=[];
  const makeButton=(id,text)=>{const button=document.createElement('button');button.type='button';button.id=id;button.textContent=text;button.className='m-control';return button};
  function dialog(id,title){const element=document.createElement('dialog');element.id=id;element.className='m-drawer';const head=document.createElement('div');head.className='m-drawer-head';const heading=document.createElement('h2');heading.textContent=title;const close=makeButton(id+'-close','关闭');close.addEventListener('click',()=>element.close());head.append(heading,close);const body=document.createElement('div');body.className='m-drawer-body';element.append(head,body);document.body.append(element);element.addEventListener('click',event=>{if(event.target===element){const box=element.getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)element.close()}});return {element,body}}
  const menu=dialog('m-menu','页面与配色'),teams=dialog('m-teams','本机配队'),files=dialog('m-files','配置文件'),quick=dialog('m-quick','伤害速览');
  const menuButton=makeButton('m-menu-button','☰ 菜单');nav.append(menuButton);menuButton.onclick=()=>menu.element.showModal();
  const pageName=document.createElement('span');pageName.id='m-page-name';nav.append(pageName);
  const fileButton=makeButton('m-files-button','配置 ⋯');document.querySelector('.v2-context').append(fileButton);fileButton.onclick=()=>files.element.showModal();
  const roleControl=document.createElement('label');roleControl.id='m-role-control';roleControl.innerHTML='<span class="v2-sr-only">当前角色</span><select id="m-role-select" aria-label="切换角色"></select>';byId('v2-role-tabs').before(roleControl);
  const roleSelect=byId('m-role-select');roleSelect.addEventListener('change',()=>byId('v2-role-'+roleSelect.value)?.click());
  const quickButton=makeButton('m-quick-button','伤害速览');document.body.append(quickButton);quickButton.onclick=()=>quick.element.showModal();
  const teamToggle=byId('v2-team-toggle');teamToggle.addEventListener('click',event=>{if(!mobile.matches)return;event.preventDefault();event.stopImmediatePropagation();teams.element.showModal()},{capture:true});
  byId('v2-team-list').addEventListener('click',event=>{if(mobile.matches&&event.target.closest('[data-v2-team]'))teams.element.close()});
  document.querySelectorAll('[data-view-target]').forEach(button=>button.addEventListener('click',()=>{menu.element.close();update()}));
  byId('open-data-library').addEventListener('click',()=>menu.element.close());
  function move(node,target){if(!node)return;const placeholder=document.createComment('mobile layout anchor');node.before(placeholder);moves.push({node,placeholder});target.append(node)}
  let openedItem=null,recordContext='';
  function mobileEditors(){
    const context=v2UI.activeId+':'+v2UI.role+':'+v2UI.section;
    if(context!==recordContext){openedItem=null;recordContext=context}
    byId('roles').querySelectorAll('.role[data-role]').forEach(container=>{
      const role=state.roles[Number(container.dataset.role)],identity=container.querySelector('.role-identity');
      if(mobile.matches&&identity){
        let portrait=identity.querySelector('.m-identity-portrait');
        if(!portrait){portrait=document.createElement('div');portrait.className='m-identity-portrait';identity.prepend(portrait)}
        const src=v2Portrait(role);
        if(portrait.dataset.owner!==role.name||portrait.dataset.hasImage!==String(Boolean(src))){
          portrait.replaceChildren();if(src){const image=document.createElement('img');image.src=src;image.alt=resolveCardOwner(role.name)||role.name;portrait.append(image)}else portrait.textContent=(role.name||'角色').slice(0,1);
          portrait.dataset.owner=role.name;portrait.dataset.hasImage=String(Boolean(src));
        }
      }
      container.querySelectorAll('.record').forEach(record=>{
        const summary=record.querySelector(':scope>summary'),tools=record.querySelector('.v2-record-tools'),entry=record.querySelector('[data-list]');if(!summary||!tools||!entry)return;
        const item=role[entry.dataset.list][Number(entry.dataset.index)];
        if(mobile.matches){
          if(tools.parentNode!==summary)summary.replaceChildren(tools);
          record.open=item===openedItem;
          if(!record.dataset.mobileFold){record.dataset.mobileFold='true';record.addEventListener('toggle',event=>{
            if(event.target!==record)return;
            if(!mobile.matches){if(record.open)v2DesktopFolded.delete(item);else v2DesktopFolded.add(item);return;}
            if(record.open){openedItem=item;byId('roles').querySelectorAll('.record[open]').forEach(other=>{if(other!==record)other.open=false})}
            else if(openedItem===item)openedItem=null;
          })}
        }else{if(tools.parentNode!==summary)summary.replaceChildren(tools);record.open=!v2DesktopFolded.has(item);if(!record.dataset.desktopFold){record.dataset.desktopFold='true';record.addEventListener('toggle',()=>{if(mobile.matches)return;if(record.open)v2DesktopFolded.delete(item);else v2DesktopFolded.add(item)})}}
      });
    });
  }
  function update(){
    document.body.dataset.mobileSection=v2UI.section;
    const buttons=[...byId('v2-role-tabs').querySelectorAll('[data-v2-role]')];
    const selected=buttons.find(button=>button.getAttribute('aria-selected')==='true');
    const signature=buttons.map(button=>button.dataset.v2Role+':'+button.getAttribute('aria-label')).join('|');
    if(roleSelect.dataset.signature!==signature){roleSelect.replaceChildren(...buttons.map(button=>new Option(button.querySelector('span:not(.v2-avatar-fallback)')?.childNodes[0]?.textContent?.trim()||button.getAttribute('aria-label'),button.dataset.v2Role)));roleSelect.dataset.signature=signature}
    roleSelect.value=selected?.dataset.v2Role??'0';
    pageName.textContent=document.querySelector('[data-view-target][aria-current=page] span')?.textContent??'队伍编辑';
    quickButton.textContent='第 '+byId('floating-turn-number').textContent+' 回合 · '+byId('floating-current').textContent+'　⌃';
    mobileEditors();
  }
  let active=false;
  function layout(){
    if(mobile.matches===active)return;active=mobile.matches;openedItem=null;
    document.body.classList.toggle('m-active',active);
    if(active){
      document.querySelectorAll('.workspace-nav>[data-view-target]').forEach(node=>move(node,menu.body));move(byId('open-data-library'),menu.body);move(document.querySelector('.v2-theme-control'),menu.body);
      move(byId('v2-teams'),teams.body);move(document.querySelector('.v2-file-actions'),files.body);move(byId('floating-damage'),quick.body);
    }else{
      [menu,teams,files,quick].forEach(item=>item.element.close());
      for(const {node,placeholder} of moves.reverse()){placeholder.replaceWith(node)}moves.length=0;
    }
    v2SyncNavHeight();update();
  }
  new MutationObserver(update).observe(byId('v2-role-tabs'),{childList:true,subtree:true,attributes:true,attributeFilter:['aria-selected']});
  new MutationObserver(update).observe(byId('floating-current'),{childList:true,characterData:true,subtree:true});
  new MutationObserver(update).observe(byId('floating-turn-number'),{childList:true,characterData:true,subtree:true});
  const afterRender=v2AfterRender;v2AfterRender=function(){afterRender();mobileEditors()};
  mobile.addEventListener('change',layout);layout();update();
})();
