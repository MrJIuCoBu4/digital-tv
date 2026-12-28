const fs=require('fs'),assert=require('assert')
const s=fs.readFileSync('assets/app.js','utf8')
const grid={children:[],append(x){this.children.push(x)},prepend(x){this.children.unshift(x)},get firstChild(){return this.children[0]},get lastChild(){return this.children.at(-1)}}
function card(i){return {i,getBoundingClientRect(){return {top:0}},remove(){grid.children.splice(grid.children.indexOf(this),1)}}}
const $=id=>id==='channels'?grid:{scrollTop:0}
global.window=global;require('./assets/catalog.js')
const shown=Array.from({length:DIGITALTV_SEED.length},(_,i)=>i)
grid.children=shown.slice(0,48).map(card)
eval(s.slice(s.indexOf('let first=0'),s.indexOf("$('channel-scroll').addEventListener('scroll'"))+
'for(const i of [...shown,...shown.slice().reverse()]){ensureCard(i);assert.equal(grid.children[i-first].i,i);assert(grid.children.length<=48)}')
console.log(DIGITALTV_SEED.length+' forward and backward OK')
