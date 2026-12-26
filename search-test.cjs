global.window=global
const assert=require('node:assert/strict')
require('./assets/discovery.js');require('./assets/catalog.js')
const rows=DIGITALTV_SEED
const api={inRegion:(c,r)=>r==='All'||r==='Europe'&&c.country==='RU',countryName:x=>x==='RU'?'Россия':x,countryNames:new Map(),fav:new Set([rows[1].id]),recent:[rows[3].id,rows[2].id]}
const run=f=>Discovery.filter(rows,{...Discovery.base,...f},api)
assert.equal(run({}).length,rows.length)
assert.deepEqual(run({collection:'saved'}),[rows[1]])
assert.deepEqual(run({collection:'recent'}),[rows[3],rows[2]])
assert.equal(run({text:'Россия новости'}).length,rows.filter(x=>x.country==='RU'&&x.group.split(';').includes('News')).length)
assert.deepEqual(run({place:'RU',definition:'720',genre:'News'}),rows.filter(x=>x.country==='RU'&&x.height>=720&&x.group.split(';').includes('News')))
assert(run({sort:'quality'})[0].height>=720)
assert(run({text:'несуществующийканал9999'}).length===0)
assert(run({collection:'backup'}).every(c=>c.urls.length>1))
console.log('Search tests passed')

