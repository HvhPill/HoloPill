import {renderColorPage,updateColorPreviewDom,syncAllSliders,renderTemplateConfigModal} from './nova/app/features/color/page.js';
import {defaultPresets,filterPresets,appState as novaState} from './nova/app/core/state.js';
import {translate} from './nova/app/core/i18n.js';
const t=k=>i18nText(k==='gamma'?'Яркость':translate('ru',k));
let holo=null,loading=false,mode='day',fine='vibrance',editing=null,editColor=null,selectedFilter='';
const colorState={color:{saturation:100,hue:0,contrast:100,gamma:100,enabled:false,activeFilter:''},settings:{templateOverrides:{}}};
try{colorState.settings.templateOverrides=JSON.parse(localStorage.getItem('holopill-presets')||'{}');}catch{}
novaState.settings.language='ru';
function view(){return {colorPreviewMode:mode,fineTuningTab:fine,editingTemplate:editing,editingTemplateColor:editColor,editingTemplateName:editing?(colorState.settings.templateOverrides[editing]?.name||''):''};}
function fromHolo(value){holo=value;Object.assign(colorState.color,{saturation:value.saturation,hue:value.hue,contrast:value.contrast,gamma:value.brightness+100,enabled:value.active});}
const nativeColor=()=>({saturation:Math.round(colorState.color.saturation),hue:Math.round(colorState.color.hue),contrast:Math.round(colorState.color.contrast),brightness:Math.round(colorState.color.gamma-100)});
let writes=Promise.resolve();
function setHolo(values){const next={...values};writes=writes.catch(()=>{}).then(async()=>{const result=await api('holoSet',{values:next});holo=result;return result;});return writes;}
function writeColor(){return setHolo(nativeColor());}
const oldRender=render;
titles.color='Цветокоррекция';titles.holo='Холик';
const order=['color','holo','rust','graphics','pc','binds','console','settings'];
function nav(){const names={color:'graphics',holo:'settings'};$('#nav').innerHTML=order.map(k=>`<button data-tab="${k}" class="${k===tab?'active':''}">${icon(names[k]||k)}<span>${titles[k]}</span></button>`).join('');}
render=function(){if(tab==='color')renderColors();else if(tab==='holo')renderHolo();else if(!app.state){$('#main').innerHTML=head(titles[tab]||'HoloPill','Загрузка настроек…',[]);refresh().catch(e=>{$('#main').innerHTML=head(titles[tab]||'HoloPill',e.message,[]);});}else{oldRender();if(app.cfgError&&tab==='settings')$('#main').insertAdjacentHTML('afterbegin',`<div class="notice">${esc(app.cfgError)}. Выбери действующую папку Rust ниже.</div>`);}};
const oldNavigate=navigate;navigate=function(t){oldNavigate(t);nav();};
async function loadHolo(){if(loading)return;loading=true;try{fromHolo(await api('holoStatus'));if(tab==='color'||tab==='holo')render();}catch(e){$('#main').innerHTML=head('HoloFlow',e.message,[])+`<button id="retryHolo">Повторить</button>`;$('#retryHolo').onclick=loadHolo;}finally{loading=false;}}
function statusBar(){return `<div class="fusion-actions"><span class="engine-state ${holo.active?'enabled':''}">● ${holo.active?'Эффекты включены':'Эффекты выключены'} · ${esc(holo.effectKey)}</span><button id="holoToggle" class="${holo.active?'':'primary'}">${holo.active?'Отключить эффекты':'Включить эффекты'}</button><button id="holoReset">Сбросить цвета</button></div>`;}
function wireEnable(){const b=$('#holoToggle');if(b)b.onclick=()=>perform(async()=>{b.disabled=true;try{await writes;fromHolo(await api('holoEnable',{enabled:!holo.active}));render();}finally{b.disabled=false;}});const r=$('#holoReset');if(r)r.onclick=()=>perform(async()=>{colorState.color={saturation:100,hue:0,contrast:100,gamma:100,activeFilter:'',enabled:holo.active};await writeColor();render();});}
function renderColors(){if(!holo){$('#main').innerHTML=head('Цветокоррекция','Загрузка HoloFlow…',[]);loadHolo();return;}
 $('#main').innerHTML=`<div class="page-header"><h1>Цветокоррекция</h1><p>Настройте изображение под себя</p></div>`+renderColorPage(colorState,view(),t)+statusBar();
 // The original monochrome switch is replaced with the full HoloFlow editor.
 $('.black-holo-section')?.replaceWith(Object.assign(document.createElement('div'),{className:'holo-shortcut',innerHTML:`<div><strong>Цветной холик</strong><p>Любой цвет · RGB Breathing · только ПКМ</p></div><button id="openHolo">Настроить ↗</button>`}));
 $('#openHolo').onclick=()=>navigate('holo');
 renderSavedColors();
 $('#main').querySelectorAll('[data-color-field]').forEach(i=>i.oninput=()=>{colorState.color[i.dataset.colorField]=Number(i.value);colorState.color.activeFilter='';selectedFilter='';syncAllSliders(colorState);perform(writeColor);});
 $('#main').querySelectorAll('[data-slider-value]').forEach(b=>{b.removeAttribute('role');b.tabIndex=-1;});
 $('#main').onclick=e=>{const a=e.target.closest('[data-action]');const preset=e.target.closest('.color-template-btn');if(preset){perform(async()=>{selectedFilter='';const id=preset.dataset.preset;Object.assign(colorState.color,colorState.settings.templateOverrides[id]||defaultPresets[id],{activeFilter:''});await writeColor();renderColors();});return;}if(!a)return;const action=a.dataset.action;
 if(action==='set-color-preview-mode'){mode=a.dataset.mode;renderColors();}
 else if(action==='set-fine-tuning-tab'){fine=a.dataset.tab;renderColors();}
 else if(action==='configure-template'){editing=a.dataset.preset;editColor={...(colorState.settings.templateOverrides[editing]||defaultPresets[editing]||filterPresets[editing])};renderColors();wireTemplate();}
 else if(action==='close-template-config'){saveTemplate();editing=null;renderColors();}
 else if(action==='reset-template-preset'){delete colorState.settings.templateOverrides[editing];editColor={...(defaultPresets[editing]||filterPresets[editing])};persistTemplates();renderColors();wireTemplate();}
 else if(action==='configure-filter'){editing=a.dataset.filter;editColor={...(colorState.settings.templateOverrides[editing]||filterPresets[editing])};renderColors();wireTemplate();}
 else if(action==='toggle-color-filter'||action==='set-color-filter'||action==='apply-color-filter'){applyFilter(a.dataset.filterId||a.dataset.filter||a.dataset.preset);}
 else if(action==='disable-color-filter'){colorState.color.activeFilter='';renderColors();}
 };$('#main').querySelectorAll('[data-filter-id]').forEach(el=>{const on=el.dataset.filterId===selectedFilter;el.classList.toggle('active',on);el.querySelector('.ios-switch')?.classList.toggle('active',on);el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click();}};});wireEnable();
}
function applyFilter(id){if(!filterPresets[id])return;perform(async()=>{if(selectedFilter===id){selectedFilter='';Object.assign(colorState.color,{saturation:100,hue:0,contrast:100,gamma:100,activeFilter:''});}else{selectedFilter=id;Object.assign(colorState.color,colorState.settings.templateOverrides[id]||filterPresets[id],{activeFilter:''});}await writeColor();renderColors();});}
function persistTemplates(){localStorage.setItem('holopill-presets',JSON.stringify(colorState.settings.templateOverrides));}
function savedColors(){try{const a=JSON.parse(localStorage.getItem('holopill-saved-colors')||'[]');return Array.isArray(a)?a.filter(p=>typeof p.name==='string'&&p.color&&['saturation','hue','contrast','gamma'].every(k=>Number.isFinite(p.color[k]))):[];}catch{return [];}}
function renderSavedColors(){
 const host=document.querySelector('.color-templates-card');if(!host)return;
 const section=document.createElement('section');section.className='saved-colors';
 section.innerHTML=`<h3>Мои шаблоны</h3><form id="saveColorForm"><input id="savedColorName" maxlength="40" placeholder="Название шаблона" aria-label="Название шаблона" required><button type="submit">Сохранить</button></form><div class="saved-color-list">${savedColors().map((p,i)=>`<div class="saved-color-item"><button type="button" data-saved-color="${i}">${esc(p.name)}</button><button type="button" class="delete-saved-color" data-delete-color="${i}" title="Удалить шаблон" aria-label="${esc(i18nText('Удалить шаблон'))}: ${esc(p.name)}">×</button></div>`).join('')||'<p>Сохраните текущие настройки, чтобы быстро вернуться к ним.</p>'}</div>`;
 host.insertBefore(section,host.querySelector('.holo-shortcut'));
 section.querySelector('form').onsubmit=e=>{e.preventDefault();const name=section.querySelector('input').value.trim();if(!name)return;const color=Object.fromEntries(['saturation','hue','contrast','gamma'].map(k=>[k,Number(colorState.color[k])]));const items=savedColors(),i=items.findIndex(p=>p.name===name);const save=()=>{if(i<0)items.push({name,color});else items[i]={name,color};try{localStorage.setItem('holopill-saved-colors',JSON.stringify(items));renderColors();toast(i18nText('Шаблон сохранён'));}catch{toast(i18nText('Не удалось сохранить шаблон'));}};if(i>=0)confirmDialog('Заменить шаблон?',name,save,'Сохранить');else save();};
 section.querySelectorAll('[data-delete-color]').forEach(b=>b.onclick=()=>{const items=savedColors(),index=Number(b.dataset.deleteColor),item=items[index];if(!item)return;confirmDialog('Удалить шаблон?',item.name,()=>{const current=savedColors();const at=current.findIndex(p=>p.name===item.name);if(at<0)return;current.splice(at,1);try{localStorage.setItem('holopill-saved-colors',JSON.stringify(current));renderColors();toast(i18nText('Шаблон удалён'));}catch{toast(i18nText('Не удалось удалить шаблон'));}},'Удалить');});
 section.querySelectorAll('[data-saved-color]').forEach(b=>b.onclick=()=>perform(async()=>{const p=savedColors()[Number(b.dataset.savedColor)];if(!p)return;selectedFilter='';Object.assign(colorState.color,p.color,{activeFilter:''});await writeColor();renderColors();}));
}
function saveTemplate(){if(!editing)return;const name=$('#template-name-input')?.value.trim();colorState.settings.templateOverrides[editing]={...editColor,...(name?{name}:{})};persistTemplates();}
function wireTemplate(){document.querySelectorAll('[data-template-color-field]').forEach(i=>i.oninput=()=>{editColor[i.dataset.templateColorField]=Number(i.value);const row=i.closest('.slider-row');row.querySelector('.slider-value-badge').textContent=i.value+(i.dataset.templateColorField==='hue'?' deg':'%');const pct=(i.value-i.min)/(i.max-i.min)*100;row.querySelector('.slider-thumb').style.left=pct+'%';row.querySelector('.slider-fill').style.cssText=`left:0;width:${pct}%`;saveTemplate();});const n=$('#template-name-input');if(n)n.oninput=saveTemplate;}
function rgbHex(c){return '#'+[c&255,(c>>8)&255,(c>>16)&255].map(v=>v.toString(16).padStart(2,'0')).join('');}
function colorRef(s){return parseInt(s.slice(1,3),16)|(parseInt(s.slice(3,5),16)<<8)|(parseInt(s.slice(5,7),16)<<16);}
function hs(k,label,min,max,suffix=''){const v=holo[k];return `<div class="holo-slider"><label for="h-${k}">${label}<output>${v}${suffix}</output></label><input id="h-${k}" data-holo="${k}" type="range" min="${min}" max="${max}" value="${v}" style="--fill:${(v-min)/(max-min)*100}%"></div>`;}
function toggle(k,label){return `<label class="holo-check"><span>${label}</span><input data-holo="${k}" type="checkbox" ${holo[k]?'checked':''}></label>`;}
function renderHolo(){if(!holo){loadHolo();return;}$('#main').innerHTML=`<div class="page-header"><h1>Холик</h1><p>Полная настройка HoloFlow — ваш цвет и анимация</p></div><div class="holo-grid"><section class="card holo-controls"><h2>Цвет и поведение</h2>${toggle('key','Перекраска холика')}${toggle('aim','Только при удержании ПКМ')}${toggle('breathing','RGB Breathing')}<div class="holo-color"><span>Основной цвет</span><input id="holoColor" aria-label="Цвет холика" type="color" value="${rgbHex(holo.a)}"><code id="hexColor">${rgbHex(holo.a).toUpperCase()}</code></div><label class="holo-select">Исходный цвет в игре<select id="sourceColor"><option value="0">Зелёный</option><option value="1">Синий</option><option value="2">Красный</option></select></label>${hs('area','Область в центре экрана',16,240,' px')}${hs('threshold','Порог замены цвета',10,150)}${hs('period','Полный цикл RGB',1,20,' сек')}<label class="holo-select">Частота обновления<select id="captureHz">${[0,60,120,144,165,240].map(n=>`<option value="${n}">${n?n+' Гц':'Авто · монитор'}</option>`).join('')}</select></label><p class="holo-note">По умолчанию цвет меняется постоянно. Включи «Только при удержании ПКМ», чтобы менять его только при прицеливании. Исходный цвет должен совпадать с цветом холика в игре. Влияют похожие объекты в центральной области экрана.</p></section><div class="stack"><section class="card holo-preview-card"><h2>Предпросмотр холика</h2><div class="holo-scene ${holo.breathing?'rgb-animate':''}" style="--reticle:${rgbHex(holo.a)};--period:${holo.period}s"><canvas id="holo-photo" width="640" height="360" aria-label="Настоящий холик Rust с выбранным цветом"></canvas><span>Предпросмотр выбранного цвета</span></div></section><section class="card holo-profiles"><h2>Пресеты HoloFlow</h2><div class="profile-row"><input id="holoProfileName" maxlength="40" placeholder="Название пресета"><button id="saveHoloProfile">Сохранить</button></div><div class="saved-holo">${holo.profiles.map(n=>`<button data-holo-profile="${esc(n)}">${esc(n)}</button>`).join('')||'<p>Сохраните первый пресет</p>'}</div><button id="holoFolder">Открыть папку</button><p class="holo-note">${esc(holo.effectKey)} — эффекты · ${esc(holo.presetKey)} — следующий пресет</p></section></div></div>${statusBar()}`;
 $('#sourceColor').value=holo.source;$('#captureHz').value=holo.hz;
 $('#main').querySelectorAll('[data-holo]').forEach(i=>i.oninput=()=>{const key=i.dataset.holo,value=i.type==='checkbox'?i.checked:Number(i.value);holo[key]=value;if(i.type==='range'){i.style.setProperty('--fill',(i.value-i.min)/(i.max-i.min)*100+'%');i.previousElementSibling.querySelector('output').textContent=i.value;}perform(async()=>{await setHolo({[key]:value});if(key==='key'&&value&&!holo.active)fromHolo(await api('holoEnable',{enabled:true}));if(key==='key')renderHolo();});updateReticle();});
 $('#holoColor').oninput=e=>{holo.a=colorRef(e.target.value);$('#hexColor').textContent=e.target.value.toUpperCase();updateReticle();perform(()=>setHolo({a:holo.a}));};
 $('#sourceColor').onchange=e=>perform(()=>setHolo({source:Number(e.target.value)}));$('#captureHz').onchange=e=>perform(()=>setHolo({hz:Number(e.target.value)}));
 $('#saveHoloProfile').onclick=()=>perform(async()=>{await writes;fromHolo(await api('holoSave',{name:$('#holoProfileName').value.trim()}));renderHolo();toast('Пресет сохранён');});
 $('#main').querySelectorAll('[data-holo-profile]').forEach(b=>b.onclick=()=>perform(async()=>{await writes;fromHolo(await api('holoLoad',{name:b.dataset.holoProfile}));renderHolo();}));$('#holoFolder').onclick=()=>perform(()=>api('holoFolder'));wireEnable();initHoloPhoto();}
function updateReticle(){cancelAnimationFrame(photoFrame);if(photoPaint)photoPaint();const p=$('.holo-scene');if(p){p.style.setProperty('--reticle',rgbHex(holo.a));p.style.setProperty('--period',holo.period+'s');p.classList.toggle('rgb-animate',holo.breathing);}}
Object.assign(standardTheme,{bg:'#141414',surface:'#131313',card:'#1f1f1f',accent:'#ffffff',muted:'#9e9e9e',text:'#ffffff',button:'#282828'});Object.assign(theme,standardTheme);applyTheme(false);
document.querySelector('.sidebar-brand').insertAdjacentHTML('afterend','<div class="nav-label">ОСНОВНОЕ</div>');
document.querySelector('.sidebar-footer').insertAdjacentHTML('beforeend','<span class="fusion-version">HoloPill 3.0.5</span>');
nav();navigate('color');
setInterval(async()=>{if(!holo||loading||document.hidden)return;try{const result=await api('holoStatus');const changed=result.active!==holo.active;holo=result;if(changed&&(tab==='color'||tab==='holo')){fromHolo(result);render();}}catch{}},2000);

let photoFrame=0,photoPaint=null;
function initHoloPhoto(){
 cancelAnimationFrame(photoFrame);photoPaint=null;
 const canvas=document.getElementById('holo-photo');if(!canvas)return;
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),img=new Image();
 img.onload=()=>{if(!canvas.isConnected)return;
  // Crop the original scene around the optic, retaining the actual in-game reticle.
  ctx.drawImage(img,320,180,640,360,0,0,640,360);
  const x=288,y=148,size=64,original=ctx.getImageData(x,y,size,size);
  photoPaint=()=>{if(!canvas.isConnected)return;
   const result=new ImageData(new Uint8ClampedArray(original.data),size,size);
   let color=rgbHex(holo.a);
   if(holo.breathing){const hue=(performance.now()/(holo.period*1000)%1)*6,sector=Math.floor(hue),up=Math.round((hue-sector)*255),down=255-up;const colors=[[255,up,0],[down,255,0],[0,255,up],[0,down,255],[up,0,255],[255,0,down]];color=colors[sector];}
   const rgb=Array.isArray(color)?color:[parseInt(color.slice(1,3),16),parseInt(color.slice(3,5),16),parseInt(color.slice(5,7),16)];
   for(let i=0;i<result.data.length;i+=4){const r=original.data[i],g=original.data[i+1],b=original.data[i+2];if(g>70&&g-r>20&&g-b>20){for(let c=0;c<3;c++)result.data[i+c]=Math.round(rgb[c]*g/255);}}
   ctx.putImageData(result,x,y);
   if(holo.breathing)photoFrame=requestAnimationFrame(photoPaint);
  };photoPaint();
 };img.src='assets/blackholo.png';
}

