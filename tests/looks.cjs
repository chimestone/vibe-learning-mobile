const {chromium}=require('../work/node_modules/playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844}})
 p.setDefaultTimeout(3800)
 const errors=[],remote=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(!r.url().startsWith('file:'))remote.push(r.url())})
 await p.context().setOffline(true)
 await p.addInitScript(()=>window.Phone={
  load:()=>localStorage.notes||'[]', save:s=>{localStorage.notes='['+s+']';return true},
  dark:()=>localStorage.dark==='yes',look:()=>localStorage.look,setLook:k=>localStorage.look=k
 })
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 const fit=async()=>{
  const problems=await p.evaluate(()=>{
   const bad=[]
   if(document.documentElement.scrollWidth>innerWidth)bad.push('viewport')
   for(const el of document.querySelectorAll('button,input,.cover h1,.step,.hero')){
    const r=el.getBoundingClientRect()
    if(r.width&&(el.scrollWidth>el.clientWidth+1||r.right>innerWidth+1||r.left<0))bad.push(el.outerHTML.slice(0,100))
    if(el.matches('button')&&r.width&&r.height<48)bad.push('small '+el.textContent)
   }
   const h=document.querySelector('.cover h1')
   if(h&&getComputedStyle(h).position==='absolute'){
    const art=document.querySelector('.panorama').getBoundingClientRect(),r=h.getBoundingClientRect()
    if(r.right>art.left+.59*art.width||r.bottom>art.top+.47*art.height)bad.push('title over art')
   }
   return bad
  })
  assert.deepEqual(problems,[])
 }
 await p.goto(pathToFileURL('build/assets/index.html').href)
 const initial=await p.evaluate(()=>Phone.load())
 const themes=await p.evaluate(()=>designs)
 assert.equal(themes.length,6)
 const shot=async name=>p.screenshot({path:'docs/previews/'+name+'.png'})
 const grid=async(count,name)=>{
  const board=await browser.newPage({viewport:{width:count*390+(count+1)*12,height:868}})
  const imgs=[]
  for(const [key] of themes.slice(0,count)){
   const bytes=require('fs').readFileSync('docs/previews/'+name+key+'.png')
   imgs.push('<img src="data:image/png;base64,'+bytes.toString('base64')+'">')
  }
  await board.setContent('<body style="margin:12px;background:#d5dadd;display:flex;gap:12px">'+imgs.join(''))
  await board.screenshot({path:'docs/previews/'+name+'all.png'})
  await board.close()
 }
 for(const [id,label] of themes){
  await click('外观');await click(label)
  assert.equal(await p.locator('[aria-pressed=true]').innerText(),label)
  if(id==='ridge')await shot('picker07')
  await click('‹ 返回');await p.reload()
  assert.equal(await p.evaluate(()=>design),id)
  for(const [width,height,scale,dark] of [[390,844,1,false],[390,844,1,true],[320,640,1,false],[320,640,1.6,true],[760,360,1.2,false]]){
   await p.setViewportSize({width,height})
   await p.evaluate(([scale,dark])=>{document.documentElement.style.fontSize=16*scale+'px';localStorage.dark=dark?'yes':'no';theme()},[scale,dark])
   await fit()
   if(width===390)await shot((dark?'night07-':'home07-')+id)
   await click('外观');await fit();await click('‹ 返回')
   await p.getByRole('button',{name:/离线示例/}).click();await fit()
   if(width===390&&!dark){
    await shot('read07-'+id)
    const sea=await p.locator('.ice-art path').first().evaluate(el=>getComputedStyle(el).fill)
    assert.notEqual(sea,'rgb(0, 0, 0)')
   }
   await click('‹ 返回')
  }
  await p.setViewportSize({width:390,height:844});await p.reload()
 }
 assert.equal(await p.evaluate(()=>Phone.load()),initial)
 assert.deepEqual(errors,[]);assert.deepEqual(remote,[])
 for(const name of ['home07-','night07-','read07-'])await grid(5,name)
 console.log('PASS 6 themes x 5 profiles x 3 pages, reload, unchanged SQLite bridge data, offline')
 }finally{await browser.close()}
})()
