'use strict'
const $=s=>document.querySelector(s)
const main=$('main')
let listStart=0,notes=[],historyPages=[],view={name:'home',q:'',dir:null},actions=[],pending=null,timer,dirty=false
const find=id=>notes.find(n=>n.id===id)
const related=n=>notes.filter(t=>n.links.includes(t.id)||t.links.includes(n.id))
function theme(){document.documentElement.classList.toggle('dark',Phone.dark())}
function toast(s){
 if(dirty)return
 clearTimeout(timer);$('#status').textContent=s
 timer=setTimeout(()=>$('#status').textContent='',3000)
}
function save(n){
 n.time=Date.now()
 dirty=!Phone.save(JSON.stringify(n))
 $('#status').textContent=dirty?'保存失败，请缩短笔记或检查空间。离开前请导出。':''
 if(dirty)clearTimeout(timer)
 return !dirty
}
function button(label,fn,c='',disabled=false,pressed){
 return `<button ${pressed===undefined?'':'aria-pressed="'+pressed+'"'} class="${c}" data-a="${actions.push(fn)-1}" ${disabled?'disabled':''}>${label}</button>`
}
main.addEventListener('pointerdown',e=>{
 const el=e.target.closest('section')?.querySelector('.copy')
 const sel=getSelection()
 if(el&&e.target.closest('button')&&el.contains(sel.anchorNode)&&el.contains(sel.focusNode)){
  view.selection={[el.parentNode.id]:sel.toString().trim()}
 }else delete view.selection
})
main.onclick=e=>{
 const b=e.target.closest('button')
 if(b&&!b.disabled)actions[b.dataset.a]()
 else if(!b)tapChart(e)
}
function go(name,params={}){
 if(dirty){toast('请先缩短笔记或导出副本');return}
 historyPages.push({...view,y:scrollY})
 view={name,...params};render(0)
}
function back(){
 if(pending){cancel();return true}
 if(dirty){toast('更改尚未保存，请先缩短笔记或导出副本');return true}
 if(!historyPages.length)return false
 view=historyPages.pop()
 render(view.y||0)
 return true
}
const openNote=n=>go('read',{id:n.id})
const header=(extra='')=>'<header>'+button('‹ 返回',back)+extra+'</header>'
const settings=()=>button('模型设置',()=>Phone.configure())
const download=n=>button('导出副本',()=>Phone.exportFile((n.title.trim()||'笔记').slice(0,60).replace(/[\\/:*?"<>|\x00-\x1f]/g,'_'),exportNote(n)))
const tagList=n=>n.tags.map(t=>'#'+t).join(' ')
function create(ask){
 const n={id:uid(),title:'',blocks:ask?[]:[textBlock('')],draft:ask?{question:''}:null,
 folder:view.dir||'',tags:[],links:[]}
 if(!save(n)){dirty=false;toast('无法创建笔记，请检查本机空间');return}
 notes.unshift(n)
 go('read',{id:n.id,editing:!ask})
 $(ask?'#question':'#title').focus()
}
function lab(){
 const s=view.sample??={scene:'meeting',km:120,a:40,b:20,say:'两辆车同时从两端匀速相向行驶。每小时缩短的间距等于两车速度之和。'}
 const field=(id,name)=>'<label>'+name+'<input type="number" inputmode="decimal" id="'+id+'" value="'+s[id]+'"></label>'
 return header('<nav>'+button('试试两把锁',()=>go('locks'))+button('更多图解',()=>go('gallery'),'soft')+'</nav>')+'<h1>两辆车何时相遇？</h1><p>'+esc(s.say)+'</p><div class="row">'+
 field('km','间距 km')+field('a','甲 km/h')+field('b','乙 km/h')+'</div>'+
 button('更新条件',()=>{
  const v={km:Number($('#km').value),a:Number($('#a').value),b:Number($('#b').value)}
  if(!motion(v)){toast('请填入 0.001 到 1000000 之间的正数');return}
  Object.assign(s,v);delete s.cursor;render()
 },'soft')+'<div class="step">'+meeting(s)+interactive(s,0)+'</div>'+
 button('保存为笔记',()=>{
  if(['km','a','b'].some(id=>Number($('#'+id).value)!==s[id])){toast('请先更新条件');return}
  const n={id:uid(),title:'两辆车何时相遇？',tags:['离线实验'],links:[],folder:'',blocks:[textBlock(condition(s)),{id:uid(),steps:[{...s}]}]}
  if(!save(n)){dirty=false;toast('保存失败，请检查存储空间');return}
  notes.unshift(n);view={name:'read',id:n.id};render(0)
 },'primary')
}
function home(){
 return `<header><div class="brand"><svg viewBox="0 0 32 32"><path fill="currentColor" d="M1 6Q9 4 15 10V29Q9 23 1 25ZM17 10Q23 4 31 6V25Q23 23 17 29Z"/><path fill="#d4863c" d="M16 0L20 4L16 8L12 4Z"/></svg>Vibe Learning</div><nav class="look-settings">${button("外观",()=>go("appearance"))}${settings()}</nav></header>
 <div class="hero">${design==='classic'?`<svg viewBox="0 0 100 90"><circle cx="63" cy="36" r="24" fill="#ffc27a"/><g fill="none" stroke="currentColor" opacity=".65"><ellipse cx="55" cy="43" rx="55" ry="16" transform="rotate(-35 55 43)"/><ellipse cx="55" cy="43" rx="47" ry="14" transform="rotate(40 55 43)"/></g><circle cx="27" cy="20" r="5" fill="currentColor"/></svg>
 <h1>今天想弄懂什么？</h1>`:`<div class="cover">${artwork(design)}<h1>今天想弄懂什么？</h1></div>`}<nav>${button('＋ 新建提问',()=>create(true),'primary')}${button('写空白笔记',()=>create(false))}</nav></div>
 <input id="search" type="search" aria-label="搜索笔记" placeholder="搜索标题、正文或 #标签" value="${esc(view.q)}">
 <nav class="library">${button('离线实验',()=>go('lab'))}${button('备份与恢复',()=>go('archive'))}</nav>
 <div id="results"></div>`
}
function matches(n,q){
 return [n.title,n.original,n.folder,tagList(n),n.draft?.question,...n.blocks.flatMap(b=>[b.text,b.quote?.text,...(b.steps||[]).flatMap(s=>[s.say,condition(s)])])].join(' ').toLowerCase().includes(q)
}
function list(){
 actions.length=listStart
 const d=view.dir,q=view.q.trim().toLowerCase()
 const folder=dir=>{view.dir=dir;render(0)}
 let html='<header><b>'+(d===null?'最近笔记':esc(d||'全部文件夹'))+'</b>'+button(d===null?'文件夹':'最近笔记',()=>folder(d===null?'':null),'soft')+'</header>'
 if(d!==null){
  const prefix=d?d+'/':''
  const dirs=new Set(notes.map(n=>n.folder).filter(x=>x.startsWith(prefix)&&x!==d).map(x=>x.slice(prefix.length).split('/')[0]))
  if(d)html+=button('↑ 上一级',()=>folder(d.split('/').slice(0,-1).join('/')))
  html+='<nav>'+[...dirs].map(x=>button('▸ '+esc(x),()=>folder(prefix+x),'soft')).join('')+'</nav>'
 }
 const items=notes.filter(n=>(d===null||n.folder===d)&&matches(n,q)).sort((a,b)=>b.time-a.time)
 $('#results').innerHTML=html+'<div class="list">'+items.map(n=>button(
   (n.id==='intro'?'<div class="eyebrow">开始　·　离线示例</div>':'')+esc(n.title||n.draft?.question||'未命名笔记')+
   '<small>'+esc([n.draft?'草稿':'',n.folder,tagList(n),new Date(n.time).toLocaleDateString('zh-CN')].filter(Boolean).join('　'))+'</small>',
   ()=>openNote(n),'note'+(n.id==='intro'?' demo':''))).join('')+(items.length?'':'<p>这里还没有匹配的笔记</p>')+'</div>'
}
function organize(n){
 return header(download(n))+'<h1>整理笔记</h1><label>文件夹 · 用 / 分层，例如 自然/物理<input id="folder" list="folders" value="'+esc(n.folder)+'"></label><datalist id="folders">'+
 [...new Set(notes.map(x=>x.folder))].map(f=>'<option value="'+esc(f)+'"></option>').join('')+'</datalist>'+
 '<label>标签 · 用空格分开<input id="tags" value="'+esc(n.tags.join(' '))+'"></label>'+
 button('保存整理',()=>{
   n.folder=$('#folder').value.split('/').map(x=>x.trim()).filter(Boolean).join('/')
   n.tags=[...new Set($('#tags').value.split(/[\s，,]+/).map(t=>t.replace(/^#+/,'')).filter(Boolean))]
   if(save(n))back()
 },'primary')+'<hr><p class="small">导出为独立 HTML，展开全部步骤，公式保留源文。卸载会移除本地笔记。</p>'
}
function libraryGraph(){
 const index=new Map(notes.map(n=>[n.id,n]))
 const nodes=notes.filter(n=>n.links.length)
 const linked=new Set()
 const groups=nodes.map(n=>{
  linked.add(n.id)
  const targets=n.links.map(id=>{
   linked.add(id)
   const t=index.get(id)
   return '<div class="branch">'+button(esc(t.title||'未命名笔记')+' ›',()=>openNote(t),'node')+'</div>'
  }).join('')
  return '<section>'+button(esc(n.title||'未命名笔记'),()=>openNote(n),'root')+targets+'</section>'
 }).join('')
 const alone=notes.filter(n=>!linked.has(n.id))
 return header()+'<h1>全库关联</h1><p class="small">每条线表示手动关联。同一篇笔记可以出现在多组中。</p>'+groups+
 (alone.length?'<h2>尚未关联</h2>'+alone.map(n=>button(esc(n.title||'未命名笔记'),()=>openNote(n),'note')).join(''):'')
}
function graph(n){
 const near=related(n)
 return header(button('全库关联',()=>go('libraryGraph')))+'<h1>知识图谱</h1><div class="root">'+esc(n.title||'当前笔记')+'</div>'+
 near.map(t=>'<div class="branch">'+button(esc(t.title||'未命名笔记')+' ›',()=>openNote(t),'node')+
 button('解除关联',()=>{
   const owner=t.links.includes(n.id)?t:n
   const before=owner.links
   owner.links=owner.links.filter(x=>x!==(owner===n?t.id:n.id))
   if(!save(owner)){owner.links=before;dirty=false;toast('未解除关联，请检查空间')}
   render()
 })+'</div>').join('')+
 '<hr><h2>关联其他笔记</h2>'+notes.filter(t=>t!==n&&!near.includes(t)).map(t=>button('＋ '+esc(t.title||'未命名笔记'),()=>{
   n.links.push(t.id);if(!save(n)){n.links.pop();dirty=false;toast('未能关联，请检查空间')};render()
 },'note')).join('')+(notes.length===1?'<p>再写一篇笔记，就能在这里连接它们。</p>':'')
}
function startAsk(n,quote=null,target=null){
 if(n.draft){view.fold=false;render();$('#question')?.focus();toast('请先处理已有草稿');return}
 n.draft={question:target?'请重新绘制这段内容的图解，保留关键条件。':'',quote,target}
 save(n);view.editing=false;view.fold=false;render()
 $('#question').focus()
}
function composer(n){
 const d=n.draft
 if(!d)return ''
 if(pending)return '<progress></progress><p>等待回答，问题已保存在本机。</p>'+button('取消生成',cancel,'soft')
 return `<hr><h2>${d.target?'重新生成图解':n.blocks.length?'继续追问':'想学什么？'}</h2>
 ${d.quote?'<blockquote>'+esc(d.quote.text)+'</blockquote>':''}
 <textarea id="question" aria-label="问题" placeholder="例如，为什么月亮有时只亮一半？">${esc(d.question)}</textarea>
 <p class="small">只发送问题、上方引用和图解要求。一次请求可能计费，取消后仍可能计费。</p>
 <p class="warn" role="alert">${esc(d.error)}</p>
 <nav>${button(d.error?'重新发送':'生成图解',()=>send(n),'primary')}${settings()}${button('收起草稿',()=>{view.fold=true;render()})}
 ${button('放弃提问',()=>{delete n.draft;save(n);render()})}</nav>`
}
function send(n){
 const d=n.draft
 if(!d.question.trim()){toast('请先写下问题');return}
 delete d.error
 if(!save(n))return
 pending=n;render()
 Phone.ask(instructions+(d.quote?'引用：'+d.quote.text+'\n':'')+'问题：'+d.question)
}
function cancel(){
 Phone.cancel();receive('','已取消，草稿已保留。')
}
function receive(raw,error){
 const n=pending
 if(!n)return
 pending=null
 const d=n.draft
 if(error){d.error=error;save(n);render();$('#question')?.scrollIntoView();return}
 const r=decode(raw)
 if(d.target){
  const b=n.blocks.find(x=>x.id===d.target)
  if(!b||(!b.steps&&!b.missing)||!r.steps)d.error=(r.reason||'没有找到原图')+'，原内容已保留。'
  else{b.preview=r.steps;delete n.draft}
 }else{
  if(!n.blocks.length&&!n.title){n.title=d.question.trim();n.original=n.title}
  if(n.blocks.length||n.title!==d.question.trim()||d.quote)n.blocks.push({...textBlock(d.question),quote:d.quote,question:true})
  const answer={...textBlock(r.answer),ai:true}
  n.blocks.push(answer)
  if(r.steps)n.blocks.push({id:uid(),steps:r.steps,source:answer.id})
  else n.blocks.push({...textBlock('图解生成失败，'+r.reason+'。'),missing:true,source:answer.id})
  if(r.photo)n.blocks.push(textBlock('此处需要真实照片，当前仅有文字或示意图。'))
  delete n.draft
 }
 save(n);render()
 if(d.error)$('#question')?.scrollIntoView()
 else if(d.target)document.getElementById(d.target)?.scrollIntoView()
 else if(n.blocks.length<=3)scrollTo(0,0)
 else main.querySelector('section:last-of-type')?.scrollIntoView({block:'nearest'})
}
function redraw(n,b){
 const source=n.blocks.find(t=>t.id===b.source)
 const lines=[n.title,source?.text,...(b.steps||[]).map(describeStep)]
 startAsk(n,{id:b.id,step:b.index||0,text:lines.filter(Boolean).join('\n')},b.id)
}
function preview(n,b){
 if(!b.preview)return ''
 return '<h2>新图预览</h2>'+b.preview.map(t=>'<div class="step">'+picture(t)+'<p class="formula">'+esc(t.say)+'</p></div>').join('')+
 button(b.missing?'插入图解':'替换原图',()=>{
  if(b.steps)b.previous=b.steps
  else{delete b.text;delete b.missing}
  b.steps=b.preview;b.index=0;delete b.preview;delete b.stale;save(n);render()
 },'primary')+button(b.missing?'放弃新图':'保留原图',()=>{delete b.preview;save(n);render()})
}
function stepMenu(steps,i,jump){
 const title='图解　/　第 '+(i+1)+' 步，共 '+steps.length+' 步'
 if(steps.length===1)return '<div class="eyebrow">'+title+'</div>'
 return '<details class="step-menu"><summary>步骤目录 · '+(i+1)+' / '+steps.length+'</summary>'+
  steps.map((t,j)=>{
   const label=t.from?t.from+' → '+t.to:t.say
   const chars=Array.from(label)
   return button((j+1)+' · '+esc(chars.slice(0,36).join(''))+(chars.length>36?'…':''),
    ()=>jump(j),'note',j===i)
  }).join('')+'</details>'
}
function diagram(n,b){
 const i=b.index||0,s=b.steps[i]
 const quote={id:b.id,text:describeStep(s,i),step:i}
 function flip(delta){
  const old=document.getElementById(b.id).getBoundingClientRect().top
  b.index=i+delta;save(n);render()
  scrollBy(0,document.getElementById(b.id).getBoundingClientRect().top-old)
 }
 return (b.stale?'<p class="warn">原文已有修改，请核对图解。</p>':'')+
 '<div class="step">'+stepMenu(b.steps,i,j=>{
  b.index=j;save(n);render()
  document.getElementById(b.id).querySelector('.step').scrollIntoView({block:'start'})
 })+
 chain(b.steps,i)+interactive(s,n.blocks.indexOf(b))+'<p class="formula">'+esc(s.say)+'</p><nav>'+
 (b.steps.length>1?button('上一步',()=>flip(-1),'',i===0)+button('下一步',()=>flip(1),'primary',i===b.steps.length-1):'')+'</nav></div>'+
 '<nav>'+button('追问这一步',()=>{
  if(s.scene==='moon'){
   quote.position=s.cursor??s.phase
   quote.text+=' 当前观察：'+moonReading(quote.position)
  }
  if(isChart(s)){
   quote.position=s.cursor??chartRange(s).start
   quote.text+=' 当前读数：'+chartReading(s,quote.position)
  }
  const slider=document.getElementById(b.id).querySelector('[data-motion]')
  if(slider){
   const pct=Number(slider.value),pos=position(s,pct)
   quote.position=pct
   quote.text+=' 当前进度 '+pct+'%，已过 '+decimal(pos.hours)+' 小时，还相距 '+decimal(pos.right-pos.left)+' km。'
  }
  startAsk(n,quote)
 })+
 button('重新生成',()=>redraw(n,b))+
 (b.previous?button('切回上一版',()=>{
  const old=b.steps;b.steps=b.previous;b.previous=old;b.index=0;b.stale=true;save(n);render()
 }):'')+'</nav>'+preview(n,b)
}
function cite(n,b){
 const el=document.getElementById('copy-'+b.id),sel=getSelection()
 const selected=sel&&el.contains(sel.anchorNode)&&el.contains(sel.focusNode)&&sel.toString().trim()
 startAsk(n,{id:b.id,text:selected||view.selection?.[b.id]||b.text,original:b.text})
 delete view.selection
}
function block(n,b,i){
 const changed=quoteChanged(n,b.quote)
 const quote=b.quote?'<blockquote>'+(changed?'原文已变动 · ':'')+esc(b.quote.text)+'</blockquote>':''
 const move=delta=>{n.blocks.splice(i,1);n.blocks.splice(i+delta,0,b);save(n);render()}
 const controls=view.editing?'<nav>'+button('上移',()=>move(-1),'',!i)+button('下移',()=>move(1),'',i===n.blocks.length-1)+
 button('插入文字',()=>insert(n,i+1))+button(view.remove===b.id?'确认删除':'删除',()=>{
  if(view.remove===b.id){
   n.blocks.splice(i,1)
   for(const x of n.blocks)if(x.source===b.id&&x.steps)x.stale=true
   if(n.draft?.target===b.id)n.draft.target=null
   save(n)
  }else view.remove=b.id
  render()
 },'warn')+'</nav><hr>':''
 const content=b.steps?diagram(n,b):view.editing?
 '<textarea aria-label="编辑正文" data-block="'+i+'">'+esc(b.text)+'</textarea>':
 '<div id="copy-'+b.id+'" class="copy formula '+(b.question?'eyebrow':'')+'">'+esc(b.text)+'</div>'+
 (b.missing?button('补画图解',()=>redraw(n,b),'soft')+preview(n,b):b.text?button('引用追问',()=>cite(n,b)):'')+
 (b.initial!==undefined?'<details><summary>查看最初回答</summary><p class="copy">'+esc(b.initial)+'</p></details>':'')
 return '<section id="'+b.id+'">'+quote+content+controls+'</section>'
}
function insert(n,i){
 const b=textBlock('')
 n.blocks.splice(i,0,b);view.editing=true;save(n);render()
 document.getElementById(b.id).querySelector('textarea').focus()
}
function read(n){
 const edit=view.editing
 const toggle=()=>{if(dirty&&!save(n))return;view.editing=!edit;view.remove=null;render()}
 const openGraph=()=>go('graph',{id:n.id})
 return header(pending?'':('<nav>'+button(edit?'完成':'编辑',toggle,'soft')+button('整理与导出',()=>go('organize',{id:n.id}))+'</nav>'))+
 (n.id==='intro'?'<div class="eyebrow">开始　·　离线示例</div>':'')+
 (edit?'<label>标题<input id="title" value="'+esc(n.title)+'" placeholder="未命名笔记"></label><small>更改自动保存在本机</small>':n.title?'<h1>'+esc(n.title)+'</h1>':'')+
 (n.original&&n.original!==n.title?'<blockquote>原问题 · '+esc(n.original)+'</blockquote>':'')+
 ((n.blocks.length||!n.draft)&&!pending?'<nav>'+button('写一句',()=>insert(n,n.blocks.length))+button('知识图谱',openGraph)+
 (n.draft?button('查看草稿',()=>{view.fold=false;render();$('#question').focus()}):button('追问',()=>startAsk(n,n.original?{topic:true,text:n.original}:null)))+'</nav>':'')+
 '<div '+(pending?'inert':'')+'>'+n.blocks.map((b,i)=>block(n,b,i)).join('')+'</div>'+
 (view.fold&&!pending?button('继续草稿',()=>{view.fold=false;render()}):composer(n))+
 (!pending&&n.blocks.length?'<hr><nav>'+button('写一句',()=>insert(n,n.blocks.length),'soft')+download(n)+'</nav>'+
 related(n).map(t=>button('相关 · '+esc(t.title||'未命名笔记'),()=>openNote(t),'note')).join(''):'')
}
function render(y=scrollY){
 actions=[]
 const n=find(view.id)
 main.innerHTML=({home,read,graph,organize,archive,lab,locks,libraryGraph,gallery,appearance})[view.name](n)
 if(view.name==='home'){listStart=actions.length;list()}
 for(const el of main.querySelectorAll('.formula')){
  if(!window.katex||!el.textContent.includes('$'))continue
  const parts=el.textContent.split(/(\$[^$\n]+\$)/g)
  el.replaceChildren()
  parts.forEach((part,i)=>{
   if(!(i%2)){el.append(part);return}
   const span=document.createElement('span')
   span.className='math'
   try{katex.render(part.slice(1,-1),span,{trust:false,maxExpand:150,maxSize:8,strict:'error'})}
   catch{span.textContent=part}
   el.append(span)
  })
 }
 scrollTo(0,y)
}
main.oninput=e=>{
 const a=e.target,n=find(view.id)
 if(view.name==='gallery'&&a.closest('details')){view.changed=true;return}
 if(view.name==='lab'&&['km','a','b'].includes(a.id)){
  const changed=['km','a','b'].some(id=>Number($('#'+id).value)!==view.sample[id])
  $('.step').hidden=changed
  return
 }
 if(a.hasAttribute('data-chart')){updateChart(a);return}
 if(a.hasAttribute('data-motion')){
  const b=n?.blocks[Number(a.dataset.motion)]
  const s=b?b.steps[b.index||0]:view.sample
  s.cursor=Number(a.value)
  a.closest('.step').querySelector('.motion').outerHTML=meeting(s)
  if(n)save(n)
  return
 }
 if(a.id==='search'){view.q=a.value;list();return}
 if(a.id==='question')n.draft.question=a.value
 else if(a.id==='title'){n.title=a.value;n.blocks.forEach(x=>{if(x.steps)x.stale=true})}
 else if(a.hasAttribute('data-block')){
  const b=n.blocks[Number(a.dataset.block)]
  if(b.ai&&b.initial===undefined)b.initial=b.text
  b.text=a.value
  if(b.ai||b.question||n.id==='intro'||n.tags.includes('离线实验'))n.blocks.forEach(x=>{if(x.steps&&(!x.source||x.source===b.id||b.question))x.stale=true})
 }else return
 save(n)
}
try{
 applyDesign(Phone.look?.())
 theme()
 notes=JSON.parse(Phone.load())
 if(!notes.length){notes.push(tutorial());save(notes[0])}
 render()
}catch(e){main.textContent='无法读取笔记。请更新 Android System WebView 并重新打开，勿清除应用数据。';console.error(e.name)}
