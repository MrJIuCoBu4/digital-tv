const fs=require('fs')
require('dns').setDefaultResultOrder('ipv4first')
global.window=global
require('./assets/catalog.js')

const log='logo-live.jsonl'
const urls=[...new Set(DIGITALTV_SEED.map(c=>(c.logo||'').trim()).filter(u=>u.startsWith('https://')))]
const seen=new Map()
if(fs.existsSync(log)){
 for(const line of fs.readFileSync(log,'utf8').split('\n')){
  if(!line) continue
  try{const row=JSON.parse(line); const prev=seen.get(row.u); if(!prev||row.ok) seen.set(row.u,row)}catch{}
 }
}

const UA='Mozilla/5.0 (Linux; Android 12; Smart TV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
const WIKI_UA='DigitalTV/0.15 (https://github.com/MrJIuCoBu4/digital-tv; catalog logo check)'

function pngSize(b){
 if(b.length<24||b[0]!==137||b[1]!==80) return null
 return {format:'png',width:b.readUInt32BE(16),height:b.readUInt32BE(20)}
}
function gifSize(b){
 if(b.length<10||b.toString('ascii',0,3)!=='GIF') return null
 return {format:'gif',width:b.readUInt16LE(6),height:b.readUInt16LE(8)}
}
function jpegSize(b){
 if(b.length<4||b[0]!==255||b[1]!==216) return null
 let i=2
 while(i+9<b.length){
  if(b[i]!==255){i++;continue}
  const marker=b[i+1]
  if(marker===216||marker===217||marker===1||(marker>=208&&marker<=215)){i+=2;continue}
  const len=b.readUInt16BE(i+2)
  if(marker>=192&&marker<=207&&marker!==196&&marker!==200&&marker!==204){
   return {format:'jpg',width:b.readUInt16BE(i+7),height:b.readUInt16BE(i+5)}
  }
  i+=2+len
 }
 return {format:'jpg',width:0,height:0}
}
function webpSize(b){
 if(b.length<30||b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP') return null
 const chunk=b.toString('ascii',12,16)
 if(chunk==='VP8X'&&b.length>=30) return {format:'webp',width:1+b[24]+(b[25]<<8)+(b[26]<<16),height:1+b[27]+(b[28]<<8)+(b[29]<<16)}
 if(chunk==='VP8 '&&b.length>=30) return {format:'webp',width:b.readUInt16LE(26)&0x3fff,height:b.readUInt16LE(28)&0x3fff}
 if(chunk==='VP8L'&&b.length>=25){
  const bits=b.readUInt32LE(21)
  return {format:'webp',width:(bits&0x3fff)+1,height:((bits>>14)&0x3fff)+1}
 }
 return {format:'webp',width:0,height:0}
}
function inspect(b,type){
 const head=b.toString('utf8',0,Math.min(b.length,240)).trim()
 if(/<svg[\s>]/i.test(head)||/image\/svg/i.test(type||'')) return {ok:true,format:'svg',width:2,height:2}
 if(/<!doctype html|<html/i.test(head)) throw Error('not image')
 const size=pngSize(b)||gifSize(b)||jpegSize(b)||webpSize(b)
 if(size){
  if(size.width===1&&size.height===1) throw Error('blank')
  if(size.width>1&&size.height>1) return {ok:true,...size}
  if(size.format==='jpg'||size.format==='webp') return {ok:true,...size,width:size.width||2,height:size.height||2}
 }
 if(b.length>12&&b.toString('ascii',4,8)==='ftyp'&&/avif|avis|mif1/i.test(b.toString('ascii',8,16))) return {ok:true,format:'avif',width:2,height:2}
 throw Error('not image')
}
function safe(u){
 const v=new URL(u)
 if(v.protocol!=='https:'||v.username||v.password) throw Error('restricted')
 const h=v.hostname
 if(/^(localhost$|127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[)/i.test(h)||/\.(local|internal)$/i.test(h)) throw Error('restricted')
 return v
}
function transient(error){
 return /429|timeout|ECONNRESET|ECONNREFUSED|EAI_AGAIN|UND_ERR|503|502|500|fetch failed/i.test(error||'')
}
async function probe(u){
 const host=new URL(u).hostname
 const wiki=/wikimedia\.org$|wikipedia\.org$/i.test(host)
 const signal=AbortSignal.timeout(wiki?20000:30000)
 const r=await fetch(safe(u),{signal,redirect:'follow',headers:{'User-Agent':wiki?WIKI_UA:UA,Accept:'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',Referer:''}})
 if(r.status===429||r.status===503) {r.body?.cancel().catch(()=>{}); throw Error('HTTP '+r.status)}
 if(!r.ok||!r.body){r.body?.cancel().catch(()=>{}); throw Error('HTTP '+r.status)}
 const type=r.headers.get('content-type')||''
 const chunks=[]; let len=0
 for await(const part of r.body){
  chunks.push(part); len+=part.length
  if(len>=512000) break
 }
 const info=inspect(Buffer.concat(chunks),type)
 return info
}

const pending=urls.filter(u=>{
 const prev=seen.get(u)
 return !prev||(!prev.ok&&transient(prev.error))
})
const grouped=new Map()
for(const u of pending){
 const h=new URL(u).hostname
 if(!grouped.has(h)) grouped.set(h,{n:0,q:[]})
 grouped.get(h).q.push(u)
}
const groups=[...grouped.entries()].map(([host,g])=>({host,...g}))
const limit=host=>/wikimedia\.org$|wikipedia\.org$/i.test(host)?1:/tmsimg\.com$|m3u\.cl$/i.test(host)?1:/imgur\.com$/i.test(host)?4:2
let running=0,done=0,total=pending.length
console.log('logo urls',urls.length,'pending',total)
function pump(){
 while(running<8){
  const i=groups.findIndex(g=>g.q.length&&g.n<limit(g.host))
  if(i<0) break
  const g=groups[i], u=g.q.pop()
  if(!g.q.length) groups.splice(i,1)
  g.n++; running++
  const wait=/wikimedia\.org$|wikipedia\.org$/i.test(g.host)?900:0
  Promise.resolve().then(()=>wait?new Promise(r=>setTimeout(r,wait)):null).then(()=>probe(u)).catch(e=>({ok:false,error:e.cause?.code||e.message})).then(x=>{
   fs.appendFileSync(log,JSON.stringify({u,...x,time:Date.now()})+'\n')
   g.n--; running--; done++
   if(done%100===0||done===total) console.log(done,total)
   setImmediate(pump)
  })
 }
 if(!running&&!groups.some(g=>g.q.length)&&done===total) console.log('logo check done')
}
if(!total) console.log('logo check done')
else pump()
