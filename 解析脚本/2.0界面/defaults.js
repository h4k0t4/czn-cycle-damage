/* Reviewed defaults. Generated entries retain source identity; manual overrides survive refreshes. */
let v2DefaultConfig={...v2Assets.defaultBindings,bindings:{...v2Assets.memoryBindings,...v2Assets.defaultBindings.bindings}};
function v2BootDefaults(){
 let changed=false;for(const effect of [...customEffects,...builtinEdits.values()])if(effect.tags){const tags=[...new Set(tagEntries(effect.tags).map(v2NormalizeTagGroup))];if(JSON.stringify(tags)!==JSON.stringify(effect.tags)){effect.tags=tags;changed=true}}
 if(changed)try{localStorage.setItem(customEffectKey,JSON.stringify({customEffects,builtinEdits:[...builtinEdits]}))}catch{}
 v2BootCardFamilies();
}

function v2SyncDefaults(){
  if(!v2DefaultConfig)return;
  for(const role of state.roles){
    role.buffs??=[];role.v2DefaultSeen??={};
    const owner=resolveCardOwner(role.name),id=v2Assets.characterIds[owner];
    v2ApplyRolePotentialDefaults(role,id);
    for(const card of role.cards??[])if(v2SeasonAliases.has(card.libraryId))card.libraryId=v2SeasonAliases.get(card.libraryId);
    const wanted=new Map();
    const add=(key,copies=1,instance='role')=>{const record=v2DefaultConfig.bindings[key];if(!record||record.status==='none')return;
      for(const binding of record.effects??[]){if(binding.application!=='default')continue;
        const source=key+':'+instance+':'+binding.id,effect=structuredClone(binding.effect);
        effect.v2Stacking=binding.stacking??(['layers','growth'].includes(effect.mode)?'sum':'nonstack');
        effect.v2DefaultCopies=effect.v2Stacking==='sum'?copies:(copies>0?1:0);
        // Store editable total stacks. Fixed and growth effects still scale by copies.
        if(effect.v2Stacking==='sum' && buffMode(effect)==='layers'){
          effect.layers=(effect.layers??1)*copies;
          effect.v2DefaultCopies=1;
        }
        if(/^潜能07[·・\s]/.test(effect.name))effect.v2ExclusiveGroup='potential07:'+effect.type;
        effect.v2DefaultSource={key:source,signature:JSON.stringify([binding,copies])};wanted.set(source,effect);
      }
    };
    if(id)add('role:'+id);
    for(const card of role.cards??[])if(card.versionId)add('card:'+card.versionId,Math.max(0,Number(card.copies??1)),card.id);
    role.buffs=role.buffs.filter(b=>!b.v2DefaultSource||wanted.has(b.v2DefaultSource.key));
    for(const [key,effect]of wanted){
      const existing=role.buffs.find(b=>b.v2DefaultSource?.key===key);
      const signature=effect.v2DefaultSource.signature;
      if(existing){
        // Card quantity follows the deck; edited amplitude, scope, coverage and tags remain editable.
        // Older saves stored per-card stacks. Migrate both the value and its edit baseline once.
        if(buffMode(effect)==='layers' && effect.v2Stacking==='sum'){
          for(const entry of [existing,existing.v2DefaultBaseline]){
            if(entry && buffMode(entry)==='layers' && entry.v2DefaultCopies>1){
              entry.layers=(entry.layers??1)*entry.v2DefaultCopies;
              entry.v2DefaultCopies=1;
            }
          }
        }
        existing.v2DefaultCopies=effect.v2DefaultCopies;
        if(existing.v2DefaultSource.signature!==signature){
          const baseline=existing.v2DefaultBaseline??{};
          for(const field of ['name','type','amount','scope','mode','layers','coverage','tags','onlyTurn','start','v2Stacking','v2ExclusiveGroup'])if(JSON.stringify(existing[field])===JSON.stringify(baseline[field])){
            if(effect[field]===undefined)delete existing[field];else existing[field]=structuredClone(effect[field]);
          }
          existing.v2DefaultSource=effect.v2DefaultSource;existing.v2DefaultBaseline=structuredClone(effect);
        }
      }else if(!role.v2DefaultSeen[key]){
        const manual=role.buffs.some(b=>!b.v2DefaultSource&&b.name===effect.name&&b.type===effect.type&&b.amount===effect.amount&&(b.scope??'self')===(effect.scope??'self'));
        if(!manual)role.buffs.push({...effect,v2DefaultBaseline:structuredClone(effect)});
      }
      role.v2DefaultSeen[key]=true;
    }
    // Removed cards may later be added back as new instances.
    for(const key of Object.keys(role.v2DefaultSeen))if(!wanted.has(key))delete role.v2DefaultSeen[key];
    if(id){
      role.v2DefaultEquipmentSeen??={};
      role.v2Equipment??={};
      for(const [slot,gear]of Object.entries(v2DefaultConfig.equipmentDefaults?.[id]??{})){
        const equipmentKey=id+':'+slot,existing=role.v2Equipment[slot],seen=role.v2DefaultEquipmentSeen[equipmentKey];
        const standard={weapon:['eq_pub_038','eq_pub_039'],armor:['eq_p_sec_006','eq_pub_020'],accessory:['eq_sec_012','eq_g05_007']};
        const legacyAutomatic=existing&&seen&&!existing.manual&&standard[slot]?.includes(existing.id);
        if(role.v2EquipmentManualSlots?.[slot]||existing?.manual)continue;
        if(existing&&existing.id===gear.id&&String(existing.tier)===String(gear.tier)){if(legacyAutomatic)existing.defaultFor=id;continue}
        if(existing&&!existing.defaultFor&&!legacyAutomatic)continue;
        if(!existing&&seen)continue;
        role.v2DefaultEquipmentSeen[equipmentKey]=true;
        const item=v2Assets.equipment.find(e=>e.id===gear.id&&e.slot===slot);if(!item)continue;
        const stat={weapon:'atk',armor:'def',accessory:'hp'}[slot],value=v2Assets.qualityStats[item.rarityKey]?.[stat]?.[Number(gear.tier)-1];
        role.v2Equipment[slot]={id:item.id,tier:String(gear.tier),effectsLinked:true,defaultFor:id};
        if(slot==='weapon'&&value!=null)role.weaponAtk=value;if(slot==='armor'&&value!=null)role.weaponDef=value;
        v2LinkEquipment(role,slot,item);
      }
      // No configured equipment yet: allow a later import to fill blank slots.
      if(Object.keys(v2DefaultConfig.equipmentDefaults?.[id]??{}).length)role.v2DefaultEquipmentOwner=id;
    }
  }
}
function v2ResolveBuffs(event,buffs,cycle,tags){
  const eligible=buffs.filter(b=> (!b.turnRanges||b.turnRanges.some(([a,z])=>cycle>=a&&cycle<=z))&&tagsFrom(b.tags??[]).every(group=>group.split(/[|｜]/).some(term=>{
    term=term.trim();const neg=/^[!！]/.test(term),tag=tagsFrom([neg?term.slice(1).trim():term])[0];return Boolean(tag)&&(neg?!tags.includes(tag):tags.includes(tag));
  })));
  const supply=b=>{const stacks=buffMode(b)==='growth'?Math.min(b.maxStacks??Infinity,Math.max(0,cycle-(b.start==='next'?1:0))):buffMode(b)==='layers'?(b.layers??1):1;return b.amount*(b.coverage??100)/100*stacks*(b.v2DefaultCopies??1)};
  const maxima=new Map();
  for(const b of eligible){const group=b.v2ExclusiveGroup??(/^潜能07[·・\s]/.test(b.name)?'potential07:'+b.type:b.v2Stacking==='nonstack'?b.name+'\0'+b.type:null);if(group&&(!maxima.has(group)||supply(b)>supply(maxima.get(group))))maxima.set(group,b)}
  const chosen=eligible.filter(b=>{const group=b.v2ExclusiveGroup??(/^潜能07[·・\s]/.test(b.name)?'potential07:'+b.type:b.v2Stacking==='nonstack'?b.name+'\0'+b.type:null);return !group||maxima.get(group)===b});
  const morale=chosen.filter(b=>b.name==='士气'),total=morale.reduce((n,b)=>n+Math.max(0,supply(b)),0),scale=total>400?400/total:1;
  const coreTotal=chosen.filter(b=>b.name==='破碎核心').reduce((n,b)=>n+Math.max(0,supply(b)),0),coreScale=coreTotal>24?24/coreTotal:1;
  return chosen.map(b=>({...b,tags:b.tags??[],amount:b.amount*(b.v2DefaultCopies??1)*(b.name==='士气'?scale:b.name==='破碎核心'?coreScale:1),v2DefaultCopies:1}));
}
