function v2CardTagSignature(role,card){return JSON.stringify([5,role.name,card?.id,card?.libraryId,card?.versionId,card?.name,cardVersion(card)?.keywords])}
function v2LinkedCardTags(event,role,card,currentTags=[]){
  event.v2CardTagSignature=v2CardTagSignature(role,card);
  if(!card)return [];
  const version=cardVersion(card),group=cardLibrary[card.libraryId];
  const name=group?.name||card.name||'',owner=resolveCardOwner(role.name);
  const rhythm=owner==='泰妮布里雅'&&(name.startsWith('节奏')||version?.keywords?.some(word=>word.includes('节奏')));
  let tags=[...currentTags];
  if(rhythm){tags=tags.filter(tag=>tag!==name&&tag!=='节奏'&&!tag.startsWith('节奏：'));tags.push('节奏卡牌','基础攻击','基础卡牌');if(name.includes('琶音'))tags.push('琶音')}
  else if(name)tags.push(name);
  if(version?.potentialCategory==='start'||group?.sourceSort==='SORT_START'){tags.push('基础卡牌');if(version?.type==='CARD_ATK')tags.push('基础攻击')}
  tags.push(...(version?.keywords??[]).filter(word=>typeof word==='string'&&word));
  if(/极光剑|追踪箭|弩炮/.test(name))tags.push('额外攻击');
  const cost=String(version?.cost??'');
  if(/^\d+$/.test(cost)&&Number(cost)>=2)tags.push('原费用≥2');
  // Trust explicit generation parents, rather than the _cre naming convention alone.
  if(version?.derivedEvidence?.parentCardIds?.length)tags.push('衍生卡牌');
  return [...new Set(tags.map(v2NormalizeTagGroup))];
}
function v2NormalizeTagGroup(value){return String(value).replace(/(^|[|｜])(\s*[!！]?\s*)额外伤害(?=\s*([|｜]|$))/g,'$1$2额外攻击').replace(/(^|[|｜])(\s*[!！]?\s*)花信[·：:-](涌动|逐风|盛放)(?=\s*([|｜]|$))/g,'$1$2花信')}
function v2MigrateLinkedCardTags(){
  for(const role of state.roles)for(const item of [...(role.events??[]),...(role.buffs??[]),...(role.cards??[])])if(item.tags)item.tags=[...new Set(tagEntries(item.tags).map(v2NormalizeTagGroup))];
  for(const role of state.roles)for(const event of role.events){
    const old=event.autoCardTags??[],card=eventSourceCard(role,event.cardId);
    if(!card){if(old.length){event.tags=tagEntries(event.tags).filter(tag=>!old.includes(tag.trim()));event.autoCardTags=[]}continue}
    if(event.v2CardTagSignature===v2CardTagSignature(role,card))continue;
    const version=cardVersion(card),attribute=reviewedRoleAttributes[resolveCardOwner(role.name)];
    const generated=['卡牌伤害',...(attribute?[attribute]:[]),...(version&&/^\d+$/.test(String(version.cost))?[version.cost+'费']:[]),
      ...(version?.keywords?.some(word=>word.includes('竞技场'))?['竞技场卡牌']:[]),...(version?.keywords?.some(word=>word.includes('弹药'))?['弹药卡牌']:[])];
    for(const tag of [...new Set(buffPresets.flatMap(effect=>effect.tags??[]))]){
      const bound=/^费用([≤≥])(\d+)$/.exec(tag);if(bound&&/^\d+$/.test(String(version?.cost))&&(bound[1]==='≤'?Number(version.cost)<=Number(bound[2]):Number(version.cost)>=Number(bound[2])))generated.push(tag);
    }
    event.autoCardTags=v2LinkedCardTags(event,role,card,generated);
    event.tags=[...new Set([...tagEntries(event.tags).filter(tag=>!old.includes(tag.trim())&&tag.trim()!=='卡牌伤害'),...event.autoCardTags])];
  }
}
