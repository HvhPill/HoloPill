(()=>{
const select=document.querySelector('#language');select.hidden=true;
const box=document.createElement('div');box.className='language-picker';
box.innerHTML='<button class="language-trigger" aria-label="Язык интерфейса" aria-haspopup="menu" aria-expanded="false"><span class="language-code"></span><span class="language-chevron"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button><div class="language-menu" role="menu" hidden></div>';
select.after(box);
const trigger=box.querySelector('button'),menu=box.querySelector('.language-menu');
document.body.append(menu);
function positionMenu(){if(menu.hidden)return;const r=trigger.getBoundingClientRect(),v=window.visualViewport,w=v?.width||innerWidth,h=v?.height||innerHeight,pad=10,gap=8;const width=Math.min(198,Math.max(0,w-pad*2));menu.style.width=width+'px';menu.style.left=Math.max(pad,Math.min(r.left,w-width-pad))+'px';const above=Math.max(0,r.top-gap-pad),below=Math.max(0,h-r.bottom-gap-pad),up=above>=menu.scrollHeight||above>=below;menu.style.maxHeight=(up?above:below)+'px';const height=Math.min(menu.scrollHeight,up?above:below);menu.style.top=Math.max(pad,up?r.top-gap-height:r.bottom+gap)+'px';}
window.addEventListener('resize',positionMenu);window.visualViewport?.addEventListener('resize',positionMenu);new ResizeObserver(positionMenu).observe(trigger);
const choices=[['ru','RU','Русский'],['en','EN','English'],['uk','UA','Українська']];
function sync(){box.querySelector('.language-code').textContent=choices.find(c=>c[0]===select.value)[1];menu.innerHTML=choices.map(([value,code,label])=>`<button role="menuitemradio" aria-checked="${value===select.value}" data-language="${value}"><span class="language-short">${code}</span><span>${label}</span><span class="language-check">${value===select.value?'✓':''}</span></button>`).join('');menu.querySelectorAll('button').forEach(b=>b.onclick=()=>{select.value=b.dataset.language;select.dispatchEvent(new Event('change',{bubbles:true}));close();sync();trigger.focus();});}
function close(){menu.hidden=true;trigger.setAttribute('aria-expanded','false');}
trigger.onclick=()=>{const open=menu.hidden;menu.hidden=!open;trigger.setAttribute('aria-expanded',String(open));if(open){positionMenu();menu.querySelector('[aria-checked="true"]').focus();}};
box.onkeydown=menu.onkeydown=e=>{if(e.key==='Escape'){close();trigger.focus();}if(!menu.hidden&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const buttons=[...menu.querySelectorAll('button')];let index=buttons.indexOf(document.activeElement);index=e.key==='Home'?0:e.key==='End'?2:(index+(e.key==='ArrowDown'?1:2))%3;buttons[index].focus();}};
document.addEventListener('click',e=>{if(!box.contains(e.target)&&!menu.contains(e.target))close();});document.addEventListener('focusin',e=>{if(!box.contains(e.target)&&!menu.contains(e.target))close();});select.addEventListener('change',sync);sync();
})();

