const fs=require('fs')
global.window={}
require('./seed.js')
const src=fs.readFileSync('assets/app.js','utf8')
const parse=new Function(src.slice(src.indexOf('function parseM3U'),src.indexOf('window.parseM3U'))+';return parseM3U')()
const channels=parse(fs.readFileSync('index.m3u','utf8'),true)
const result=new Map()
for(const x of [...window.DIGITALTV_SEED,...channels]){
 const c=result.get(x.id)
 if(!c)result.set(x.id,x)
 else c.urls=[...new Set([c.url,...c.urls||[],x.url,...x.urls||[]])]
}
const rows=[...result.values()]
console.log(rows.length,new Set(rows.map(x=>x.country)).size,rows.filter(x=>x.urls?.length>1).length,rows.filter(x=>x.country==='TD').map(c=>c.name))
fs.writeFileSync('assets/catalog.js','window.DIGITALTV_SEED='+JSON.stringify(rows)+';')

