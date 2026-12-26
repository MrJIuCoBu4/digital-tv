const fs=require('fs'),assert=require('node:assert')
global.window=global;require('./original.cjs')
const results=new Map(),initial=new Map()
for(const file of ['checks','second','recovered']){
 if(!fs.existsSync(file+'.jsonl'))continue
 for(const line of fs.readFileSync(file+'.jsonl','utf8').trim().split('\n')){
   if(!line)continue
   const x=JSON.parse(line)
   if(!x.retry)initial.set(x.u,x)
   if(!results.get(x.u)?.ok)results.set(x.u,x)
 }
}
const all=new Set(DIGITALTV_SEED.flatMap(c=>c.urls||[c.url]))
const good=new Set([...results.values()].filter(x=>x.ok).map(x=>x.u))
const rows=[],report=[]
for(const c of DIGITALTV_SEED){
 const urls=c.urls||[c.url],active=urls.filter(u=>good.has(u))
 for(const u of urls){
   const x=results.get(u)
   report.push([c.id,c.name,c.country,new URL(u).hostname,x?.ok?'OK':x?'OFF':'PENDING',x?.format||x?.error||'',x?.height||'',x?new Date(x.time).toISOString():''])
 }
 if(active.length){
   const item={...c,url:active[0],height:results.get(active[0]).height||0}
   if(active.length>1)item.urls=active;else delete item.urls
   rows.push(item)
 }
}
const pending=[...all].filter(x=>!initial.has(x)).length
const summary={channels:rows.length,countries:new Set(rows.map(c=>c.country)).size,unique:all.size,checked:initial.size,pending,good:good.size,disabled:results.size-good.size,recovered:[...good].filter(u=>!initial.get(u)?.ok).length,genres:new Set(rows.flatMap(c=>c.group.split(';'))).size}
console.log(summary)
if(process.argv.includes('--stats'))process.exit()
assert(rows.length>0)
if(!process.argv.includes('--preview'))assert.equal(pending,0)
assert(rows.flatMap(c=>c.urls||[c.url]).every(u=>good.has(u)))
const cell=s=>'"'+String(s).replace(/^([=+\-@])/,"'$1").replaceAll('"','""')+'"'
fs.writeFileSync('channels.csv','\ufeff'+[['ID','Канал','Страна','Сервер','Статус','Формат или ошибка','Макс. высота','Время UTC'],...report].map(r=>r.map(cell).join(';')).join('\r\n'))
fs.writeFileSync('assets/catalog.js','window.DIGITALTV_SEED='+JSON.stringify(rows)+';')
fs.writeFileSync('verification.json',JSON.stringify(summary,null,2))

