process.env.UV_THREADPOOL_SIZE='20'
const fs=require('fs')
require('dns').setDefaultResultOrder('ipv4first')
global.window=global
require('./assets/catalog.js')
const urls=[...new Set(DIGITALTV_SEED.flatMap(c=>c.urls||[c.url]))]
const log='live-checks.jsonl'
const second='live-second.jsonl'
const seen=new Map()
if(fs.existsSync(log))for(let l of fs.readFileSync(log,'utf8').split('\n'))if(l)try{let x=JSON.parse(l);seen.set(x.u,x)}catch{}
const retry=process.argv.includes('--retry')
if(retry&&fs.existsSync(second))for(const l of fs.readFileSync(second,'utf8').trim().split('\n'))if(l){const x=JSON.parse(l);seen.set(x.u,x)}
function safe(u){
 let v=new URL(u),h=v.hostname
 if(!/^https?:$/.test(v.protocol)||v.username||v.password||/^(localhost$|127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[)|\.(local|internal)$/i.test(h))throw Error('restricted')
 return v
}
async function request(u,signal,media=false){
 for(let i=0;i<7;i++){
  const r=await fetch(safe(u),{signal,redirect:'manual',headers:{'User-Agent':'AndroidXMedia3/1.5.1',...(media?{Range:'bytes=0-2047'}:{})}})
  if([301,302,303,307,308].includes(r.status)&&r.headers.has('location')){
   u=new URL(r.headers.get('location'),u).href;r.body?.cancel().catch(()=>{});continue
  }
  if(!r.ok||!r.body){r.body?.cancel().catch(()=>{});throw Error('HTTP '+r.status)}
  let data=[],len=0,max=media?2048:512000
  for await(const part of r.body){
   data.push(part);len+=part.length
   if(len>=max||(!media&&len>=1024&&!Buffer.from(data[0]).toString('utf8',0,12).includes('#EXTM3U')))break
  }
  return [Buffer.concat(data),u]
 }
 throw Error('redirect')
}
function format(b){
 if(b.length<188)return ''
 if([0,1,2,3,4].some(i=>b[i]===71&&b[i+188]===71&&b[i+376]===71))return 'TS'
 if(/ftyp|styp|moof|sidx|mdat/.test(b.toString('latin1',0,128)))return 'MP4'
 if(b[0]===255&&(b[1]&240)===240||b.toString('ascii',0,3)==='ID3')return 'audio'
 return ''
}
async function probe(u){
 const signal=AbortSignal.timeout(retry?18000:11000)
 let height=0
 for(let depth=0;depth<4;depth++){
  const [b,base]=await request(u,signal)
  const direct=format(b)
  if(direct)return {ok:true,format:direct,height}
  const str=b.toString().trim()
  if(str.includes('<MPD')){
   if(/<ContentProtection/i.test(str))throw Error('protected')
   const video=str.match(/<AdaptationSet\b[^>]*(?:video|height=)[\s\S]*?<\/AdaptationSet>/i)?.[0]||str
   const rep=video.match(/<Representation\b[^>]+>/)?.[0]||''
   const attr=(s,k)=>s.match(new RegExp(k+'="([^"]+)"'))?.[1]
   const init=attr(video,'initialization')||attr(video,'sourceURL')
   if(!init)throw Error('DASH template')
   const relative=init.replaceAll('$RepresentationID$',attr(rep,'id')).replaceAll('$Bandwidth$',attr(rep,'bandwidth')).replaceAll('&amp;','&')
   const [header]=await request(new URL(relative,new URL(str.match(/<BaseURL>([^<]+)/)?.[1]||base,base)).href,signal,true)
   if(format(header)!=='MP4')throw Error('DASH init')
   return {ok:true,format:'DASH init',height:Number(attr(rep,'height')||0)}
  }
  if(!str.startsWith('#EXTM3U'))throw Error('not playlist')
  const rows=str.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  const variants=[]
  rows.forEach((v,i)=>{if(v.startsWith('#EXT-X-STREAM-INF:')&&rows[i+1]&&!rows[i+1].startsWith('#'))variants.push({url:rows[i+1],h:Number(v.match(/RESOLUTION=\d+x(\d+)/)?.[1]||0)})})
  if(variants.length){
   variants.sort((a,b)=>Math.abs(a.h-720)-Math.abs(b.h-720))
   height=Math.max(...variants.map(x=>x.h));u=new URL(variants[0].url,base).href;continue
  }
  const parts=rows.filter(x=>!x.startsWith('#'))
  if(!parts.length||!str.includes('#EXTINF'))throw Error('empty')
  const seg=new URL(parts.at(-2)||parts[0],base).href
  const [bytes]=await request(seg,signal,true)
  const type=format(bytes)
  if(!type)throw Error('unverified segment')
  return {ok:true,format:type,height}
 }
 throw Error('nesting')
}
const grouped=new Map()
for(const u of urls){
 let prior=seen.get(u)
 if(retry&&!prior)continue
 if(prior&&(!retry||prior.ok||/^HTTP (403|404|401|410|451)$|restricted/.test(prior.error)))continue
 const h=new URL(u).hostname
 if(!grouped.has(h))grouped.set(h,{n:0,q:[]})
 grouped.get(h).q.push(u)
}
let groups=[...grouped.values()].sort((a,b)=>b.q.length-a.q.length)
let running=0,done=0,total=groups.reduce((s,g)=>s+g.q.length,0)
function pump(){
 while(running<(retry?36:40)){
  const i=groups.findIndex(g=>g.n<(g.q.length>150?6:3))
  if(i<0)break
  const g=groups[i],u=g.q.pop();if(!g.q.length)groups.splice(i,1)
  g.n++;running++
  probe(u).catch(e=>({ok:false,error:e.cause?.code||e.message})).then(x=>{
   fs.appendFileSync(retry?second:log,JSON.stringify({u,...x,retry,time:Date.now()})+'\n')
   g.n--;running--;done++
   if(done%250===0||done===total)console.log(done,total)
   setImmediate(pump)
  })
 }
}
pump()
