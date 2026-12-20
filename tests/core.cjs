const fs=require('node:fs')
const assert=require('node:assert/strict')
const code=['charts','diagrams','lesson','archive'].map(file=>fs.readFileSync('src/assets/'+file+'.js','utf8')).join('\n')
const run=new Function('assert', code+'\nreturn ('+suite.toString()+')()')
async function suite(){
 const a=tutorial()
 const b={...tutorial(),id:uid(),title:'乙',folder:'理科/化学',tags:['固体','密度'],links:[a.id]}
 const c={...tutorial(),id:uid(),title:'丙',links:[b.id]}
 const d={...tutorial(),id:uid(),title:'丁'}
 const source=b.blocks[0]
 b.draft={question:'为什么？',quote:{text:source.text,original:source.text,id:source.id}}
 b.blocks[1].index=2
 b.blocks[1].previous=b.blocks[1].steps.slice(0,1)
 b.blocks[1].preview=b.blocks[1].steps.slice(0,2)
 const items=[a,b,c,d]
 const file=await pack(items)
 assert.deepEqual((await unpack(file)).notes,items)
 const fresh=await mergePlan(items,[])
 assert.deepEqual(fresh.incoming,items)
 assert.equal((await mergePlan(items,items)).incoming.length,0)
 const current=structuredClone(items)
 current[0].title='保留这份本地改写'
 const partial=current.slice(0,1)
 const fromOtherDevice=await mergePlan(items,partial)
 assert.equal(fromOtherDevice.incoming.length,4)
 assert.equal((await mergePlan(items,partial.concat(fromOtherDevice.incoming))).incoming.length,0)
 const plan=await mergePlan(items,current)
 assert.equal(plan.incoming.length,3)
 const [a2,b2,c2]=plan.incoming
 assert.notEqual(a2.id,a.id)
 assert.equal(b2.links[0],a2.id)
 assert.equal(c2.links[0],b2.id)
 assert.equal(current[0].title,'保留这份本地改写')
 const merged=current.concat(plan.incoming)
 assert.equal((await mergePlan(items,merged)).incoming.length,0)
 assert.deepEqual((await unpack(await pack(merged))).notes,merged)
 merged.find(x=>x.id===a2.id).title='再次修改恢复副本'
 const restored=await mergePlan(items,merged)
 assert.equal(restored.incoming.length,3)
 assert.equal((await mergePlan(items,merged.concat(restored.incoming))).incoming.length,0)
 for(const broken of [file.slice(0,-8),file.replace('为什么','为何'),file.replace('"version":1','"version":9'),'[]','null'])await assert.rejects(unpack(broken))
 for(const mutate of [
  n=>n.id='" autofocus onfocus=bad',
  n=>n.blocks[1].index=3,
  n=>n.blocks[1].steps[0].phase='<script>',
  n=>n.links=[uid()],
  n=>n.links=[n.id],
  n=>n.token='invalid',
  n=>n.blocks[0].text='中'.repeat(301000),
  n=>n.blocks[1].id=n.blocks[0].id,
  n=>n.blocks[1].steps=[{scene:'meeting',km:5,a:0,b:3,say:'不能为零'}],
  n=>n.blocks[1].steps=[{scene:'arbitrary',say:'unsupported'}],
  n=>n.blocks[1].preview=[],
  n=>n.blocks[1].previous=[],
  n=>n.blocks[0].quote={step:45,id:uid(),text:'越界'}
 ]){
  const n=tutorial();mutate(n)
  const tampered={format:'vibe-learning-mobile',version:1,count:1,created:Date.now(),notes:[n]}
  const raw=JSON.stringify({...tampered,sha256:await digest(JSON.stringify(tampered))})
  await assert.rejects(unpack(raw))
 }
 const compact=decode('两把锁形成环路。\n图解|甲|等 B|乙|甲持有 A\n图解｜乙｜等 A｜甲｜乙持有 B')
 assert.equal(compact.steps.length,2)
 assert(chain(compact.steps,1).includes('等 B'))
 assert(!decode('讲解\n图解|甲|等|乙|说明\n图解|缺少终点').steps)
 const lines=[
  ['图解|甲|先于|乙|说明',undefined],['对照|长度|长|短|说明','compare'],
  ['月相｜满月｜说明','moon'],['分数|3|8|说明','fraction'],
  ['函数|-1|2|0|说明','curve'],['相遇|120|40|20|说明','meeting'],
  ['条形图|米|甲|-1.5|乙|0|丙|4|说明','bars'],['时间线|昨天|启程|今天|到达|说明','timeline']
 ]
 for(const [line,type] of lines){
  const step=decode('讲解\r\n'+line).steps[0]
  assert.equal(step.scene,type);checkSteps([step])
 }
 for(const line of ['分数||8|说明','函数|0x2|3|4|说明','条形图|元|甲|1|乙|说明','时间线|甲|乙|丙|说明','相遇|120|0|20|说明','月相|未知|说明','对照|条件|甲||说明','图解|甲|乙|丙|说明\n未完成']){
  const raw='原回答\n'+line
  assert.equal(decode(raw).answer,raw);assert(!decode(raw).steps)
 }
 assert(!decode('说明\n'+lines[5][0]+'\n'+lines[0][0]).steps)
 assert.equal(decode('讲解\n'+lines.filter((_,i)=>i!==5).map(([l])=>l).join('\n')).steps.length,7)
 for(const [phase,name] of ['新月','上弦月','满月','下弦月'].entries()){
  assert.equal(decode('说明\n月相|'+name+'|观察').steps[0].phase,phase)
  checkSteps([{scene:'moon',phase,say:name}])
 }
 for(const cursor of [-1,8,3.5,'1',null]){
  assert.throws(()=>checkSteps([{scene:'moon',phase:2,cursor,say:'观察'}]))
  assert.throws(()=>checkSteps([{scene:'moon',phase:cursor,say:'观察'}]))
 }
 assert.throws(()=>checkSteps([{scene:'ice',phase:4,say:'冰'}]))
 const edge={from:'甲',relation:'等待',to:'乙',say:'锁'}
 const result=steps=>decode(JSON.stringify({answer:'完整文字',steps}))
 for(const steps of [[edge,null],[{moon:'未知',say:'说明'}],[{...edge,svg:'<svg>'}],Array(33).fill(edge),[{meeting:{km:-1,a:1,b:2},say:'非法'}]]){
  assert(!result(steps).steps)
  assert.equal(result(steps).answer,'完整文字')
 }
 assert.equal(result([{left:'A',right:'B',compare:'体积',say:'相同'}]).steps[0].scene,'compare')
 const s=result([{meeting:{km:120,a:40,b:20},say:'两车相向'}]).steps[0]
 for(const cursor of [-1,101,1.5,'1',null])assert.throws(()=>checkSteps([{...s,cursor}]))
 for(const cursor of [0,50,100])checkSteps([{...s,cursor}])
 assert.deepEqual(position(s,50),{duration:2,hours:1,left:40,right:100})
 assert.equal(position(s,100).left,80)
 for(const a of [0.001,2.25,90,1000000])for(const b of [0.001,4,67,999999]){
  const v={km:127,a,b}
  for(let p=0;p<=100;p++){
   const r=position(v,p)
   assert(r.left<=r.right&&r.left>=0&&r.right<=v.km)
   assert(Math.abs(r.right-r.left-v.km*(1-p/100))<1e-9)
  }
 }
 console.log('PASS schema, corruption, checksum, conflict cascade, repeat restore, plain text, diagrams, 1616 motion samples')
}
run(assert).catch(e=>{console.error(e);process.exitCode=1})
