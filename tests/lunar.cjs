const {chromium}=require('../work/node_modules/playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')

;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844}})
 p.setDefaultTimeout(3500)
 const errors=[],remote=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(!r.url().startsWith('file:'))remote.push(r.url())})
 await p.addInitScript(()=>{
  window.Phone={
   load:()=>localStorage.notes||'[]',dark:()=>false,
   save:json=>{const list=JSON.parse(Phone.load()),n=JSON.parse(json)
    localStorage.notes=JSON.stringify([n,...list.filter(t=>t.id!==n.id)]);return true},
   ask:s=>window.promptSent=s,cancel:()=>window.cancelled=true,
   exportFile:(name,body)=>window.exported={name,body}
  }
 })
 const click=(name,index=0)=>p.getByRole('button',{name,exact:typeof name==='string'}).nth(index).click()
 const shot=name=>p.screenshot({path:'docs/previews/'+name+'.png',fullPage:true})
 const check=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 const text=()=>p.locator('main').innerText()
 const send=async q=>{await p.fill('#question',q);await click('生成图解')}
 const respond=async x=>p.evaluate(s=>receive(s,''),typeof x==='string'?x:JSON.stringify(x))
 await p.goto(pathToFileURL('build/assets/index.html').href)

 await click('离线实验');await click('更多图解');await click('月相')
 const labels=['新月','蛾眉月','上弦月','盈凸月','满月','亏凸月','下弦月','残月']
 const percents=[0,15,50,85,100,85,50,15]
 const optionY=()=>p.locator('.moon-options').evaluate(el=>el.getBoundingClientRect().top+scrollY)
 const initialY=await optionY()
 for(const [i,name] of labels.entries()){
  await click(name)
  assert.equal(await optionY(),initialY)
  assert.equal(await p.locator('.lunar .reading').innerText(),name+' · 可见月面亮区约 '+percents[i]+'%')
  const result=await p.evaluate(name=>{
   const step=decode('月亮\n月相|'+name+'|说明').steps[0]
   const other=decode(JSON.stringify({answer:'月亮',steps:[{moon:name,say:'说明'}]}))
   checkSteps(other.steps)
   const path=document.querySelector('.lunar svg path:last-of-type')
   const ctx=document.createElement('canvas').getContext('2d')
   let count=0,left=0
   const shape=new Path2D(path.getAttribute('d'))
   for(let x=-24;x<24;x+=.5)for(let y=-24;y<24;y+=.5){
    if(ctx.isPointInPath(shape,265+x+.25,85+y+.25)){count++;if(x<0)left++}
   }
   return [step,other.steps[0],count/(Math.PI*48*48),left,count-left]
  },name)
  assert.deepEqual(result[0],result[1])
  assert(Math.abs(result[2]-percents[i]/100)<.01)
  if(i>0&&i<4)assert(result[4]>result[3])
  if(i>4)assert(result[3]>result[4])
  if(i===3)await shot('lunar06')
 }
 await click('保存为笔记');await p.reload();await click(/月相实验/)
 assert.match(await text(),/残月 · 可见月面亮区约 15%/)
 await click('追问这一步');await send('为什么')
 assert.match(await p.evaluate(()=>promptSent),/当前观察：残月/)
 await respond('说明');await click('满月')
 assert.doesNotMatch(await text(),/原文已变动/)
 await click('导出副本');assert.match(await p.evaluate(()=>exported.body),/满月 · 可见月面亮区约 100%/)
 await p.setViewportSize({width:320,height:640})
 await p.evaluate(()=>{document.documentElement.style.fontSize='26px';document.documentElement.classList.add('dark')})
 await click('蛾眉月');await check()
 assert(await p.evaluate(async()=>JSON.stringify((await unpack(await pack(notes))).notes)===JSON.stringify(notes)))
 assert.deepEqual(errors,[]);assert.deepEqual(remote,[])
 console.log('PASS 8 lunar phases: text + JSON, area, orientation, state, quote, export, backup, dark 320')
 }finally{await browser.close()}
})()
