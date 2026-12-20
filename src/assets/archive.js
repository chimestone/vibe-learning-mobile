'use strict'
// Backups contain the note model only. Validate before using any imported IDs in markup.
const backupLimit=12*1024*1024
const byteCount=s=>new TextEncoder().encode(s).length
const check=(ok,message='备份结构有误，未更改本机笔记。')=>{if(!ok)throw new Error(message)}
const string=v=>typeof v==='string'
const keyID=v=>string(v)&&/^(?:[0-9a-f]{32}|[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/.test(v)
const noteID=v=>v==='intro'||keyID(v)
const unique=a=>Array.isArray(a)&&new Set(a).size===a.length
function checkQuote(q){
 if(q==null)return
 check(exact(q,['id','text','topic','original','step','position'])&&string(q.text))
 if(q.position!==undefined)check(Number.isInteger(q.position)&&q.position>=0&&q.position<=100)
 if(q.topic===true){check(exact(q,['topic','text']));return}
 check(keyID(q.id)&&(string(q.original)||Number.isInteger(q.step)&&q.step>=0&&q.step<32))
}
function checkSteps(steps){
 check(Array.isArray(steps)&&steps.length>0&&steps.length<=32)
 for(const s of steps){
  check(string(s?.say)&&s.say.trim()&&s.say.length<=1520)
  if(isChart(s)){
   check(exact(s,['scene','data','cursor','say'])&&validChart(s.scene,s.data))
   if(s.cursor!==undefined)check(within(s.cursor,0,chartRange(s).max))
  }else if(s.scene==='moon'){
   check(exact(s,['scene','phase','cursor','say'])&&orbit.includes(s.phase)&&(s.cursor===undefined||orbit.includes(s.cursor)))
  }else if(s.scene==='ice'){
   check(exact(s,['scene','phase','say'])&&Number.isInteger(s.phase)&&s.phase>=1&&s.phase<=3)
  }else if(s.scene==='meeting'){
   check(exact(s,['scene','km','a','b','say','cursor'])&&(s.cursor===undefined||within(s.cursor,0,100))&&motion({km:s.km,a:s.a,b:s.b})&&steps.length===1)
  }else if(s.scene==='compare'){
   check(exact(s,['scene','compare','left','right','say'])&&[s.compare,s.left,s.right].every(nonempty))
  }else check(exact(s,['from','relation','to','say'])&&[s.from,s.to,s.relation].every(nonempty))
 }
}
function checkNote(n){
 check(exact(n,['id','title','folder','original','tags','time','links','blocks','draft']))
 check(noteID(n.id)&&string(n.title)&&string(n.folder)&&Number.isSafeInteger(n.time)&&n.time>=0)
 check(n.original===undefined||string(n.original))
 check(unique(n.tags)&&n.tags.every(string)&&unique(n.links)&&n.links.every(noteID)&&!n.links.includes(n.id))
 check(Array.isArray(n.blocks)&&n.blocks.length<=5000&&unique(n.blocks.map(b=>b?.id)))
 for(const b of n.blocks){
  check(keyID(b?.id))
  if(b.steps){
   check(exact(b,['id','steps','index','preview','stale','source','previous']))
   checkSteps(b.steps)
   if(b.preview!==undefined)checkSteps(b.preview)
   if(b.previous!==undefined)checkSteps(b.previous)
   if(b.index!==undefined)check(Number.isInteger(b.index)&&b.index>=0&&b.index<b.steps.length)
  }else{
   check(exact(b,['id','text','ai','question','missing','quote','source','preview','initial'])&&string(b.text))
   checkQuote(b.quote)
   if(b.initial!==undefined)check(string(b.initial))
   if(b.preview!==undefined){check(b.missing===true);checkSteps(b.preview)}
  }
  if(b.source!==undefined)check(keyID(b.source))
  for(const flag of ['stale','ai','question','missing'])if(flag in b)check(typeof b[flag]==='boolean')
 }
 if(n.draft!=null){
  const d=n.draft
  check(exact(d,['quote','question','target','error'])&&string(d.question))
  checkQuote(d.quote)
  check(d.target==null||keyID(d.target))
  if(d.target){
   const target=n.blocks.find(b=>b.id===d.target)
   check(!target||target.steps||target.missing)
  }
  check(d.error===undefined||string(d.error))
 }
 check(byteCount(JSON.stringify(n))<=900000,'单篇笔记超出存储上限。')
}
function checkLibrary(items){
 check(Array.isArray(items)&&items.length>0&&items.length<=10000)
 const map=new Map()
 for(const n of items){
  checkNote(n)
  check(!map.has(n.id),'备份内有重复编号。')
  map.set(n.id,n)
 }
 for(const n of items)for(const id of n.links){
  check(map.has(id)&&!map.get(id).links.includes(n.id),'备份中的笔记关联不完整或重复。')
 }
}
async function digest(s){
 const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))
 return Array.from(new Uint8Array(buf),x=>x.toString(16).padStart(2,'0')).join('')
}
async function pack(items){
 checkLibrary(items)
 const manifest={format:'vibe-learning-mobile',version:1,created:Date.now(),count:items.length,notes:items}
 const payload=JSON.stringify(manifest)
 const hash=await digest(payload)
 const file=payload.slice(0,-1)+',"sha256":"'+hash+'"}'
 check(byteCount(file)<=backupLimit,'备份超过 12 MiB，本次未生成文件。')
 return file
}
async function unpack(raw){
 check(string(raw)&&byteCount(raw)<=backupLimit,'文件过大。')
 let data
 try{data=JSON.parse(raw)}catch{throw new Error('不是完整的 JSON 文件。')}
 check(exact(data,['format','version','created','count','notes','sha256'])&&data.format==='vibe-learning-mobile','请选择本应用的备份文件。')
 check(data.version===1,'此备份版本不受支持，请更新应用后重试。')
 const {sha256,...manifest}=data
 check(await digest(JSON.stringify(manifest))===sha256,'校验失败，文件可能已损坏。')
 check(Number.isSafeInteger(data.created)&&Array.isArray(data.notes)&&data.notes.length===data.count)
 checkLibrary(data.notes)
 return data
}
// A changed destination requires a new copy of each incoming link owner as well.
// Stable alternate IDs keep repeat imports idempotent without trusting a filename.
async function mergePlan(items,current){
 const local=new Map(current.map(n=>[n.id,n]))
 const parents=new Map(items.map(n=>[n.id,[]]))
 for(const n of items)for(const id of n.links)parents.get(id).push(n)
 const changed=items.filter(n=>local.has(n.id)&&JSON.stringify(n)!==JSON.stringify(local.get(n.id)))
 const affected=new Set(changed)
 for(const n of affected){
  for(const parent of parents.get(n.id))if(local.has(parent.id))affected.add(parent)
 }
 // An edited restored copy is also protected. Probe a deterministic next set of IDs,
 // preserving cycles as a unit instead of rewriting one endpoint at a time.
 const seeds=new Map()
 for(const n of affected)seeds.set(n.id,await digest('copy-v1:'+JSON.stringify(n)))
 let incoming
 for(let attempt=0;;attempt++){
  check(attempt<=current.length+items.length,'副本编号冲突，请保留原文件。')
  const remap=new Map()
  for(const [id,seed] of seeds){
   const next=(attempt?await digest(seed+':'+attempt):seed).slice(0,32)
   if(parents.has(next))break
   remap.set(id,next)
  }
  if(remap.size!==affected.size||new Set(remap.values()).size!==affected.size)continue
  // A newly imported owner can keep its ID while pointing at a restored
  // destination. Compare those rewritten links before allocating another copy.
  const queue=[...affected]
  for(let i=0;i<queue.length;i++){
   const n=queue[i]
   if(!remap.has(n.id))continue
   const candidate={...n,links:n.links.map(id=>remap.get(id)||id)}
   if(JSON.stringify(candidate)===JSON.stringify(local.get(n.id))){
    remap.delete(n.id)
    for(const owner of parents.get(n.id))if(remap.has(owner.id))queue.push(owner)
   }
  }
  incoming=[]
  let conflict=false
  for(const n of items){
   const copy={...n,id:remap.get(n.id)||n.id,links:n.links.map(id=>remap.get(id)||id)}
   if(!local.has(copy.id))incoming.push(copy)
   else if(JSON.stringify(copy)!==JSON.stringify(local.get(copy.id))){conflict=true;break}
  }
  if(!conflict)break
 }
 checkLibrary([...current,...incoming])
 check(byteCount(JSON.stringify([...current,...incoming]))<=backupLimit-256,'合并后超过 12 MiB，无法安全恢复。')
 return {incoming,conflicts:incoming.filter(x=>!parents.has(x.id)).length,skipped:items.length-incoming.length}
}
let archiveSession=0
async function createArchive(){
 const page=view
 try{
  const raw=await pack(notes)
  if(page===view)Phone.writeBackup(raw)
 }catch(e){if(page===view){view.error=e.message;render()}}
}
async function previewArchive(raw,error=''){
 if(view.name!=='archive')return
 const token=++archiveSession,page=view
 try{
  check(!error,error)
  const data=await unpack(raw)
  const plan=await mergePlan(data.notes,notes)
  if(page===view&&token===archiveSession){
   const originals=new Set(data.notes.map(n=>n.id))
   view.plan={...plan,page:0,originals,created:data.created,count:data.count}
   view.error='';render(0)
  }
 }catch(e){
  if(page===view&&token===archiveSession){delete view.plan;view.error=e.message;render(0)}
 }
}
function applyArchive(){
 const incoming=view.plan.incoming
 if(!incoming.length)return
 if(!Phone.restore(JSON.stringify(incoming))){
  view.error='写入失败，未合并。请检查空间并重新选择备份。'
  delete view.plan;render(0);return
 }
 notes=notes.concat(incoming)
 historyPages=[];view={name:'home',q:'',dir:null}
 render(0);toast('已恢复 '+incoming.length+' 篇笔记')
}
function archive(){
 const p=view.plan
 const heading=header()+'<h1>备份与恢复</h1>'
 if(!p)return heading+'<section class="step"><h2>备份全部 '+notes.length+' 篇</h2><p>包含正文、图解、草稿、引文和关联。不含模型设置与令牌。</p><p>默认用密码加密。请记好密码，忘记后无法恢复。</p>'+
 button('保存备份',createArchive,'primary')+'</section><h2>从文件恢复</h2><p>支持加密文件和旧版 JSON。先核对数量，确认后只新增，不覆盖原件。</p>'+
 button('选择备份文件',()=>Phone.pickBackup(),'soft')+'<p class="warn" role="alert">'+esc(view.error)+'</p>'
 const size=8,pages=Math.ceil(p.incoming.length/size)
 const turn=offset=>{p.page+=offset;render(0)}
 return heading+'<h2>恢复前核对</h2><p>'+esc(new Date(p.created).toLocaleString('zh-CN'))+' · 共 '+p.count+' 篇</p><div class="step">新增 '+p.incoming.length+' 篇，跳过相同的 '+p.skipped+' 篇。<p>其中 '+p.conflicts+' 篇因版本或关联不同，另存副本。</p></div>'+
 p.incoming.slice(p.page*size,(p.page+1)*size).map(n=>'<p class="restore-item"><b>'+
  (p.originals.has(n.id)?'新增':'另存副本')+'</b> · '+esc(n.folder?n.folder+'/':'')+esc(n.title||'未命名笔记')+'</p>').join('')+
 (pages>1?'<nav>'+button('上一页',()=>turn(-1),'',!p.page)+'<span>第 '+(p.page+1)+' / '+pages+' 页</span>'+
  button('下一页',()=>turn(1),'',p.page===pages-1)+'</nav>':'')+
 button('确认新增 '+p.incoming.length+' 篇',applyArchive,'primary',!p.incoming.length)+button('取消',()=>{delete view.plan;render(0)})
}
