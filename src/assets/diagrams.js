'use strict'
const instructions=`图解笔记 v5。用中文直接回答当前问题，再从必要事实讲清条件和因果。不要写无关章节。返回 {"answer":"完整讲解","steps":[{"from":"起点","relation":"有方向的关系","to":"终点","say":"本步的变化和原因"}]}。最多32步，每个字段不超过1500字。名称前后一致，分支和环路列全每条边。不要推测不存在的因果。公式用 $ 包裹。
可选步骤格式（每一步只选一种）：
对照用 {"compare":"比较维度","left":"对象甲和特征","right":"对象乙和特征","say":"结论"}。
月相用 {"moon":"新月","say":"说明"}，支持新月、蛾眉月、上弦月、盈凸月、满月、亏凸月、下弦月、残月。区分受光半球与可见部分。
仅对同时出发、相向匀速的两车，整题仅给一步 {"meeting":{"km":120,"a":40,"b":20},"say":"相向时每小时缩短的距离等于两车速度之和"}。km 为间距，a、b 为公里每小时，必须用题设正数，不得套用示例数字。
分数 {"fraction":{"part":3,"whole":8},"say":"原题含义"}，whole 为 1 到 24 的整数，part 为 0 至 whole 的整数。
一次、二次或常函数 {"curve":{"a":1,"b":0,"c":-4},"say":"说明"} 表示 y=ax²+bx+c，整数系数绝对值不超过100，横轴范围固定为 -5 至 5。
条形图 {"bars":{"unit":"米","items":[{"label":"甲","value":-3},{"label":"乙","value":5}]},"say":"结论"}，2 到 10 项，标签不重复。只用已知同单位数值。
时间线 {"timeline":[{"when":"时间","event":"事件"},{"when":"时间","event":"事件"}],"say":"说明"}，按实际顺序列 2 到 12 项。禁止把示例数据当成题设。说明针对原题，交互变化由手机计算。
若不能输出 JSON，先写讲解，再逐行写 图解|起点|关系|终点|本步说明。也可逐行用以下格式，竖线仅作分隔符，数值不带单位，参数限制同上：
对照|维度|左侧说明|右侧说明|结论
月相|月相名称|说明
分数|取几份|总份数|说明
函数|a|b|c|说明
相遇|间距|甲速度|乙速度|说明
条形图|单位|名称1|数值1|名称2|数值2|说明
时间线|时间1|事件1|时间2|事件2|说明
条形图和时间线可在说明前追加成对字段。不能表达时给空 steps。依赖实物照片时设 needsPhoto 为 true。不返回代码或外部资源。
`
const phases=['新月','上弦月','满月','下弦月','蛾眉月','盈凸月','亏凸月','残月']
const nonempty=v=>typeof v==='string'&&v.trim().length>0&&v.length<=1500
const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>keys.includes(k))
const motion=v=>exact(v,['km','a','b'])&&['km','a','b'].every(k=>Number.isFinite(v[k])&&v[k]>=0.001&&v[k]<=1000000)
function normalizedStep(x){
 if(!nonempty(x?.say))return null
 const say=x.say.trim()
 for(const type of chartTypes)if(exact(x,[type,'say'])&&validChart(type,x[type]))return {scene:type,data:x[type],say}
 if(exact(x,['moon','say'])&&phases.includes(x.moon))return {scene:'moon',phase:phases.indexOf(x.moon),say:x.moon+' · '+say}
 if(exact(x,['meeting','say'])&&motion(x.meeting))return {scene:'meeting',...x.meeting,say}
 if(exact(x,['compare','left','right','say'])&&[x.compare,x.left,x.right].every(nonempty))
  return {scene:'compare',compare:x.compare,left:x.left,right:x.right,say}
 if(exact(x,['from','relation','to','say'])&&[x.from,x.relation,x.to].every(nonempty))
  return {from:x.from.trim(),relation:x.relation.trim(),to:x.to.trim(),say}
 return null
}
// Keep the same validation path for structured and line-based responses.
const plainNumber=v=>/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(v)?Number(v):NaN
function lineStep(line){
 const fields=line.split(/[|｜]/).map(v=>v.trim())
 const type=fields.shift(),say=fields.pop()
 const [a,b,c]=fields
 if(type==='图解'&&fields.length===3)return {from:a,relation:b,to:c,say}
 if(type==='对照'&&fields.length===3)return {compare:a,left:b,right:c,say}
 if(type==='月相'&&fields.length===1)return {moon:a,say}
 if(type==='分数'&&fields.length===2)return {fraction:{part:plainNumber(a),whole:plainNumber(b)},say}
 if(type==='函数'&&fields.length===3)return {curve:{a:plainNumber(a),b:plainNumber(b),c:plainNumber(c)},say}
 if(type==='相遇'&&fields.length===3)return {meeting:{km:plainNumber(a),a:plainNumber(b),b:plainNumber(c)},say}
 if(type==='条形图'&&fields.length>=5&&fields.length<=21&&fields.length%2===1){
  const items=[]
  for(let i=1;i<fields.length;i+=2)items.push({label:fields[i],value:plainNumber(fields[i+1])})
  return {bars:{unit:a,items},say}
 }
 if(type==='时间线'&&fields.length>=4&&fields.length<=24&&fields.length%2===0){
  const timeline=[]
  for(let i=0;i<fields.length;i+=2)timeline.push({when:fields[i],event:fields[i+1]})
  return {timeline,say}
 }
 return null
}
function plainDiagram(raw){
 const lines=raw.trim().split(/\r?\n/)
 const first=lines.findIndex(l=>/^(图解|对照|月相|分数|函数|相遇|条形图|时间线)\s*[|｜]/.test(l.trim()))
 if(first<1)return null
 const steps=lines.slice(first).filter(l=>l.trim()).map(lineStep)
 return {answer:lines.slice(0,first).join('\n'),steps}
}
function decode(raw){
 let data,plain=false
 const source=raw.trim().replace(/^\x60{3}(?:json|text)?\s*/i,'').replace(/\x60{3}$/,'')
 try{data=JSON.parse(source)}
 catch{plain=true;data=plainDiagram(source)}
 const answer=typeof data?.answer==='string'&&data.answer.trim()
 const fallback={answer:plain?raw:answer||raw,photo:data?.needsPhoto===true,reason:'未收到完整的步骤'}
 if(!answer||!Array.isArray(data.steps)||!data.steps.length)return fallback
 if(data.steps.length>32)return {...fallback,reason:'步骤超过 32 步'}
 const steps=data.steps.map(normalizedStep)
 const invalid=steps.indexOf(null)
 if(invalid>=0)return {...fallback,reason:'第 '+(invalid+1)+' 步的关系或参数不完整'}
 if(steps.some(s=>s.scene==='meeting')&&steps.length!==1)return {...fallback,reason:'相遇图需独立成图'}
 return {answer,photo:fallback.photo,steps}
}
const decimal=n=>Number(n.toPrecision(6)).toString()
function position(s,percent){
 const duration=s.km/(s.a+s.b)
 const hours=duration*percent/100
 return {hours,duration,left:s.a*hours,right:percent===100?s.a*hours:s.km-s.b*hours}
}
function condition(s){
 if(isChart(s))return chartDescription(s)
 if(s.scene==='meeting')return '两车同时相向匀速出发，间距 '+s.km+' km，甲 '+s.a+' km/h，乙 '+s.b+' km/h。'
 if(s.scene==='compare')return [s.compare,s.left,s.right].join(' · ')
 return [s.from,s.relation,s.to].filter(Boolean).join(' ')
}
function meeting(s,pct=s.cursor??100){
 const {hours,duration,left,right}=position(s,pct)
 const x=25+250*left/s.km,y=25+250*right/s.km
 const car=(pos,h,dir,color)=>`<g transform="translate(${pos} ${h}) scale(${dir} 1)" fill="${color}">
 <path d="M-16 6V-5H-10L-6 -12H6L12 -5H16V6Z"/><path fill="white" d="M-7 -5L-4 -10H4L9 -5Z"/>
 <circle cx="-9" cy="7" r="4"/><circle cx="9" cy="7" r="4"/></g>`
 return `<div class="motion"><strong>甲 →　${s.a} km/h</strong>
 <svg viewBox="0 0 300 112" role="img" aria-label="相距 ${decimal(right-left)} 千米，甲车从左向右，乙车从右向左">
 <rect width="300" height="112" rx="14" fill="#faf9f4"/>
 <path d="M25 56H275" stroke="#879991" stroke-width="2"/>
 <path d="M25 56H${x}V39" stroke="#176653" stroke-width="4" fill="none"/>
 <path d="M275 56H${y}V73" stroke="#af4c23" stroke-width="4" fill="none"/>
 ${car(x,26,1,'#176653')}${car(y,86,-1,'#af4c23')}
 </svg><div style="text-align:right"><strong>乙 ←　${s.b} km/h</strong></div>
 <div>已过 ${decimal(hours)} 小时，${pct===100?'两车相遇':'还相距 '+decimal(right-left)+' km'}。</div>
 <small>相遇于距甲起点 ${decimal(position(s,100).left)} km</small><br>
 <small>相遇时间 = ${s.km} ÷ (${s.a} + ${s.b}) ≈ ${decimal(duration)} 小时</small></div>`
}
function interactive(s,i){
 if(s.scene==='moon')return moonControls(s)
 if(isChart(s))return chartControl(s,i)
 if(s.scene!=='meeting')return ''
 return '<label>从出发到相遇<input type="range" aria-label="相遇进度" min="0" max="100" value="'+(s.cursor??100)+'" data-motion="'+i+'"></label>'
}
function contrast(s){
 return '<b class="formula">'+esc(s.compare)+'</b><div class="pair"><div class="node formula">'+esc(s.left)+'</div><div class="node formula">'+esc(s.right)+'</div></div>'
}
