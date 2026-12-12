// Read color data only; imported CSS is never inserted into the document.
function v2ReadColor(value){
  if(typeof value!=='string')return null;
  const text=value.trim();let match=text.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if(match)return '#'+(match[1].length===3?[...match[1]].map(x=>x+x).join(''):match[1]).toLowerCase();
  const hex=rgb=>'#'+rgb.map(x=>Math.round(Math.max(0,Math.min(255,x))).toString(16).padStart(2,'0')).join('');
  match=text.match(/^rgba?\(([^)]+)\)$/i);
  if(match){const parts=match[1].split(/[,/\s]+/).filter(Boolean);if(parts.length<3||parts.some(x=>!/^[-+]?\d*\.?\d+%?$/.test(x)))return null;if(parts[3]&&parseFloat(parts[3])!==(parts[3].endsWith('%')?100:1))return null;return hex(parts.slice(0,3).map(x=>parseFloat(x)*(x.endsWith('%')?2.55:1)))}
  match=text.match(/^hsla?\(([^)]+)\)$/i);
  if(match){const parts=match[1].split(/[,/\s]+/).filter(Boolean);if(parts.length<3||!/^[-+]?\d*\.?\d+(deg)?$/.test(parts[0])||!parts.slice(1,3).every(x=>/^\d*\.?\d+%$/.test(x)))return null;if(parts[3]&&parseFloat(parts[3])!==(parts[3].endsWith('%')?100:1))return null;const h=((parseFloat(parts[0])%360)+360)%360/60,s=Math.min(1,parseFloat(parts[1])/100),l=Math.min(1,parseFloat(parts[2])/100),c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(h%2-1)),m=l-c/2;const rgb=h<1?[c,x,0]:h<2?[x,c,0]:h<3?[0,c,x]:h<4?[0,x,c]:h<5?[x,0,c]:[c,0,x];return hex(rgb.map(v=>(v+m)*255))}
  return ({white:'#ffffff',black:'#000000',red:'#ff0000',blue:'#0000ff',green:'#008000',gray:'#808080',grey:'#808080',purple:'#800080',orange:'#ffa500',navy:'#000080',teal:'#008080'})[text.toLowerCase()]??null;
}
function v2AutoPalette(data,cssText=''){
  const entries=[];
  const collect=(value,path='',depth=0)=>{
    if(depth>12)return;
    const color=v2ReadColor(value);if(color){entries.push([path.toLowerCase(),color]);return}
    if(value&&typeof value==='object')for(const [key,item]of Object.entries(value))collect(item,path?path+'.'+key:key,depth+1);
  };
  collect(data);
  const css=cssText.replace(/\/\*[\s\S]*?\*\//g,'');
  for(const match of css.matchAll(/([\w-]+)\s*:\s*([^;{}]+)/g)){const color=v2ReadColor(match[2]);if(color)entries.push([match[1].toLowerCase(),color])}
  const palette=[...new Set(entries.map(([,color])=>color))];if(!palette.length)throw Error('文件中没有识别到颜色；支持 HEX、RGB 和 HSL');
  const rgb=color=>color.slice(1).match(/../g).map(x=>parseInt(x,16));
  const luminance=color=>rgb(color).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
  const contrast=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
  const blend=(a,b,amount)=>'#'+rgb(a).map((x,i)=>Math.round(x*(1-amount)+rgb(b)[i]*amount).toString(16).padStart(2,'0')).join('');
  const find=pattern=>entries.find(([key])=>pattern.test(key))?.[1];
  const sorted=[...palette].sort((a,b)=>luminance(a)-luminance(b));
  const hintedMode=data?.mode??data?.type;
  const dark=hintedMode==='dark'||(hintedMode!=='light'&&luminance(find(/(^|[.-])(background|bg|base|surface)$/)??palette[0])<.3);
  let background=find(/(^|[.-])(background|bg)$/)??(dark?sorted[0]:sorted.at(-1));
  const mode=luminance(background)<.3?'dark':'light';
  const readable=(color,bg)=>{if(contrast(color,bg)>=4.5)return color;const target=contrast('#ffffff',bg)>contrast('#000000',bg)?'#ffffff':'#000000';for(let i=1;i<=20;i++){const result=blend(color,target,i/20);if(contrast(result,bg)>=4.5)return result}return target};
  const foreground=readable(find(/(^|[.-])(foreground|text|fg|ink)$/)??(mode==='dark'?sorted.at(-1):sorted[0]),background);
  const saturation=color=>{const values=rgb(color);return Math.max(...values)-Math.min(...values)};
  const accent=find(/(^|[.-])(primary|accent|brand)(\.\$?value)?$/)??[...palette].sort((a,b)=>saturation(b)-saturation(a))[0];
  const paper=blend(background,foreground,.035),soft=blend(background,accent,.15),primary=readable(accent,paper),onPrimary=readable(foreground,primary);
  const colors={'--v2-bg':background,'--v2-top':background,'--paper':paper,'--v2-input':background,'--ink':readable(foreground,paper),'--muted':readable(blend(foreground,background,.3),paper),'--line':blend(background,foreground,.24),'--accent':primary,'--v2-soft':soft,'--v2-selected':blend(background,accent,.25),'--v2-selected-ink':readable(foreground,blend(background,accent,.25)),'--v2-ring':primary,'--v2-danger':readable('#c94058',paper),'--v2-danger-bg':blend(background,'#c94058',.15),'--v2-on-accent':onPrimary,'--v2-primary':primary,'--v2-primary-ink':onPrimary};
  return {format:'czn-theme',version:1,name:String(data?.name??data?.title??'自动配色').slice(0,40),mode,colors};
}
