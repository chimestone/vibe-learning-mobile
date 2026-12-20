'use strict'
const chartTypes=['fraction','curve','bars','timeline']
const isChart=s=>chartTypes.includes(s?.scene)
const labelOK=x=>nonempty(x)&&x.length<=100
const within=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi

function validChart(type,d){
 if(type==='fraction')return exact(d,['part','whole'])&&within(d.whole,1,24)&&within(d.part,0,d.whole)
 if(type==='curve')return exact(d,['a','b','c'])&&[d.a,d.b,d.c].every(v=>within(v,-100,100))
 if(type==='timeline')return Array.isArray(d)&&within(d.length,2,12)&&d.every(t=>
  exact(t,['when','event'])&&labelOK(t.when)&&nonempty(t.event)&&t.event.length<=400)
 if(type==='bars')return exact(d,['unit','items'])&&labelOK(d.unit)&&Array.isArray(d.items)&&
  within(d.items.length,2,10)&&d.items.every(t=>exact(t,['label','value'])&&labelOK(t.label)&&
  Number.isFinite(t.value)&&Math.abs(t.value)<=1e9)&&new Set(d.items.map(t=>t.label.trim())).size===d.items.length
 return false
}
function chartRange(s){
 const d=s.data
 switch(s.scene){
 case 'fraction':return {max:d.whole,start:d.part,label:'取几份'}
 case 'curve':return {max:100,start:50,label:'横坐标 x'}
 case 'bars':return {max:d.items.length-1,start:0,label:'选作比较基准'}
 case 'timeline':return {max:d.length-1,start:0,label:'查看阶段'}
 }
}
function chartDescription(s){
 const d=s.data
 switch(s.scene){
 case 'fraction':return '把整体平分为 '+d.whole+' 份，原题取 '+d.part+' 份。'
 case 'curve':{
  const terms=[[d.a,'x²'],[d.b,'x'],[d.c,'']].filter(([v])=>v)
  return 'y = '+(terms.map(([v,x],i)=>(v<0?' − ':i?' + ':'')+(x&&Math.abs(v)===1?'':Math.abs(v))+x).join('').trim()||'0')+'，−5 ≤ x ≤ 5'
 }
 case 'timeline':return d.map(t=>t.when+' · '+t.event).join('；')
 case 'bars':return d.items.map(t=>t.label+' '+t.value+' '+d.unit).join('，')
 }
}
const chartNumber=x=>Number(x.toPrecision(12)).toString()
const polynomial=(d,x)=>Math.round(((d.a*x+d.b)*x+d.c)*100)/100
function chartReading(s,i){
 const d=s.data
 switch(s.scene){
 case 'fraction':{
  const percent=decimal(100*i/d.whole)
  const exactPercent=Math.abs(Number(percent)*d.whole-100*i)<1e-10
  return i+' / '+d.whole+' '+(exactPercent?'=':'≈')+' '+percent+'%'
 }
 case 'curve':return 'x = '+(i-50)/10+'，y = '+chartNumber(polynomial(d,(i-50)/10))
 case 'timeline':return '第 '+(i+1)+' 阶段 · '+d[i].when+' · '+d[i].event
 case 'bars':return '基准为 '+d.items[i].label+'，'+d.items[i].value+' '+d.unit
 }
}
function fractionPicture(d,i){
 const cols=Math.min(8,d.whole),rows=Math.ceil(d.whole/cols)
 return '<svg viewBox="0 0 '+cols*36+' '+rows*34+'" style="max-height:140px" aria-hidden="true">'+
 Array.from({length:d.whole},(_,j)=>'<rect data-pick="'+(j+1)+'" x="'+(j%cols*36+2)+'" y="'+(Math.floor(j/cols)*34+2)+'" width="32" height="30" rx="5" fill="'+(j<i?'var(--plot,#116453)':'#cfddd7')+'" stroke="#648b81"/>').join('')+'</svg>'
}
function curvePicture(d,i){
 const samples=Array.from({length:101},(_,k)=>polynomial(d,(k-50)/10))
 const vertex=d.a?-d.b/(2*d.a):Infinity
 const extreme=Math.abs(vertex)<5?d.c-d.b*d.b/(4*d.a):0
 const lo=Math.min(0,extreme,...samples),hi=Math.max(0,extreme,...samples)
 const y=v=>hi===lo?88:158-140*(v-lo)/(hi-lo)
 const x=k=>20+2.8*k
 // An affine image of this quadratic Bézier is the exact polynomial on [-5,5].
 const control=d.c-25*d.a
 return `<svg data-curve viewBox="0 0 320 190" aria-hidden="true">
 <rect width="320" height="190" rx="12" fill="#fffdf5"/>
 <path d="M12 ${y(0)}H308 M160 10V167" stroke="#758985" stroke-width="1.5"/>
 <path d="M20 ${y(samples[0])} Q160 ${y(control)} 300 ${y(samples[100])}" fill="none" stroke="var(--plot,#116453)" stroke-width="3"/>
 <path d="M160 ${y(samples[i])}H${x(i)}V${y(0)}" fill="none" stroke="#ac4819" stroke-dasharray="4 2"/>
 <circle cx="${x(i)}" cy="${y(samples[i])}" r="6" fill="#b34b17" stroke="#fff" stroke-width="2"/>
 <g font-size="14" fill="#243f37" text-anchor="middle"><text x="20" y="183">−5</text><text x="160" y="183">0</text><text x="300" y="183">5</text><text x="177" y="15">y</text><text x="274" y="183">x</text></g></svg>
 <small>纵轴范围 ${lo===hi?'恒为 0':chartNumber(lo)+' 至 '+chartNumber(hi)} · 横纵刻度独立</small>`
}
function barPicture(d,i){
 const values=d.items.map(t=>t.value),lo=Math.min(0,...values),hi=Math.max(0,...values)
 const x=v=>hi===lo?150:10+280*((v-lo)/(hi-lo))
 return d.items.map((t,k)=>{
  const delta=t.value-values[i]
  return '<div class="barrow" data-pick="'+k+'"><b>'+esc(t.label)+'</b>　'+t.value+' '+esc(d.unit)+
   '<svg viewBox="0 0 300 20" aria-hidden="true"><rect x="10" y="4" width="280" height="12" rx="5" fill="#c2d6ce"/>'+
   '<rect x="'+Math.min(x(0),x(t.value))+'" y="4" width="'+Math.abs(x(t.value)-x(0))+'" height="12" fill="'+(t.value<0?'#af4c23':'var(--plot,#126250)')+'"/>'+
   '<path d="M'+x(0)+' 0v20" stroke="#213e38" stroke-width="2"/></svg><small>'+
   (i===k?'比较基准':'相差 '+(delta>0?'+':'')+chartNumber(delta)+' '+esc(d.unit))+'</small></div>'
 }).join('')
}
function chartPicture(s){
 const i=s.cursor??chartRange(s).start,d=s.data
 let visual=''
 if(s.scene==='fraction')visual=fractionPicture(d,i)
 if(s.scene==='curve')visual=curvePicture(d,i)
 if(s.scene==='bars')visual=barPicture(d,i)
 if(s.scene==='timeline')visual=d.map((t,k)=>'<div data-pick="'+k+'" class="moment '+(k===i?'now':'')+'" style="border-left:3px solid '+(k===i?'#b15128':'#83a79a')+';padding:8px 12px">'+
  '<b>'+esc(t.when)+'</b><br>'+esc(t.event)+'</div>').join('')
 const title=['fraction','curve'].includes(s.scene)?'<b>'+esc(chartDescription(s))+'</b>':''
 return '<div class="chart">'+title+visual+'<div class="reading" aria-live="polite">'+esc(chartReading(s,i))+'</div></div>'
}
function chartControl(s,index){
 const {max,start,label}=chartRange(s),value=s.cursor??start
 return '<div class="chart-control"><label>'+label+'<input type="range" data-chart="'+index+'" min="0" max="'+max+'" value="'+value+'" aria-valuetext="'+esc(chartReading(s,value))+'"></label>'+
 '<nav>'+button('减少一步',()=>shiftChart(index,-1),'soft',value===0)+button('还原',()=>shiftChart(index,0))+
 button('增加一步',()=>shiftChart(index,1),'soft',value===max)+'</nav></div>'
}
function tapChart(e){
 const target=e.target.closest('[data-pick],[data-curve]')
 if(!target)return
 const slider=target.closest('.chart')?.nextElementSibling?.querySelector('[data-chart]')
 if(!slider)return
 if(target.hasAttribute('data-curve')){
  const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(target.getScreenCTM().inverse())
  slider.value=Math.round((point.x-20)/2.8)
 }else slider.value=target.dataset.pick
 updateChart(slider)
}
function shiftChart(index,delta){
 const el=main.querySelector('[data-chart="'+index+'"]')
 const n=find(view.id),b=n?.blocks[index],s=b?b.steps[b.index||0]:view.sample
 el.value=delta?Number(el.value)+delta:chartRange(s).start
 updateChart(el)
}
function updateChart(el){
 const n=find(view.id),b=n?.blocks[Number(el.dataset.chart)],s=b?b.steps[b.index||0]:view.sample
 s.cursor=Number(el.value)
 el.setAttribute('aria-valuetext',chartReading(s,s.cursor))
 const container=el.closest('.chart-control')
 const buttons=container.querySelectorAll('button')
 buttons[0].disabled=s.cursor===0
 buttons[2].disabled=s.cursor===Number(el.max)
 container.previousElementSibling.outerHTML=chartPicture(s)
 if(n)save(n)
}
const galleryItems=[
 ['分数','fraction',{part:3,whole:8},'每份占整体的八分之一。取的份数翻倍，所占比例也翻倍。'],
 ['函数','curve',{a:1,b:0,c:-4},'把横坐标的平方减去 4。横坐标为 −2 和 2 时，曲线都穿过横轴。'],
 ['条形图','bars',{unit:'米',items:[{label:'水面下',value:-3},{label:'水面',value:0},{label:'平台',value:5}]},'水面高度记作 0。从水面下 3 米到平台，需要上升 8 米。'],
 ['时间线','timeline',[{when:'第 0 分钟',event:'沙漏翻转，开始计时。'},{when:'第 1 分钟',event:'沙子继续落下。'},{when:'第 3 分钟',event:'这只三分钟沙漏流完。'}],'事件按先后排列。节点之间的距离不代表实际时长。']
]
function seriesEditor(s){
 const bars=s.scene==='bars',limit=bars?10:12
 const rows=view.rows??(bars?s.data.items.map(t=>[t.label,t.value]):s.data.map(t=>[t.when,t.event]))
 const field=(label,v,attrs='')=>'<label>'+label+'<input '+attrs+' value="'+esc(v)+'"></label>'
 function collect(){
  if(bars)view.unit=$('#series-unit').value
  return Array.from(main.querySelectorAll('.series-entry'),row=>
   Array.from(row.querySelectorAll('input,textarea'),el=>el.value))
 }
 function change(i,action){
  const list=collect()
  if(action==='add'){list.push(['','']);i=list.length-1}
  if(action==='remove')list.splice(i,1)
  if(action==='up'){[list[i-1],list[i]]=[list[i],list[i-1]];i--}
  view.rows=list
  render()
  const row=main.querySelectorAll('.series-entry')[Math.min(i,list.length-1)]
  row.scrollIntoView({block:'nearest'})
  row.querySelector('input').focus({preventScroll:true})
 }
 function reset(){
  delete view.changed;delete view.rows;delete view.unit
  render(0)
 }
 function apply(){
  const pairs=collect().map(pair=>pair.map(v=>v.trim()))
  const data=bars?{unit:view.unit.trim(),items:pairs.map(([label,value])=>({label,value:value===''?NaN:Number(value)}))}:
   pairs.map(([when,event])=>({when,event}))
  if(!validChart(s.scene,data)){
   toast(bars?'请填单位、不重复的名称和 −10 亿至 10 亿之间的数值':'请填完整的阶段与事件')
   return
  }
  s.data=data;delete s.cursor
  s.say=bars?'以选中项为基准，正差值表示比它多，负差值表示比它少。':'事件按输入顺序排列，间距不代表时长。'
  reset()
 }
 return '<details '+(view.rows?'open':'')+'><summary>改变条件</summary>'+
  (bars?field('单位',view.unit??s.data.unit,'id="series-unit" maxlength="100"'):'')+
  rows.map(([a,b],i)=>'<section class="series-entry"><nav><b>第 '+(i+1)+' 项</b>'+
   button('上移',()=>change(i,'up'),'',i===0)+button('移除',()=>change(i,'remove'),'',rows.length===2)+'</nav>'+
   field(bars?'名称':'阶段',a,'maxlength="100"')+(bars?field('数值',b,'type="number" step="any"'):
    '<label>事件<textarea maxlength="400">'+esc(b)+'</textarea></label>')+'</section>').join('')+
  '<nav>'+button('添加一项',()=>change(0,'add'),'',rows.length===limit)+button('应用条件',apply,'soft')+
  button('取消修改',reset)+'</nav></details>'
}
function chartEditor(s){
 const labels=s.scene==='curve'?{a:'二次项 a',b:'一次项 b',c:'常数 c'}:s.scene==='fraction'?{part:'取几份',whole:'共几份'}:null
 if(!labels)return seriesEditor(s)
 return '<details><summary>改变条件</summary><div class="row">'+Object.entries(labels).map(([k,label])=>
  '<label>'+label+'<input type="number" step="1" id="arg-'+k+'" value="'+s.data[k]+'"></label>').join('')+'</div>'+
  button('应用条件',()=>{
   const data=Object.fromEntries(Object.keys(labels).map(k=>[k,$('#arg-'+k).valueAsNumber]))
   if(!validChart(s.scene,data)){toast(s.scene==='curve'?'请填 −100 到 100 之间的整数':'总份数为 1 至 24，取整份且不能超过总份数');return}
   s.data=data;delete s.cursor;delete view.changed
   s.say=s.scene==='fraction'?'每份占整体的 1/'+data.whole+'。分母不变，每多取一份，比例就增加同样多。':
    '把 x 代入式子，得到对应的 y。'+(data.a?(data.a>0?'二次项系数为正，曲线开口向上。':'二次项系数为负，曲线开口向下。'):data.b?'横坐标每增加 1，纵坐标就变化 '+data.b+'。':'横坐标改变时，纵坐标不变。')
   render()
  },'soft')+button('取消修改',()=>{delete view.changed;render(0)})+'</details>'
}
function gallery(){
 const options=[...galleryItems,['月相','moon',null,'除月食等情况，太阳总照亮月球的一半。月球绕地球运动时，我们看到的亮面比例随之变化。']]
 const k=view.choice||0,[name,scene,data,say]=options[k]
 const s=view.sample??=(scene==='moon'?{scene,phase:1,say}:{scene,data,say})
 return header()+'<h1>图解实验</h1><nav>'+options.map(([label],j)=>button(label,()=>{
  view.choice=j;delete view.changed;delete view.rows;delete view.unit;delete view.sample;render(0)
 },j===k?'primary':'soft')).join('')+'</nav>'+(scene==='moon'?'':chartEditor(s))+'<div class="step">'+picture(s)+interactive(s,0)+'<p>'+esc(s.say)+'</p></div>'+
 button('保存为笔记',()=>{
  if(view.rows||view.changed){toast("请先应用条件或取消修改");return}
  const n={id:uid(),title:name+'实验',folder:'',tags:['离线实验'],links:[],blocks:[{id:uid(),steps:[{...s}]}]}
  if(!save(n)){dirty=false;toast('保存失败，请检查空间');return}
  notes.unshift(n);view={name:'read',id:n.id};render(0)
 },'primary')
}
