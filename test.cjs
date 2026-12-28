const assert=require('node:assert')
global.window=global;require('./assets/world.js');require('./assets/catalog.js');require('./assets/globe.js')
const rows=DIGITALTV_SEED
assert.equal(new Set(rows.map(c=>c.id)).size,rows.length)
assert(rows.every(c=>c.name&&c.url&&c.group&&/^https?:/.test(c.url)&&String(c.logo||'').startsWith('https://')))
global.devicePixelRatio=1.5;global.addEventListener=()=>{}
let points=0,frames=0
const noop=()=>{}
const ctx=new Proxy({lineTo(x,y){assert(Number.isFinite(x+y));points++},createRadialGradient:()=>({addColorStop:noop})},{get:(obj,key)=>obj[key]||noop})
const globe=new Globe({clientWidth:660,clientHeight:250,getContext:()=>ctx})
let full=points;points=0;globe.moving=true;globe.draw()
console.log('Line segments at rest',full,'in motion',points);assert(points<full)
global.document={hidden:false};global.cancelAnimationFrame=()=>{};global.requestAnimationFrame=f=>setTimeout(()=>{frames++;f(performance.now())},16)
for(const code of ['CA','RU','JP','TD'])globe.select(code)
setTimeout(()=>{assert.equal(globe.selected,'TD');assert(!globe.moving);console.log('Frames',frames)},800)
