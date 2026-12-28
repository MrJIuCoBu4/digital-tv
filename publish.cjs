const fs=require('fs'),assert=require('node:assert')
global.window=global
require('./assets/catalog.js')

function loadJsonl(files){
 const results=new Map()
 for(const file of files){
  if(!fs.existsSync(file)) continue
  for(const line of fs.readFileSync(file,'utf8').split('\n')){
   if(!line) continue
   const row=JSON.parse(line)
   const prev=results.get(row.u)
   if(!prev||row.ok) results.set(row.u,row)
  }
 }
 return results
}
function cleanName(name){
 const text=String(name||'')
 if(/group-title=/.test(text)&&text.includes(',')) return text.slice(text.lastIndexOf(',')+1).trim()
 return text.trim()
}

const streams=loadJsonl(['live-checks.jsonl','live-second.jsonl'])
const logos=loadJsonl(['logo-live.jsonl'])
const rows=[]
let droppedLogo=0, droppedStream=0, renamed=0
for(const channel of DIGITALTV_SEED){
 const name=cleanName(channel.name)
 if(name!==channel.name) renamed++
 const logo=(channel.logo||'').trim()
 const logoOk=logo.startsWith('https://')&&logos.get(logo)?.ok
 const urls=(channel.urls||[channel.url]).filter(u=>streams.get(u)?.ok)
 if(!logoOk){droppedLogo++; continue}
 if(!urls.length){droppedStream++; continue}
 const item={...channel,name,logo,url:urls[0],height:streams.get(urls[0]).height||channel.height||0}
 if(urls.length>1) item.urls=urls
 else delete item.urls
 rows.push(item)
}

const pendingStreams=[...new Set(DIGITALTV_SEED.flatMap(c=>c.urls||[c.url]))].filter(u=>!streams.has(u)).length
const pendingLogos=[...new Set(DIGITALTV_SEED.map(c=>(c.logo||'').trim()).filter(u=>u.startsWith('https://')))].filter(u=>!logos.has(u)).length
const summary={
 channels:rows.length,
 countries:new Set(rows.map(c=>c.country)).size,
 unique:new Set(rows.flatMap(c=>c.urls||[c.url])).size,
 checked:streams.size,
 pending:pendingStreams+pendingLogos,
 good:[...streams.values()].filter(x=>x.ok).length,
 disabled:[...streams.values()].filter(x=>!x.ok).length,
 logos:[...logos.values()].filter(x=>x.ok).length,
 droppedLogo,
 droppedStream,
 renamed,
 genres:new Set(rows.flatMap(c=>c.group.split(';'))).size
}
console.log(summary)
if(process.argv.includes('--stats')) process.exit()
assert(rows.length>0)
if(!process.argv.includes('--preview')){
 assert.equal(pendingStreams,0)
 assert.equal(pendingLogos,0)
}
assert(rows.every(c=>c.logo.startsWith('https://')&&logos.get(c.logo)?.ok))
assert(rows.flatMap(c=>c.urls||[c.url]).every(u=>streams.get(u)?.ok))
assert(rows.every(c=>c.name&&!/group-title=|like Gecko/.test(c.name)))
fs.writeFileSync('assets/catalog.js','window.DIGITALTV_SEED='+JSON.stringify(rows)+';')
fs.writeFileSync('verification.json',JSON.stringify(summary,null,2))
