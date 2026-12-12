"""Build 2.1 at the existing local path to retain browser storage."""
import json
import re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
UI=Path(__file__).parent/'2.0界面'
source=(ROOT/'解析脚本/2.0界面/calculator-base.html').read_text(encoding='utf-8')
source=source.replace('<title>卡厄思梦境 · 循环伤害计算器</title>','<title>卡厄思梦境 · 循环伤害计算器 2.0</title>')
source=source.replace('const storageKey = "czn-three-role-cycle-v1";','const storageKey = "czn-three-role-cycle-v2";')
source=source.replace('localStorage.getItem(storageKey)','(localStorage.getItem(storageKey) ?? localStorage.getItem("czn-three-role-cycle-v1"))')
source=source.replace('const customEffectKey = "czn-cycle-damage-custom-effects-v1";','const customEffectKey = "czn-cycle-damage-v2-custom-effects-v1";')
source=source.replace('localStorage.getItem(customEffectKey)','(localStorage.getItem(customEffectKey) ?? localStorage.getItem("czn-cycle-damage-custom-effects-v1"))')
source=source.replace('const riftStorageKey = "','const riftStorageKey = "v2-')
source=source.replace('</head>','<style>\n'+(UI/'workspace.css').read_text(encoding='utf-8')+'\n</style>\n</head>')
shell=(UI/'workspace.html').read_text(encoding='utf-8')
source=source.replace('<div id="roles" class="roles"></div>',shell)
portraits={}
def load(name):
    return json.loads((ROOT/'资料库'/(name+'.json')).read_text(encoding='utf-8'))
payload=load('assets')
portraits=load('portraits')
reviewed_effects={'presets':load('effects')}
source=re.sub(r'/\*CLIENT_EFFECTS\*/.*?/\*CLIENT_EFFECTS_END\*/',lambda match:'/*CLIENT_EFFECTS*/'+json.dumps(reviewed_effects['presets'],ensure_ascii=False,separators=(',',':'))+'/*CLIENT_EFFECTS_END*/',source,flags=re.S)
disabled_legacy={name for name,disabled in payload['defaultBindings'].get('legacyCardDecisions',{}).items() if disabled is True}
if disabled_legacy:
    match=re.search(r'const cardPresets = (\[.*?\]);',source,re.S)
    if match:
        names=json.loads(match[1]);source=source[:match.start(1)]+json.dumps([name for name in names if name not in disabled_legacy],ensure_ascii=False)+source[match.end(1):]
# Worksheet-only metadata and a duplicate full library are not read by the
# calculator. Retain complete originals in the editable review JSON files.
payload['defaultBindings']={key:value for key,value in payload['defaultBindings'].items()
    if key in {'bindings','equipmentDefaults','equipmentDefaultsRevision','legacyCardDecisions'}}
source=source.replace("potentialStart:5,potentialUnique:10,potentialNeutral:5","potentialStart:10,potentialUnique:10,potentialNeutral:5")
js='const v2Assets = '+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+';\nconst v2Portraits = '+json.dumps(portraits,ensure_ascii=False,separators=(',',':'))+';\n'+(UI/'palette.js').read_text(encoding='utf-8')+'\n'+(UI/'themes.js').read_text(encoding='utf-8')+'\n'+(UI/'card-tags.js').read_text(encoding='utf-8')+'\n'+(UI/'workspace.js').read_text(encoding='utf-8')+'\n'+(UI/'analysis.js').read_text(encoding='utf-8')+'\n'+(UI/'defaults.js').read_text(encoding='utf-8')+'\n'+(UI/'reference-library.js').read_text(encoding='utf-8')+'\n'+(UI/'refinements.js').read_text(encoding='utf-8')
source=source.replace('  state.roles.forEach(hydrateRoleCards);','  v2MigrateEquipment();\n  state.roles.forEach(hydrateRoleCards);')
source=source.replace("  const toggle = container.querySelector('.stat-grid [data-field=\"weakness\"]');","  const toggle = container.querySelector('.stat-grid [data-field=\"weakness\"]');\n  if (!toggle) return;")
# Initialize the UI definitions before the existing initial render calls.
source=source.replace('const initialState = () => ({',js+'\nconst initialState = () => ({')
source=source.replace('  editor.querySelectorAll("[data-role]").forEach((container,index) => syncRoleWeakness(container,state.roles[index]));',
    '  editor.querySelectorAll("[data-role]").forEach((container,index) => syncRoleWeakness(container,state.roles[index]));\n  v2AfterRender();')
source=source.replace('    localStorage.setItem(storageKey, JSON.stringify(state));','    localStorage.setItem(storageKey, JSON.stringify(state));\n    v2SaveTeams();')
source=source.replace('renderRift();\nrenderEditor();','v2Boot();\nrenderRift();\nrenderEditor();')
source=source.replace('  floatingTotal.textContent = display(cumulative);','  floatingTotal.textContent = display(cumulative);\n  v2UpdateShares(result);\n  v2UpdatePreviousPreview();\n  v2AfterDamageSummary(result);')
source=source.replace('      floatingCurrent.textContent = floatingTotal.textContent = "—";','      floatingCurrent.textContent = floatingTotal.textContent = "—";\n      v2UpdateShares(null);\n      v2UpdatePreviousPreview();\n      v2AfterDamageSummary(null);')
# Weakness applies only to card damage; preserve saved flags without applying them to other sources.
source=source.replace('  const tags = tagsFrom(event.tags);\n  if (event.weakness', '  const tags = tagsFrom(event.tags);\n  event = {...event,weakness:Boolean(event.weakness) && tags.includes("卡牌伤害") && !tags.includes("固定伤害")};\n  if (!event.weakness) { const index=tags.indexOf("弱点攻击"); if(index>=0) tags.splice(index,1); }\n  if (event.weakness')
source=source.replace('roles:["海德玛丽","妮娅","卡修斯"].map','roles:["","",""].map')
source=source.replace('if (missing.length || state.cycles > 10000)', 'if (state.cycles > 10000)')
source=source.replace('  const tags = tagsFrom(event.tags);','  const tags = tagsFrom(event.tags);\n  if(event.actorAttribute) tags.push(event.actorAttribute+"战员");')
source=source.replace('eventDamage({...event,potentialPercent,','eventDamage({...event,actorAttribute:v2ActorAttribute(role),potentialPercent,')
# The analysis shell is a bounded flex layout, not a native disclosure.
source=source.replace('    damageSummaryPanel.querySelector("details").open = true;', '')

source=source.replace('卡厄思梦境 · 循环伤害计算器 2.0','卡厄思梦境循环伤害计算器 2.0')
source=source.replace('来源：卡厄斯计算器.xlsx「大龟裂分数」页。原表上半校准值为413641；这里默认使用此前讨论的416000，可自行修改。显示总分四舍五入到整数。','来源：bilibili 蓝毛的「卡厄思大龟裂分数计算器」。显示总分四舍五入到整数。')
source=source.replace('依据你提供的计算表拟合估算','依据来源计算器中的数据拟合估算')
source=source.replace('  state.roles.forEach(hydrateRoleCards);','  state.roles.forEach(hydrateRoleCards);\n  v2MigrateLinkedCardTags();')
source=source.replace('  if (card && (!event.name || event.name === event.autoSourceName)) {','  event.autoCardTags=v2LinkedCardTags(event,role,card,event.autoCardTags);\n  if (card && (!event.name || event.name === event.autoSourceName)) {')
# Default bindings are reconciled before editor and calculation refreshes.
source=source.replace('function renderSummary() {','function renderSummary() {\n  v2SyncDefaults();')
source=source.replace('  v2MigrateEquipment();\n  state.roles.forEach(hydrateRoleCards);','  v2SyncDefaults();\n  v2MigrateEquipment();\n  state.roles.forEach(hydrateRoleCards);')
source=source.replace('function v2Boot(){','function v2Boot(){\n  v2BootDefaults();')
source=source.replace('  for (const buff of buffs) {','  buffs=v2ResolveBuffs(event,buffs,cycle,tags);\n  for (const buff of buffs) {',1)
source=source.replace('evaluateBuffs: subset => measure(event,role,subset,turn).total','evaluateBuffs: subset => measure(event,role,subset,turn).total')
source=source.replace('const nonlinear=roles.some','const nonlinear=roles.some(r=>r.buffs.some(b=>b.name==="士气"||b.name==="破碎核心"||b.v2Stacking==="nonstack")) || roles.some')
source=source.replace('((buff.scope ?? "self") === "self" && owner === target) || buff.scope === "role-" + target','((buff.scope ?? "self") === "self" && owner === target) || (buff.scope === "others" && owner !== target) || buff.scope === "role-" + target')
# Unified responsive deliverable; storage stays on the formal desktop keys.
mobile_ui=Path(__file__).parent/'手机界面'
source=source.replace('</head>','<style id="czn-responsive-mobile">'+(mobile_ui/'mobile.css').read_text(encoding='utf-8')+'</style></head>')
source=source.replace('</body>','<script id="czn-mobile-interactions">'+(mobile_ui/'mobile.js').read_text(encoding='utf-8')+'</script></body>')

from runtime_v21 import upgrade
source=upgrade(source)
target=ROOT/'CycleDamage-2.1.html' 
target.write_text(source,encoding='utf-8')
print('Built',target.name,'with',len(portraits),'embedded portraits')
