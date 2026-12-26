(function(){
'use strict';
const icons={"home":"<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.45\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 10 L12 2 L21 10 V21 H15 V14 H9 V21 H3 Z\"/></svg>","recent":"<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.45\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 5 V10 H8 M3 10 A9 9 0 1 1 4 17 M12 7 V12 L16 15\"/></svg>","favorites":"<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.45\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 21 L3.7 12.5 C-2 5 7 0 12 6 C17 0 26 5 20.3 12.5 Z\"/></svg>","search":"<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.45\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 10 A7 7 0 1 1 3 10 A7 7 0 1 1 17 10 M15 15 L22 22\"/></svg>","settings":"<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.45\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 6 H8 M12 6 H21 M3 12 H13 M17 12 H21 M3 18 H6 M10 18 H21 M12 6 A2 2 0 1 1 8 6 A2 2 0 1 1 12 6 M17 12 A2 2 0 1 1 13 12 A2 2 0 1 1 17 12 M10 18 A2 2 0 1 1 6 18 A2 2 0 1 1 10 18\"/></svg>","prev":"<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.45\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16 4 L8 12 L16 20\"/></svg>","next":"<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.45\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 4 L16 12 L8 20\"/></svg>","play":"<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.45\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 3 L21 12 L6 21 Z\"/></svg>","pause":"<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.45\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 4 V20 M16 4 V20\"/></svg>","repeat":"<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.45\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 5 V10 H8 M3 10 A9 9 0 1 1 4 17\"/></svg>","live":"<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.45\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 5 Q0 12 6 19 M18 5 Q24 12 18 19 M9 8 Q5 12 9 16 M15 8 Q19 12 15 16 M12 11 V13\"/></svg>","source":"<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.45\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 8 L12 3 L22 8 L12 13 Z M2 12 L12 17 L22 12 M2 16 L12 21 L22 16\"/></svg>","list":"<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.45\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 5 H20 M4 12 H20 M4 19 H20\"/></svg>"};
const $=id=>document.getElementById(id);
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('dtv.'+key))??fallback}catch(_){return fallback}};
const write=(k,v)=>{try{localStorage.setItem('dtv.'+k,JSON.stringify(v))}catch(_){}};
const countryNames=new Map((window.WORLD_GEOMETRY||[]).map(f=>[f[0],f[1]]));
let displayNames;try{displayNames=new Intl.DisplayNames(['ru'],{type:'region'})}catch(_){}
const ru={GB:'Великобритания',US:'США',AE:'ОАЭ',KR:'Южная Корея',CN:'Китай',TR:'Турция',MX:'Мексика',ID:'Индонезия',DE:'Германия',FR:'Франция',QA:'Катар',ZA:'ЮАР',SA:'Саудовская Аравия',AU:'Австралия',PL:'Польша',RU:'Россия',JP:'Япония'};
function labelFor(code){if(!code||code==='ZZ')return 'Другие';if(ru[code])return ru[code];try{return displayNames?.of(code)||countryNames.get(code)||code}catch(_){return countryNames.get(code)||code}}
const names=new Map();function countryName(code){if(!names.has(code))names.set(code,labelFor(code));return names.get(code)}
const flag=code=>/^[A-Z]{2}$/.test(code)&&code!=='ZZ'?String.fromCodePoint(...[...code].map(x=>127397+x.charCodeAt(0))):'🌐';
const regionMap={Europe:'AD MC SM VA GB FR DE PL RU ES IT PT IE BE NL LU AT CH DK NO SE FI IS CZ SK HU RO BG HR SI RS BA ME MK AL GR UA BY MD EE LV LT MT CY XK',Asia:'MO MV KP BN CN KR JP TR QA AE SA ID IN PK BD HK TW SG MY TH VN KH LA MM NP BT LK MN KZ UZ KG TJ TM AF IR IQ JO IL PS LB SY OM YE BH KW GE AM AZ',North:'SX AW BQ CW LC VG GP MQ KN AG VC US CA MX GT BZ SV HN NI CR PA CU JM HT DO TT BS BB PR',South:'GF BR AR CL PE CO EC VE UY PY BO GY SR',Africa:'SO BI MW GM EH CV ZA EG NG KE MA DZ TN LY SD SS ET SO UG TZ RW BI GH SN CI CM AO ZM ZW MZ BW NA MG CD CG ML NE TD BF GN SL LR BJ TG GA GQ SZ LS ER DJ MR',Oceania:'NC GU AU NZ FJ PG WS TO VU SB'};
const regions=[['All','🌐','Весь мир'],['Europe','◈','Европа'],['Asia','◈','Азия'],['North','◈','Северная Америка'],['South','◈','Южная Америка'],['Africa','◈','Африка'],['Oceania','◈','Океания']];
const categories=Object.entries(Discovery.genres)
const navs=[['home','','Главная'],['recent','','Недавние'],['favorites','','Избранное'],['search','','Поиск'],['settings','','Настройки']]
let filters={...Discovery.base}, recent=read('recent',[])
function remember(c){
 if(!c)return
 recent=[c.id,...recent.filter(id=>id!==c.id)].slice(0,80)
 write('recent',recent)
}

let seed=window.DIGITALTV_SEED||[], imported=read('imported',[]), fav=new Set(read('favorites',[])), quality=read('quality','auto');
let tab='home', selected=read('selected',''), globe, shown=[],toastTimer, lastFocus='';
let cache,countsCache;
const regionSets=Object.fromEntries(Object.entries(regionMap).map(([k,v])=>[k,new Set(v.split(' '))]));
function merge(){if(!cache){let m=new Map();for(let c of [...seed,...imported])m.set(c.id,c);cache=[...m.values()]}return cache}
function inRegion(c,r){return r==='All'||regionSets[r].has(c.country)}

function groupLabel(group){return group.split(';').map(k=>Discovery.genres[k]||k).join(' · ')}
function search(f){return Discovery.filter(merge(),f,{countryNames,countryName,inRegion,fav,recent})}

function button(label,fn,key,cls=''){let b=document.createElement('button');b.textContent=label;b.className=cls;b.dataset.key=key;b.addEventListener('click',fn);return b}
function focusKey(key){let b=[...document.querySelectorAll('[data-key]')].find(x=>x.dataset.key===key);if(b){b.focus();return true}return false}
function preserveFocus(fn,key){let k=key||document.activeElement?.dataset?.key;fn();if(k)focusKey(k)}
function countryCounts(){if(countsCache)return countsCache;let c=new Map();merge().forEach(x=>c.set(x.country,(c.get(x.country)||0)+1));return countsCache=c}
function setTab(t){
 if(t==='settings')return openSettings()
 if(t==='search')return openSearch()
 tab=t
 filters={...Discovery.base,collection:t==='favorites'?'saved':t==='recent'?'recent':''}
 selected=''
 render()
 focusKey('nav-'+t)
}

function renderNav(){let n=$('nav');n.replaceChildren();navs.forEach(([id,ico,name])=>{let b=button('',()=>setTab(id),'nav-'+id,tab===id?'active':'');let i=document.createElement('span');i.className='nav-icon';i.innerHTML=icons[id];b.append(i,document.createTextNode(name));n.append(b)})}

function selection(){return shown.find(c=>c.id===selected)||shown[0]||null}

function channelLogo(c){
 const src=c&&((window.DTV_LOGOS||{})[c.id]||c.logo)
 return src&&(src.startsWith('https://')||src.startsWith('logos/'))?src:''
}
function setLogo(c){
 const holder=$('live-logo'),src=channelLogo(c)
 if(holder.dataset.source===src)return
 holder.dataset.source=src
 holder.replaceChildren()
 if(!src)return
 const image=new Image()
 image.alt=c.name;image.decoding='async';image.referrerPolicy='no-referrer'
 image.onload=()=>{if(holder.dataset.source===src&&image.naturalWidth>1)holder.replaceChildren(image)}
 image.src=src
}
function renderHero(){
 let c=selection(), code=c?.country||filters.place;let name=c?.name||'Нет каналов';
 $('hero-kicker').textContent=c?'ПРЯМОЙ ЭФИР':'МИРОВОЕ ТЕЛЕВИДЕНИЕ';$('origin').textContent=c?flag(c.country)+' '+countryName(c.country):'';
 $('format').textContent=c?groupLabel(c.group)+(c.height?'  ·  '+c.height+'p':''):'';
  setLogo(c);$('hero-title').textContent=name;$('hero-title').style.fontSize=name.length>19?'1.62rem':name.length>13?'1.95rem':'2.2rem';$('hero-desc').textContent=c?'Откройте прямую трансляцию телеканала.':'Выберите страну или канал из каталога.';
 $('play').disabled=!c;$('favorite').disabled=!c;$('favorite').innerHTML=icons.favorites+(c&&fav.has(c.id)?'В избранном':'Избранное');$('play').innerHTML=icons.play+'Смотреть';
 $('earth-label').textContent=code?(flag(code)+' '+countryName(code)):'🌐 Весь мир';$('coordinates').textContent='DIGITAL TV · GLOBAL';
 clock(code);if(!browsing&&globe&&globe.selected!==code)globe.select(code||'');
}
function card(c){let b=button('',()=>{selected=c.id;write('selected',selected);playSelected()},'channel-'+c.id,'channel'+(c.id===selected?' selected':''));
 let a=document.createElement('div');a.className='channel-art';const colors=['#294c73','#274f55','#563b60','#66453d','#2d426d','#587343'];let hash=[...c.name].reduce((z,x)=>z+x.charCodeAt(0),0);a.style.setProperty('--art',colors[hash%colors.length]);
 let m=document.createElement('span');m.className='monogram';m.textContent=c.name;b.setAttribute('aria-label',c.name);a.append(m);
 let logo=channelLogo(c); if(logo&&(/^(https:\/\/|logos\/)/.test(logo))){let im=new Image();im.loading='lazy';im.decoding='async';im.referrerPolicy='no-referrer';im.alt='';im.onload=()=>{if(im.naturalWidth>1)a.classList.add('has-logo');else im.remove()};im.onerror=()=>im.remove();im.src=logo;a.append(im)}
 let info=document.createElement('div');info.className='channel-info';let n=document.createElement('span');n.className='channel-name';n.textContent=flag(c.country)+'  '+countryName(c.country);let s=document.createElement('span');s.className='channel-sub';let cc=document.createElement('span');cc.textContent=groupLabel(c.group).split(' · ')[0];let mark=document.createElement('span');mark.className='saved-mark';mark.textContent=fav.has(c.id)?'★':'';s.append(cc,mark);info.append(n,s);b.append(a,info);
 b.addEventListener('focus',()=>{selected=c.id;write('selected',selected);document.querySelectorAll('.channel.selected').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');renderHero()});return b
}
let first=0
const capacity=48
function ensureCard(n){
 const grid=$('channels'),scroller=$('channel-scroll')
 if(n>=first+8&&n<first+capacity-8)return
 const next=Math.max(0,Math.min(Math.floor(n/4)*4-20,Math.ceil(shown.length/4)*4-capacity))
 if(next===first)return
 const old=first,anchor=grid.children[n-old]
 const before=anchor?.getBoundingClientRect().top
 if(next>old){
   for(let i=old;i<next&&grid.firstChild;i++)grid.firstChild.remove()
   for(let i=Math.max(next,old+capacity);i<Math.min(next+capacity,shown.length);i++)grid.append(card(shown[i]))
 }else{
   for(let i=old-1;i>=next;i--)grid.prepend(card(shown[i]))
   while(grid.children.length>capacity)grid.lastChild.remove()
 }
 first=next
 if(anchor)scroller.scrollTop+=anchor.getBoundingClientRect().top-before
}
$('channel-scroll').addEventListener('scroll',()=>{
 const box=$('channel-scroll')
 if(box.scrollHeight<=box.clientHeight)return
 if(box.scrollTop<2&&first>0)ensureCard(first)
 else if(box.scrollTop+box.clientHeight>=box.scrollHeight-2&&first+capacity<shown.length)ensureCard(first+capacity-1)
},{passive:true})
function renderChannels(reset=true){
 if(reset)shown=search(filters)
 let n=shown.findIndex(c=>c.id===selected)
 if(n<0){n=0;selected=shown[0]?.id||''}
 first=Math.max(0,Math.min(Math.floor(n/4)*4-20,Math.ceil(shown.length/4)*4-capacity))
 const el=$('channels'),frag=document.createDocumentFragment()
 for(let i=first;i<Math.min(shown.length,first+capacity);i++)frag.append(card(shown[i]))
 el.replaceChildren(frag)
 $('channel-scroll').scrollTop=0
 if(n>first)el.children[n-first]?.scrollIntoView({block:'start'})


 $('empty').hidden=shown.length>0;const f=filters
 const section=f.place?countryName(f.place):f.area!=='All'?regions.find(([k])=>k===f.area)[2]:
   f.collection==='recent'?'Недавние':f.collection==='saved'?'Избранное':f.text?'Поиск':f.genre!=='All'?Discovery.genres[f.genre]:'Весь мир'
 $('list-title').textContent=section
 $('list-subtitle').textContent=shown.length.toLocaleString('ru')+(f.text?'  ·  '+f.text:'')
 $('catalog-count').textContent=merge().length.toLocaleString('ru')+' каналов     /     '+countryCounts().size+' стран и территорий'
 $('empty').textContent=f.collection==='recent'?'Здесь появятся каналы, которые вы открывали.':f.collection==='saved'?'Добавьте канал в избранное с помощью ☆.':'Нет совпадений. Измените фильтры.'
 renderHero()
}
function renderCategories(){
 const g=$('group-filters')
 g.replaceChildren()
 const keys=browsing?['All','Movies','News','Sports','Music','Kids','Series']:['All','Movies','News','Sports','Music']
 if(!keys.includes(filters.genre))keys[keys.length-1]=filters.genre
 for(const key of keys){
  g.append(button(key==='All'?'Все':Discovery.genres[key],()=>{
    filters.genre=key;selected='';renderCategories();renderChannels();focusKey('group-'+key)
  },'group-'+key,filters.genre===key?'active':''))
 }
 const count=Object.keys(filters).filter(k=>filters[k]!==Discovery.base[k]).length
 g.append(button('Фильтры'+(count?'  ·  '+count:''),()=>openSearch('genre'),'advanced','filter-button'))
}
function render(){
 cache=countsCache=null
 renderNav();renderPlaces();renderCategories();renderChannels()
}


function toggleFav(){let c=selection();if(!c)return;if(fav.has(c.id)){fav.delete(c.id);toast('Удалено из избранного')}else{fav.add(c.id);toast('Добавлено в избранное')}write('favorites',[...fav]);render();if(!focusKey('favorite')||!selection())focusKey('nav-home')}
function toast(msg){$('toast').textContent=msg;$('toast').style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').style.display='none',2300)}

let browsing=false,guideEntry=false
function playingLabel(c){
 document.documentElement.classList.toggle('guide',!!c);const label=$('playing')
 label.hidden=!c
 label.textContent=c?'Назад   ·   '+c.name:''
}
function playSelected(){let c=selection();if(!c)return;remember(c);let i=shown.indexOf(c);if(window.DigitalTV){
 const playlist=shown,origin={...filters},section=tab
 browsing=false
 window.resumeChannel=(n,overlay=false)=>{
   browsing=overlay;guideEntry=overlay
   const active=playlist[n]||c
   remember(active)
   filters={...origin};tab=section;selected=active.id
   write('selected',selected)
   shown=playlist
   playingLabel(overlay?active:null)
   renderNav();if(!overlay)renderPlaces();renderCategories();renderChannels(false)
   if(overlay)focusKey('channel-'+selected)||focusKey('advanced')
   else focusKey('channel-'+selected)
 };
 window.DigitalTV.play(JSON.stringify(shown.map(x=>({name:x.name,urls:x.urls||[x.url],country:countryName(x.country),flag:flag(x.country),zone:ZONES[x.country]||'',genre:groupLabel(x.group)}))),i,quality);return}
 let dlg=$('browser-player');lastFocus=document.activeElement?.dataset?.key||'play';$('browser-title').textContent=c.name;$('browser-status').textContent='Прямой эфир · '+countryName(c.country);let video=$('preview-video');video.src=c.url;video.play().catch(()=>{$('browser-status').textContent='Поток или формат недоступен в этом браузере'});$('browser-open').onclick=()=>window.open(c.url,'_blank','noopener');openDialog(dlg,'close-player')}
window.playSelected=playSelected;
function closePlayer(){let v=$('preview-video');v.pause();v.removeAttribute('src');v.load();$('browser-player').close();focusKey(lastFocus)}
$('close-player').onclick=closePlayer;
function openDialog(d,key){d.returnValue='';if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','');focusKey(key)}
function openSettings(){lastFocus='nav-settings';$('quality').value=quality;openDialog($('settings'),'settings-close')}
const fields=['area','place','genre','definition','collection','sort']
function options(id,values,value){
 const select=$(id)
 select.replaceChildren(...values.map(([k,label])=>new Option(label,k)))
 select.value=value
 if(select.selectedIndex<0)select.selectedIndex=0
}
function places(value){
 const codes=[...countryCounts().keys()].filter(country=>inRegion({country},$('area').value))
 codes.sort((a,b)=>countryName(a).localeCompare(countryName(b),'ru'))
 options('place',[['','Все страны'],...codes.map(c=>[c,flag(c)+'  '+countryName(c)])],value)
}
function draft(){
 return {...Object.fromEntries(fields.map(k=>[k,$(k).value])),text:$('search-input').value.trim()}
}
function showRegionFlags(element,region){
 const icons=document.createElement('span')
 icons.className='region-flags'
 icons.setAttribute('aria-hidden','true')
 icons.style.backgroundPositionY=(regions.findIndex(([key])=>key===region)*100/(regions.length-1))+'%'
 element.prepend(icons)
}
let returnField
for(const id of fields){
 const select=$(id)
 select.hidden=true
 select.removeAttribute('data-key')
 const trigger=button('',()=>{
   returnField=id
   $('choice-heading').textContent=select.parentElement.firstChild.textContent.trim()
   const items=$('choice-items')
   items.replaceChildren(...Array.from(select.options,(o,i)=>button(o.text,()=>{
      select.selectedIndex=i
      if(id==='area')places('')
      preview()
      $('choices').close()
   },'pick-'+i,i===select.selectedIndex?'active':'')))
   if(id==='area')Array.from(items.children,(item,i)=>showRegionFlags(item,select.options[i].value))
   openDialog($('choices'),'pick-'+Math.max(0,select.selectedIndex))
   document.activeElement.scrollIntoView({block:'center'})
 },id,'pick-field')
 trigger.type='button'
 select.before(trigger)
}
$('choices').addEventListener('close',()=>focusKey(returnField))
function syncChoices(){
 for(const id of fields){
  const select=$(id)
  const trigger=select.previousElementSibling
  trigger.textContent=select.selectedOptions[0]?.text||'Все'
  if(id==='area')showRegionFlags(trigger,select.value)
  trigger.classList.toggle('chosen',select.value!==Discovery.base[id])
  trigger.setAttribute('aria-label',select.parentElement.firstChild.textContent.trim()+', '+trigger.textContent)
 }
}

let previewTimer
function preview(){
 clearTimeout(previewTimer)
 syncChoices();const found=search(draft())
 $('matches').textContent=found.length?'Найдено каналов — '+found.length.toLocaleString('ru-RU'):'Нет совпадений'
 $('apply').textContent='Показать каналы'
 $('apply').setAttribute('aria-disabled',String(!found.length))
}
function fill(f){
 $('search-input').value=f.text
 options('area',regions.map(([k,i,label])=>[k,label]),f.area)
 places(f.place)
 options('genre',categories,f.genre)
 for(const k of fields.slice(3))$(k).value=f[k]
 preview()
}
function openSearch(field='search-input'){
 lastFocus=document.activeElement?.dataset.key||'nav-search'
 fill(filters)
 openDialog($('search-dialog'),field);window.DigitalTV?.filterMode?.(true)
}
$('search-input').oninput=()=>{clearTimeout(previewTimer);previewTimer=setTimeout(preview,150)}
$('finder').onchange=e=>{if(e.target.id==='area')places('');preview()}
function applyFilters(){
 const next=draft()
 clearTimeout(previewTimer)
 if(!search(next).length){preview();focusKey('clear');return}
 filters=next;tab='home';selected=''
 $('search-dialog').close('applied')
 render()
 focusKey('channel-'+selected)||focusKey('play')
}
$('apply').onclick=applyFilters
$('finder').onsubmit=e=>{e.preventDefault();applyFilters()}
$('clear').onclick=()=>{fill(Discovery.base);focusKey('search-submit')}
$('cancel').onclick=()=>$('search-dialog').close('close')
$('settings').addEventListener('close',()=>focusKey(lastFocus))
$('search-dialog').addEventListener('close',()=>{
 clearTimeout(previewTimer);window.DigitalTV?.filterMode?.(false)
 if($('search-dialog').returnValue!=='applied')focusKey(lastFocus)
})


$('quality').onchange=e=>{quality=e.target.value;write('quality',quality);toast('Качество сохранено')};
$('play').onclick=playSelected;$('favorite').onclick=toggleFav;

const pending=new Map();let seq=0;
window.tvPlaylistResult=(id,data,error)=>{let p=pending.get(id);if(p){pending.delete(id);error?p.reject(new Error(error)):p.resolve(data)}};
function getPlaylist(url){if(window.DigitalTV)return new Promise((resolve,reject)=>{let id=String(++seq);pending.set(id,{resolve,reject});window.DigitalTV.fetchPlaylist(url,id)});return fetch(url).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.text()})}
function parseM3U(text,curated){
 const channels=new Map();let meta='';
 for(const row of text.split(/\r?\n/)){
   let line=row.trim();
   if(line.startsWith('#EXTINF:')){meta=line;continue}
   if(!line||line.startsWith('#')||!meta)continue;
   const info=meta;meta='';
   if(!/^https?:\/\//i.test(line)||line.includes('|'))continue;
   try{new URL(line)}catch(_){continue}
   const attrs=Object.fromEntries([...info.matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]))
   const group=attrs['group-title']||'General'
   let name=info.slice(info.indexOf(',')+1).replace(/\s*(\(\d+p\)|\[(Geo-blocked|Not 24\/7)\])/gi,'').trim()
   if(!name||/adult|xxx|porn/i.test(group))continue
   let id=attrs['tvg-id']||'import:'+line
   let country=(attrs['tvg-country']||id.match(/\.([a-z]{2})(?:@|$)/i)?.[1]||'ZZ').split(';')[0].toUpperCase()
   if(country==='UK')country='GB'
   if(!/^[A-Z]{2}$/.test(country))country='ZZ'
   if(curated)id=id.replace(/@(SD|HD|FHD|UHD|4K)$/i,'@SD')
   let c=channels.get(id)
   if(!c){c={id,name,country,group,logo:attrs['tvg-logo']||'',url:line};channels.set(id,c)}
   else if(line!==c.url){c.urls=c.urls||[c.url];if(!c.urls.includes(line))c.urls.push(line)}
 }
 return [...channels.values()]
}
window.parseM3U=parseM3U;
async function update(url,curated){let st=$('settings-status');st.textContent='Загружаю плейлист…';$('refresh').disabled=$('import').disabled=true;try{let result=parseM3U(await getPlaylist(url),curated);if(!result.length)throw Error('Каналы не найдены');imported=result;write('imported',imported);
st.textContent='Получено каналов: '+result.length;render();toast('Каталог обновлён')}catch(e){st.textContent='Не удалось обновить: '+e.message+'; старый каталог сохранён.'}finally{$('refresh').disabled=$('import').disabled=false}}
$('refresh').onclick=()=>{seed=window.DIGITALTV_SEED;localStorage.removeItem('dtv.seed');render();$('settings-status').textContent='Встроенный каталог: '+seed.length+' каналов. Ваш плейлист сохранён.'};
$('import').onclick=()=>{let u=$('playlist-url').value.trim();if(!/^https?:\/\//i.test(u)){$('settings-status').textContent='Введите HTTP(S) URL своего плейлиста';return}update(u,false)};
$('clear-playlist').onclick=()=>{imported=[];write('imported',imported);render();$('settings-status').textContent='Импортированные каналы удалены'};
function directional(key){let a=document.activeElement;if(a&&['INPUT','TEXTAREA'].includes(a.tagName)&&['ArrowLeft','ArrowRight'].includes(key))return false;
 if($('choices').open){
  const next=key==='ArrowUp'?a.previousElementSibling:key==='ArrowDown'?a.nextElementSibling:null
  if(next){next.focus({preventScroll:true});next.scrollIntoView({block:'nearest'})}
  return true
 }
 if($('search-dialog').open){
  const grid=[['search-input'],['area','place'],['genre','definition'],['collection','sort'],['search-close','clear','search-submit']]
  const id=a?.dataset?.key
  const y=grid.findIndex(row=>row.includes(id))
  if(y<0)return focusKey('search-submit')
  let x=grid[y].indexOf(id)
  if(key==='ArrowUp'||key==='ArrowDown'){
    let dest=Math.max(0,Math.min(4,y+(key==='ArrowUp'?-1:1)))
    if(dest===4&&y!==4)x=$('apply').getAttribute('aria-disabled')==='true'?1:2
    return focusKey(grid[dest][Math.min(x,grid[dest].length-1)])
  }
  if(y>0)return focusKey(grid[y][Math.min(grid[y].length-1,Math.max(0,x+(key==='ArrowLeft'?-1:1)))])
 }

 if(browsing){
   if(guideEntry){
     guideEntry=false
     if(key==='ArrowUp')return focusKey('advanced')
   }
   if(a?.parentElement===$('group-filters')&&key==='ArrowUp')return true
   if(a?.dataset.key==='group-All'&&key==='ArrowLeft')return true
   if(a?.classList.contains('channel')){
     const pos=shown.indexOf(selection())
     if(key==='ArrowLeft'&&pos%4===0)return true
     if(key==='ArrowUp'&&pos<4)return focusKey('group-'+filters.genre)||focusKey('group-All')
     if(key==='ArrowDown'&&pos+4>=shown.length)return true
     if(key==='ArrowRight'&&pos===shown.length-1)return true
   }
 }
 if(a?.classList.contains('country')){
   if(key==='ArrowRight')return selection()?focusKey('play'):focusKey('advanced')
   if(key==='ArrowLeft')return true
   const neighbor=key==='ArrowUp'?a.previousElementSibling:a.nextElementSibling
   if(neighbor){neighbor.focus({preventScroll:true});return true}
   return key==='ArrowUp'?focusKey('nav-home'):true
 }
 if(key==='ArrowLeft'&&(a===$('play')||a?.dataset.key==='group-All'||(a?.classList.contains('channel')&&shown.indexOf(selection())%4===0)))return focusKey('country-'+filters.place)
 if(key==='ArrowDown'&&(a===$('play')||a===$('favorite')))return focusKey('group-All')
 if(a?.parentElement===$('group-filters')){
   if(key==='ArrowUp')return selection()?focusKey('play'):focusKey('nav-home')
   if(key==='ArrowDown'&&shown.length)return focusKey('channel-'+selection().id);if(browsing&&key==='ArrowDown')return true
   if(key==='ArrowRight'||key==='ArrowLeft'){(key==='ArrowRight'?a.nextElementSibling:a.previousElementSibling)?.focus();return true}
 }
 if(a?.classList.contains('channel')&&key==='ArrowUp'&&shown.indexOf(selection())<4)return focusKey('group-All')
 if(a?.parentElement===$('nav')){
  if(key==='ArrowDown')return selection()?focusKey('play'):focusKey('advanced')
  if(key==='ArrowLeft'||key==='ArrowRight'){(key==='ArrowRight'?a.nextElementSibling:a.previousElementSibling)?.focus();return true}
 }
 if((a===$('play')||a===$('favorite'))&&key==='ArrowUp')return focusKey('nav-'+tab)


 if(a?.tagName==='SELECT'&&(key==='ArrowLeft'||key==='ArrowRight')){a.selectedIndex=Math.max(0,Math.min(a.options.length-1,a.selectedIndex+(key==='ArrowLeft'?-1:1)));a.dispatchEvent(new Event('change',{bubbles:true}));return true}if(a?.classList.contains('channel')){
 const offset={ArrowUp:-4,ArrowDown:4,ArrowRight:1,ArrowLeft:-1}[key];
 const n=shown.indexOf(selection())+offset;
 if(n>=0&&n<shown.length&&!(offset===-1&&n%4===3)){
 ensureCard(n)
 return focusKey('channel-'+shown[n].id)
 }}
 let root=document.querySelector('dialog[open]')||document;let els=[...root.querySelectorAll('button:not(:disabled),input,select')].filter(e=>e.getClientRects().length&&e.offsetWidth>0);if(!els.length)return false;
 if(!els.includes(a)){els[0].focus();return true}
 let ar=a.getBoundingClientRect(),ax=ar.left+ar.width/2,ay=ar.top+ar.height/2,vertical=key==='ArrowUp'||key==='ArrowDown';let dir=key==='ArrowRight'||key==='ArrowDown'?1:-1;let best=null,score=Infinity;
 for(let b of els){if(b===a)continue;let r=b.getBoundingClientRect(),dx=r.left+r.width/2-ax,dy=r.top+r.height/2-ay;let p=(vertical?dy:dx)*dir,c=Math.abs(vertical?dx:dy);if(p<5)continue;let sc=p+c*2.7+(c>p*1.7?250:0);if(sc<score){score=sc;best=b}}
 if(best){best.focus();best.scrollIntoView({block:'nearest',inline:'nearest'});return true}return false
}
window.tvArrow=code=>directional(({19:'ArrowUp',20:'ArrowDown',21:'ArrowLeft',22:'ArrowRight'})[code]);
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.keyCode===23||e.keyCode===66)&&$('search-dialog').open&&e.target.tagName==='BUTTON'){e.preventDefault();if(!e.repeat){if(e.target.tagName==='BUTTON')e.target.click();else applyFilters()}return}if(e.target.id==='search-input'&&e.key==='Enter'){e.preventDefault();applyFilters();return}if(e.key.startsWith('Arrow')&&directional(e.key)){e.preventDefault()}if(e.key==='Escape'){e.preventDefault();window.tvBack()}if(e.key==='f'&&!['INPUT','TEXTAREA'].includes(document.activeElement?.tagName))toggleFav()});
window.tvBack=()=>{if($('choices').open){$('choices').close();return true}let d=document.querySelector('dialog[open]');if(d){if(d.id==='browser-player')closePlayer();else {d.returnValue='close';d.close();}return true}if(browsing){DigitalTV.backToVideo();return true}if(tab!=='home'||Object.keys(filters).some(k=>filters[k]!==Discovery.base[k])){setTab('home');return true}return false};
let currentCode='',zoneFormat=new Map(),placesSource=null
function clock(code){
 currentCode=code||'';const now=new Date();$('local').textContent=now.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});$('here').textContent=Intl.DateTimeFormat().resolvedOptions().timeZone==='Europe/Moscow'?'Москва':'Местное';
 const zone=ZONES[currentCode];$('away').hidden=!zone
 try{
  if(!zoneFormat.has(zone))zoneFormat.set(zone,new Intl.DateTimeFormat('ru-RU',{hour:'2-digit',minute:'2-digit',timeZone:zone}))
  $('time').textContent=zoneFormat.get(zone).format(new Date())
  $('date').textContent=zone?countryName(currentCode):'Местное время'
 }catch(_){$('time').textContent=new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});$('date').textContent='Местное время'}
}
function renderPlaces(){
 const host=$('places')
 if(placesSource!==imported){
   placesSource=imported
   const counts=countryCounts()
   const codes=[...counts.keys()].sort((a,b)=>countryName(a).localeCompare(countryName(b),'ru'))
   const frag=document.createDocumentFragment()
   for(const code of ['',...codes]){
    const entry=button('',()=>{
     filters={...Discovery.base,place:code};tab='home';selected='';render()
     entry.focus({preventScroll:true})
    },'country-'+code,'country')
    entry.dataset.code=code
    const name=document.createElement('span'),count=document.createElement('small')
    name.textContent=code?flag(code)+'  '+countryName(code):'Весь мир'
    count.textContent=code?counts.get(code):merge().length
    entry.append(name,count)
    entry.onfocus=()=>{clock(code);globe.select(code);entry.scrollIntoView({block:'nearest'})}
    frag.append(entry)
   }
   host.replaceChildren(frag)
   host.addEventListener('focusout',e=>{if(!host.contains(e.relatedTarget))renderHero()})
 }
 for(const b of host.children)b.classList.toggle('active',b.dataset.code===filters.place)
 const item=host.querySelector('.active')
 if(item&&!host.contains(document.activeElement))item.scrollIntoView({block:'nearest'})
}

clock();setInterval(()=>clock(currentCode),10000);globe=new Globe($('earth'));render();focusKey('play');
})();
