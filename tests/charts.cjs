const assert=require('node:assert/strict')
const {chromium}=require('../work/node_modules/playwright-core')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844}})
 p.setDefaultTimeout(3500)
 const errors=[],remote=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(!r.url().startsWith('file:'))remote.push(r.url())})
 await p.context().setOffline(true)
 await p.addInitScript(()=>{
  window.Phone={load:()=>localStorage.db||'[]',dark:()=>false,save:json=>{
   const n=JSON.parse(json)
   localStorage.db=JSON.stringify([n,...JSON.parse(Phone.load()).filter(t=>t.id!==n.id)])
   return true
  },ask:s=>window.sent=s,exportFile:(name,body)=>window.exported=body}
 })
 const click=name=>p.getByRole('button',{name,exact:typeof name==='string'}).first().click()
 const back=()=>click('‹ 返回')
 const read=()=>p.locator('.reading').first().innerText()
 const move=v=>p.locator('[data-chart]').first().evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))},v)
 const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.goto(pathToFileURL('build/assets/index.html').href)
 const samples=[
 ['分数','fraction',5,'5 / 8 = 62.5%'],
 ['函数','curve',70,'x = 2，y = 0'],
 ['条形图','bars',2,'基准为 平台，5 米'],
 ['时间线','timeline',2,'第 3 阶段 · 第 3 分钟 · 这只三分钟沙漏流完。']
 ]
 for(const [name,type,pos,expected] of samples){
  await click('离线实验');await click('更多图解');await click(name)
  if(type==='curve'){
   await p.locator('summary').click()
   await p.fill('#arg-a','-2');await click('应用条件')
   assert.match(await p.locator('.step').innerText(),/开口向下/)
   await click(name)
   const curve=p.locator('[data-curve]'),box=await curve.boundingBox()
   await curve.click({position:{x:box.width*.675,y:box.height/2}})
  }else await p.locator('[data-pick="'+pos+'"]').click()
  assert.equal(await read(),expected)
  await move(pos);assert.equal(await read(),expected)
  await click('减少一步');assert.notEqual(await read(),expected);await click('增加一步')
  assert.equal(await read(),expected)
  await p.screenshot({path:'docs/previews/v3-'+type+'.png',fullPage:true})
  await click('保存为笔记')
  await p.reload();await click(new RegExp(name+'实验'))
  assert.equal(await read(),expected)
  await click('导出副本')
  const out=await p.evaluate(()=>exported)
  assert(out.includes(expected));assert(!out.includes('<script'))
  await click('追问这一步');await p.fill('#question','为什么？');await click('生成图解')
  assert((await p.evaluate(()=>sent)).includes(expected))
  await p.evaluate(()=>receive('说明',''))
  await click('还原')
  assert.doesNotMatch(await p.locator('main').innerText(),/原文已变动/)
  await move(pos)
  await back()
 }
 const results=await p.evaluate(async()=>{
  const invalid=[
   {fraction:{part:-1,whole:8}},{fraction:{part:1,whole:0}},{fraction:{part:1,whole:25}},
   {curve:{a:'x',b:0,c:2}},{curve:{a:101,b:0,c:2}},
   {bars:{unit:'m',items:[{label:'甲',value:1},{label:'甲',value:2}]}},
   {timeline:[{when:'很久以前',event:'开始'}]},
   {timeline:[{when:'初',event:'一'},{when:'末',event:'二',src:'invalid'}]}
  ]
  const from=x=>decode(JSON.stringify({answer:'讲解',steps:[{...x,say:'说明'}]}))
  const snapshot=await pack(notes)
  const copy=await unpack(snapshot)
  const shapes=galleryItems.map(([,scene,data])=>from({[scene]:data}).steps[0])
  let samples=0
  for(let d=1;d<=24;d++)for(let n=0;n<=d;n++){
   const el=document.createElement('div');el.innerHTML=fractionPicture({whole:d},n)
   if(el.querySelectorAll('rect').length!==d||el.querySelectorAll('[fill="var(--plot,#116453)"]').length!==n)throw Error('fraction mismatch')
   samples++
  }
  for(const a of [-100,-1,0,1,100])for(const b of [-100,0,100])for(const c of [-100,0,100]){
   for(let i=0;i<=100;i++){
    const x=(i-50)/10
    if(Math.abs(polynomial({a,b,c},x)-(a*x*x+b*x+c))>1e-9)throw Error('curve mismatch')
    samples++
   }
  }
  return {rejected:invalid.filter(x=>!from(x).steps).length,snapshot,unchanged:JSON.stringify(copy.notes)===JSON.stringify(notes),samples,shapes}
 })
 assert.equal(results.rejected,8);assert(results.unchanged)
 fs.writeFileSync('work/v3-fixture.json',results.snapshot)
 await click('＋ 新建提问');await p.fill('#question','合成图解测试');await click('生成图解')
 await p.evaluate(()=>receive(JSON.stringify({answer:'分步查看',steps:galleryItems.map(([,scene,data,say])=>({[scene]:data,say}))}),''))
 for(const [width,height] of [[320,640],[760,360],[390,844]]){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>{document.documentElement.style.fontSize='26px';document.documentElement.classList.add('dark')})
  for(let i=0;i<4;i++){
   await move(samples[i][2]);await fits();assert.equal(await read(),samples[i][3])
   if(i<3)await click('下一步')
  }
  for(let i=0;i<3;i++)await click('上一步')
 }
 assert.deepEqual(errors,[]);assert.deepEqual(remote,[])
 console.log('PASS',results.samples,'numeric checks, 8 invalid formats, 4 chart types, quote, HTML, archive, 3 screen sizes. External requests',remote.length)
 }finally{await browser.close()}
})()
