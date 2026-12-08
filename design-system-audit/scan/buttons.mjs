import fs from 'node:fs'; import path from 'node:path'
const SRC = process.argv[2]
const files=[]; (function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name); if(e.isDirectory()){if(!/node_modules|__tests__|tests$/.test(e.name))w(p)} else if(/\.vue$/.test(e.name))files.push(p)}})(SRC)
const c={}, inc=(k,v)=>{c[k]??={};c[k][v]=(c[k][v]||0)+1}
let total=0, iconOnly=0
for(const f of files){const t=fs.readFileSync(f,'utf8')
 for(const m of t.matchAll(/<(?:MButton|m-button)\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/(?:MButton|m-button)>/g)){
  total++; const a=m[1], body=m[2]
  const get=(n)=>{const s=a.match(new RegExp(String.raw`\s${n}="([^"]*)"`)); if(s) return s[1]; const d=a.match(new RegExp(String.raw`\s:${n}="([^"]*)"`)); if(d) return /^'[\w-]+'$/.test(d[1].trim())?d[1].trim().slice(1,-1):'(dynamic)'; return null}
  const has=(n)=>new RegExp(String.raw`\s:?${n}(?=[\s=/>]|$)`).test(a)
  const v=get('variant')||'(none→primary)'; const o=has('outline')?'outline':'solid'
  inc('variant',v); inc('variant+outline',v+' / '+o); inc('size',get('size')||'(default)'); inc('shape',get('shape')||'(default)')
  inc('rounded', has('rounded')? 'rounded attr':'default'); inc('shadow',has('shadow')?'shadow attr':'default'); inc('danger',has('danger')?'danger':'-')
  const text=body.replace(/<template[\s\S]*?<\/template>/g,'').replace(/<[^>]+>/g,'').replace(/\{\{[\s\S]*?\}\}/g,'X').trim()
  const io=!text; if(io) iconOnly++; inc('content', io?'icon-only':(/<MIcon|<m-icon/.test(body)?'icon+text':'text-only'))
 }}
const sort=o=>Object.fromEntries(Object.entries(o).sort((a,b)=>b[1]-a[1]))
console.log('total MButton:',total)
for(const k in c) console.log('\n##',k, JSON.stringify(sort(c[k]),null,0))
