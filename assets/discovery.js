// Search operates on the local catalog. No viewing history or queries leave the TV.
window.Discovery=(()=>{
 const genres={
 All:'Все жанры',News:'Новости',Movies:'Кино',Sports:'Спорт',Kids:'Детям',Music:'Музыка',
 Series:'Сериалы',Documentary:'Документальное',Entertainment:'Развлечения',General:'Общие',
 Business:'Бизнес',Religious:'Религия',Education:'Образование',Culture:'Культура',
 Legislative:'Парламент',Cooking:'Кулинария',Lifestyle:'Стиль жизни',Outdoor:'На природе',
 Relax:'Отдых',Family:'Семейное',Animation:'Анимация',Public:'Общественные',
 Weather:'Погода',Classic:'Классика',Comedy:'Комедии',Shop:'Покупки',Auto:'Авто',
 Science:'Наука',Travel:'Путешествия',Interactive:'Интерактив',Undefined:'Другое'}
 const base={area:'All',place:'',genre:'All',definition:'',collection:'',sort:'',text:''}
 const cache=new WeakMap()
 const normalize=s=>s.toLocaleLowerCase().replace(/ё/g,'е').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zа-я0-9\u0370-\uffff]+/g,' ').trim()
 const col=new Intl.Collator('ru',{numeric:true,sensitivity:'base'})
 function filter(list,f,api){
   const words=normalize(f.text).split(/\s+/).filter(Boolean)
   const result=list.filter(c=>{
     if(f.place&&c.country!==f.place||!api.inRegion(c,f.area))return false
     if(f.genre!=='All'&&!c.group.split(';').includes(f.genre))return false
     if(f.definition&&!(c.height>=Number(f.definition)))return false
     if(f.collection==='saved'&&!api.fav.has(c.id))return false
     if(f.collection==='recent'&&!api.recent.includes(c.id))return false
     if(f.collection==='backup'&&!(c.urls?.length>1))return false
     if(words.length){
       if(!cache.has(c)){
         const value=normalize([c.name,c.country,api.countryName(c.country),api.countryNames.get(c.country),c.group,...c.group.split(';').map(k=>genres[k]),c.id.split('.')[0]].join(' '))
         cache.set(c,value+' '+value.replace(/ /g,''))
       }
       if(!words.every(w=>cache.get(c).includes(w)))return false
     }
     return true
   })
   if(f.sort==='name')result.sort((a,b)=>col.compare(a.name,b.name))
   else if(f.sort==='country')result.sort((a,b)=>col.compare(api.countryName(a.country),api.countryName(b.country))||col.compare(a.name,b.name))
   else if(f.sort==='quality')result.sort((a,b)=>(b.height||0)-(a.height||0))
   else if(f.collection==='recent')result.sort((a,b)=>api.recent.indexOf(a.id)-api.recent.indexOf(b.id))
   else if(words.length){
     const key=words.join(' ')
     const score=c=>normalize(c.name).startsWith(key)?0:1
     result.sort((a,b)=>score(a)-score(b))
   }
   return result
 }
 return {genres,base,filter}
})()

