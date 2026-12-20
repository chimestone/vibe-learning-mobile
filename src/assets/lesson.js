'use strict'
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
const textBlock=text=>({id:uid(),text})
const tutorial=()=>({
 id:'intro',title:'为什么冰块会浮在水上？',folder:'',tags:['开始'],links:[],time:Date.now(),
 blocks:[textBlock('同样大小的冰比水轻。冰只要浸入一部分，就能排开和自己一样重的水。'),
 {id:uid(),steps:[
 {scene:'ice',phase:1,say:'把冰完全按进水里，刚松手时，它排开的水比冰重，向上的浮力就比向下的重力大。'},
 {scene:'ice',phase:2,say:'冰开始上升。露出水面的部分越多，排开的水越少，浮力也越小。'},
 {scene:'ice',phase:3,say:'等水面平静下来，浮力和重力大小相等、方向相反。冰就这样浮着，约九成体积留在水下。'}]},
 textBlock('想一想，如果换成密度更大的盐水，冰会露出更多还是更少？')]
})
function ice(phase){
 const y=[0,76,56,51][phase],top=[0,0,4,7][phase]
 return `<svg class="ice-art" role="img" aria-label="冰块与水线，橙色向上表示浮力，深蓝向下表示重力" viewBox="0 0 320 224">
 <rect width="320" height="224" rx="18" fill="var(--sky,#f6f5e8)"/>
 <circle cx="260" cy="33" r="18" fill="var(--disc,#ffda97)"/>
 <path fill="var(--sea,#a6dedf)" d="M0 61H320V206Q320 224 302 224H18Q0 224 0 206Z"/>
 <path fill="var(--swell,#78c4ce)" d="M0 162Q65 145 154 169T320 166V206Q320 224 302 224H18Q0 224 0 206Z"/>
 <g transform="translate(101 ${y})"><rect x="0" width="118" height="112" rx="13" fill="#e3f9ff" stroke="var(--floe,#367c8c)" stroke-width="var(--floe-width,2)"/>
 <path fill="#bddfea" d="M2 60L38 94L116 35V98Q116 110 104 110H13Q2 110 2 98Z"/>
 <path fill="none" stroke="white" stroke-width="7" d="M15 37V16H50"/></g>
 <path stroke="#237888" stroke-dasharray="6 4" stroke-width="2" d="M0 61H320"/>
 <g transform="translate(160 ${y+56})">
 <path fill="var(--rise,#bd511e)" d="M-4 0V-${59-top}H-12L0 -${75-top}L12 -${59-top}H4V0Z"/>
 <path fill="#214369" d="M-4 0V52H-12L0 68L12 52H4V0Z"/><circle r="5" fill="#183749"/></g>
 <g font-size="16" font-weight="bold"><text x="28" y="49" fill="#205964">水线</text><text x="231" y="${y+25}" fill="#873210">↑ 浮力</text><text x="231" y="${y+99}" fill="#163965">↓ 重力</text></g></svg>`
}
function picture(s){
 if(isChart(s))return chartPicture(s)
 if(s.scene==='compare')return contrast(s)
 if(s.scene==='meeting')return meeting(s)
 if(s.scene==='moon')return moon(s.cursor??s.phase)+'<p>原图阶段 · '+phases[s.phase]+'</p>'
 if(s.scene==='ice')return ice(s.phase)
 return `<div class="node formula">${esc(s.from)}</div><div class="edge formula">${esc(s.relation)} ↓</div><div class="node formula">${esc(s.to)}</div>`
}
function describeStep(s,i){
 return '第 '+(i+1)+' 步 · '+[condition(s),s.say].filter(Boolean).join(' ')
}
function quoteChanged(n,q){
 if(!q||q.topic)return false
 const src=n.blocks.find(x=>x.id===q.id)
 if(!src)return true
 if(!src.steps)return src.text!==q.original
 const s=src.steps[q.step]
 if(!s)return true
 let expected=describeStep(s,q.step)
 if(q.position!==undefined&&s.scene==='meeting'){
  const p=position(s,q.position)
  expected+=' 当前进度 '+q.position+'%，已过 '+decimal(p.hours)+' 小时，还相距 '+decimal(p.right-p.left)+' km。'
 }
 if(q.position!==undefined&&s.scene==='moon'){
  if(!orbit.includes(q.position))return true
  expected+=' 当前观察：'+moonReading(q.position)
 }
 if(q.position!==undefined&&isChart(s)){
  if(q.position>chartRange(s).max)return true
  expected+=' 当前读数：'+chartReading(s,q.position)
 }
 return expected!==q.text
}
function exportNote(n){
 const content=n.blocks.map(b=>(b.quote?'<blockquote>'+(quoteChanged(n,b.quote)?'原文已变动 · ':'')+esc(b.quote.text)+'</blockquote>':'')+
   (b.steps?(b.stale?'<b>原文有修改，图解待核对</b>':'')+b.steps.map((s,i)=>'<section><b>第 '+(i+1)+' 步</b>'+picture(s)+'<p>'+esc(s.say)+'</p></section>').join(''):
   '<p>'+esc(b.text)+'</p>')).join('')
 return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>'+esc(n.title)+'</title><style>body{max-width:40em;margin:auto;padding:1em;font:18px/1.7 sans-serif;overflow-wrap:anywhere;color:#19372f}p,blockquote{white-space:pre-wrap}section{padding:1em;margin:1em 0;background:#e4f1eb;break-inside:avoid;border-radius:1em}svg{width:100%}.reading{font-weight:bold;padding:8px}.barrow{margin:12px 0}.pair{display:flex;flex-wrap:wrap;gap:8px}.pair .node{flex:1 1 8em}.node,.edge{text-align:center;padding:.5em}.node{background:white}</style><h1>'+esc(n.title)+'</h1>'+(n.original&&n.original!==n.title?'<blockquote>原问题 · '+esc(n.original)+'</blockquote>':'')+content+'</html>'
}
function chain(steps,i){
 const s=steps[i]
 let start=i
 while(start>0&&steps[start].from&&steps[start-1].to===steps[start].from)start--
 const earlier=Math.max(0,i-start-2)
 const trail=steps.slice(Math.max(start,i-2),i).map(t=>'<div class="trail">'+esc(t.from)+' <b>→ '+esc(t.relation)+' →</b> '+esc(t.to)+'</div>').join('')
 return (earlier?'<small>更早的 '+earlier+' 步已折叠</small>':'')+trail+picture(s)
}
// The original four IDs are persisted. Orbit order is separate from storage order.
const orbit=[0,4,1,5,2,6,3,7]
function moonReading(id){
 const k=orbit.indexOf(id)
 const percent=Math.round(50*(1-Math.cos(k*Math.PI/4)))
 return phases[id]+' · 可见月面亮区约 '+percent+'%'
}
function moon(id){
 const k=orbit.indexOf(id),angle=k*Math.PI/4
 const x=111+76*Math.cos(angle),y=94-72*Math.sin(angle)
 // From top to bottom follow the lit limb, then return along the projected terminator.
 const side=k<=4?1:0,r=24*Math.abs(Math.cos(angle))
 const back=k===2||k===6?'V61':'A'+r+' 24 0 0 '+(k<2||k>6?1-side:side)+' 265 61'
 const lit=k===0?'':'M265 61A24 24 0 0 '+side+' 265 109'+back+'Z'
 return `<div class="lunar"><svg role="img" aria-label="${moonReading(id)}。北极上空俯视，太阳在右，虚线连接地球和月球。" viewBox="0 0 320 202">
 <rect width="320" height="202" rx="16" fill="#173245"/>
 <ellipse cx="111" cy="94" rx="76" ry="72" fill="none" stroke="#82989a"/>
 <path d="M111 94L${x} ${y}" stroke="white" stroke-width="2" stroke-dasharray="4 3"/>
 <circle cx="111" cy="94" r="19" fill="#277679"/>
 <path d="M111 75a19 19 0 0 0 0 38Z" fill="#30657b"/>
 <circle cx="${x}" cy="${y}" r="13" fill="#435468" stroke="#adafae"/>
 <path d="M${x} ${y-13}a13 13 0 0 1 0 26Z" fill="#ffde99"/>
 <circle cx="265" cy="85" r="24" fill="#435468" stroke="#adafae"/>
 <path d="${lit}" fill="#ffde99"/>
 <g fill="#fff" text-anchor="middle" font-size="15"><text x="265" y="30">← 阳光</text><text x="265" y="137">地球上看</text><text x="111" y="99">地球</text></g></svg>
 <div class="reading" aria-live="polite">${moonReading(id)}</div><small>北半球示意 · 左图俯视，右图月北朝上</small></div>`
}
function moonControls(s){
 return '<nav class="moon-options" aria-label="选择月相">'+orbit.map(id=>button(phases[id],()=>{
  s.cursor=id
  const n=find(view.id)
  if(n)save(n)
  render()
 },id===(s.cursor??s.phase)?'soft':'',id===(s.cursor??s.phase))).join('')+'</nav>'
}
