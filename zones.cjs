const fs=require('fs'),zones={}
for(const l of fs.readFileSync('zone.tab','utf8').split(/\r?\n/)){
 if(!l||l.startsWith('#'))continue
 const [k,p,z]=l.split('\t');zones[k]??=z
}
Object.assign(zones,{RU:'Europe/Moscow',AU:'Australia/Sydney',BR:'America/Sao_Paulo',UA:'Europe/Kiev',CA:'America/Toronto',PS:'Asia/Hebron',UZ:'Asia/Tashkent',XK:'Europe/Belgrade'})
global.window=global;require('./assets/catalog.js')
for(const code of new Set(DIGITALTV_SEED.map(c=>c.country))){
 if(!zones[code])throw Error(code)
 new Intl.DateTimeFormat('ru',{timeZone:zones[code]})
}
fs.writeFileSync('assets/zones.js','window.ZONES='+JSON.stringify(zones)+';')

