"""Build the 2.1 runtime without changing the v2 storage or JSON format."""
import re

def upgrade(source):
    s=source
    def patch(a,b):
        nonlocal s
        if s.count(a)!=1:
            raise ValueError("Unexpected build input: "+a[:90])
        s=s.replace(a,b)
    patch('${role[list].map((item,i) => {','${(index===v2UI.role && list===v2UI.section ? role[list] : []).map((item,i) => {')
    patch('    const hits = rate === null ? 0 : count;', '''    const hits = rate === null ? 0 : count;
        // Non-detail callers consume only the total. Preserve off-turn explanations.
        if (!explain && hits === 0) return {total:0};''')
    patch('  const share = value => selectedTotal === 0',"""  if(document.body.dataset.view!=='damage'){
        floatingCurrent.textContent=display(selectedTotal);
        floatingTotal.textContent=display(renderCumulativeBreakdown(result.sources,display));
        v2UpdateShares(result);
        v2UpdatePreviousPreview();
        return;
      }
      const share = value => selectedTotal === 0""")
    s=s.replace('v2SwitchTeam(id),80)','v2SwitchTeam(id),35)')
    patch('function calculate(roles, cycles, selectedTurn = 1, combat) {',"""

    const layers=[];
    function layer(name,limit,bytes){
     const map=new Map(),stats={name,hits:0,miss:0,size:0,bytes:0,clear(){map.clear();this.bytes=this.size=0}};
     layers.push(stats);
     return (key,make)=>{

       if(map.has(key)){stats.hits++;const entry=map.get(key);map.delete(key);map.set(key,entry);return entry.value}
       stats.miss++;
       const value=make();
       // Bound retained work by entry count and estimated cost, not repeated JSON text.
       const weight=key.length*2+(name==='team'?value.groups.reduce((n,g)=>n+g.events.reduce((v,e)=>v+1800+480*e.detail.applied.length,0),0)+64*(value.turns?.length||0):
         name==='rate'?480+480*(value.applied?.length||0):name==='raw'?600:32);
       if(weight>bytes)return value;
       while(map.size>=limit||stats.bytes+weight>bytes){
         const oldest=map.keys().next().value;stats.bytes-=map.get(oldest).weight;map.delete(oldest)
       }
       map.set(key,{weight,value});stats.bytes+=weight;stats.size=map.size;return value
     };
    }
    const teamCache=layer('team',4,10000000),rateCache=layer('rate',900,4200000),
     rawCache=layer('raw',900,1200000),matchCache=layer('tags',3200,1100000),groupsCache=layer('buffs',32,2000000);
    let groupSerial=0;
    function calculate(roles,cycles,selectedTurn=1,combat){
     const followed=roles.map(r=>r.events.map(e=>e.rateMode==='card'?followedRate(e,r):null));
     const key=JSON.stringify([roles,cycles,selectedTurn,combat,combatDefaults,followed,roles.map(r=>v2ActorAttribute(r))]);
     const result=teamCache(key,()=>{
       const copy=structuredClone(roles);
       copy.forEach((r,i)=>r.events.forEach((e,j)=>{
         if(e.rateMode==='card'){e.rate=followed[i][j];delete e.rateMode}
       }));
       return computeTeam(copy,cycles,selectedTurn,combat&&structuredClone(combat));
     });

     return result;
    }
    function computeTeam(roles, cycles, selectedTurn = 1, combat) {""")
    patch('  const buffBoundaries = buffsByRole.map',"""  // Only the full, immutable role lists are interned. Raid subsets bypass this cache.
      const ids=new Map(buffsByRole.map(list=>[list,groupsCache(JSON.stringify(list),()=>++groupSerial)]));
      const buffBoundaries = buffsByRole.map""")
    line=next(l for l in s.splitlines() if 'const result = eventDamage({...event,actorAttribute:' in l)
    patch(line,'    const input = '+line.split('eventDamage(')[1].split('},buffs')[0]+"""};
        const run=()=>eventDamage(input,buffs,turn,explain);
        const result=ids.has(buffs)?rateCache(JSON.stringify([ids.get(buffs),input,turn,explain]),run):run();""")
    start=s.index('  const eligible=buffs.filter')
    end=s.index('  const supply=',start)
    test=s[s.index('tagsFrom(b.tags??[])',start):end].strip()[:-2]
    s=s[:start]+"""  const signature=JSON.stringify(tags);
      const eligible=buffs.filter(b=> (!b.turnRanges||b.turnRanges.some(([a,z])=>cycle>=a&&cycle<=z))&&
        matchCache(signature+'|'+JSON.stringify(b.tags??[]),()=>"""+test+"""));
    """+s[end:]
    start=s.index('  const attackPercent =',s.index('function hitPoints('))
    end=s.index('  const finalDamage =',start)
    fields='raw,expected,attack,attackPercent,actorDefense,defensePercent,damageStat,damageBase,rawCrit,chance,criticalMultiplier,element,extraFactor,dotFactor'
    attrs=sorted(set(re.findall(r'role\.([a-zA-Z]+)',s[start:end])))
    s=s[:start]+"""  const key=JSON.stringify([rate,event.damageStat,event.tags,combat.correction,statBonus,"""+','.join('role.'+a for a in attrs)+"""]);
      const {"""+fields+"""}=rawCache(key,()=>{
    """+s[start:end]+"""  return {"""+fields+"""};
      });
    """+s[end:]

    patch("卡厄思梦境循环伤害计算器 2.0</title>", "卡厄思梦境循环伤害计算器 2.1</title>")
    patch("<small>2.0</small>", "<small>2.1</small>")
    patch("卡厄思梦境 2.0'", "卡厄思梦境 2.1'")
    return s
