const v2ThemeTokens=['--v2-bg','--v2-top','--paper','--v2-input','--ink','--muted','--line','--accent','--v2-soft','--v2-selected','--v2-selected-ink','--v2-ring','--v2-danger','--v2-danger-bg','--v2-on-accent','--v2-primary','--v2-primary-ink'];
let v2CustomTheme;
function v2ParseTheme(text){
  let data;
  try{data=JSON.parse(text)}catch{
    data={};for(const line of text.split(/\r?\n/)){const match=line.match(/^\s*(scheme|name|base0[0-9a-f])\s*:\s*["']?([^"'\r\n]+?)["']?\s*$/i);if(match)data[match[1].toLowerCase()]=match[2].trim()}
  }
  if(!data||typeof data!=='object')return v2AutoPalette(data,text);
  if(data.format!=='czn-theme'&&!(data.palette??data).base00)return v2AutoPalette(data,text);
  const palette=data.palette??data;
  const color=value=>{let result=String(value??'');if(/^#[0-9a-f]{3}$/i.test(result))result='#'+[...result.slice(1)].map(x=>x+x).join('');if(!/^#?[0-9a-f]{6}$/i.test(result))throw Error('颜色须为六位十六进制，例如 #7654ED');return '#'+result.replace('#','')};
  let colors,mode=data.mode;
  if(palette.base00){
    const base={};for(let i=0;i<16;i++){const key='base0'+i.toString(16);base[key]=color(palette[key]??palette[key.slice(0,-1)+key.slice(-1).toUpperCase()])}
    const rgb=base.base00.slice(1).match(/../g).map(x=>parseInt(x,16));mode=(rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722)<128?'dark':'light';
    colors=Object.fromEntries(Object.entries({'--v2-bg':'base00','--v2-top':'base00','--paper':'base01','--v2-input':'base00','--ink':'base05','--muted':'base04','--line':'base03','--accent':'base0d','--v2-soft':'base02','--v2-selected':'base02','--v2-selected-ink':'base05','--v2-ring':'base0d','--v2-danger':'base08','--v2-danger-bg':'base02','--v2-on-accent':'base00','--v2-primary':'base0d','--v2-primary-ink':'base00'}).map(([key,value])=>[key,base[value]]));
  }else{
    if(data.format!=='czn-theme'||!data.colors)throw Error('请选择配色 JSON 或 Base16 配色文件');
    colors={};for(const key of v2ThemeTokens){if(!data.colors[key])throw Error('缺少配色项：'+key);colors[key]=color(data.colors[key])}
    if(!['light','dark'].includes(mode))throw Error('mode 须为 light 或 dark');
  }
  return {format:'czn-theme',version:1,name:String(data.name??data.scheme??'自定义配色').slice(0,40),mode,colors};
}
function v2BootThemeFiles(label){
  const picker=label.querySelector('select');
  const custom=new Option('自定义配色','custom');custom.hidden=true;picker.add(custom);picker.add(new Option('导入配色…','import'));picker.add(new Option('导出当前配色…','export'));
  const apply=data=>{v2CustomTheme=data;custom.textContent='自定义 · '+data.name;custom.hidden=false};
  try{const saved=localStorage.getItem('czn-v2-custom-theme-v1');if(saved)apply(v2ParseTheme(saved))}catch{}
  const file=document.createElement('input');file.id='v2-theme-file';file.type='file';file.accept='.json,.css,.yaml,.yml';file.hidden=true;label.append(file);
  const status=document.createElement('span');status.className='v2-theme-status';status.setAttribute('role','status');label.append(status);
  file.addEventListener('change',async()=>{
    try{if(!file.files[0])return;if(file.files[0].size>100000)throw Error('配色文件过大');const data=v2ParseTheme(await file.files[0].text());localStorage.setItem('czn-v2-custom-theme-v1',JSON.stringify(data));apply(data);v2SetTheme('custom');status.textContent='配色已导入'}catch(error){status.textContent='导入失败：'+error.message}finally{file.value='';setTimeout(()=>status.textContent='',6000)}
  });
}
function v2ExportTheme(){
  const style=getComputedStyle(document.body),colors={};for(const key of v2ThemeTokens){const value=style.getPropertyValue(key).trim();colors[key]=value||style.getPropertyValue(key==='--v2-primary'?'--accent':'--v2-on-accent').trim()}
  const theme={format:'czn-theme',version:1,name:document.getElementById('v2-theme').selectedOptions[0].textContent,mode:document.documentElement.style.colorScheme,colors};
  const url=URL.createObjectURL(new Blob([JSON.stringify(theme,null,2)],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='CZN-theme.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
