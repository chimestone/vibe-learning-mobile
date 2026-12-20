const {chromium}=require('../work/node_modules/playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage()
 await p.addInitScript(()=>window.Phone={dark:()=>false,load:()=>'[]',save:()=>true})
 await p.goto(pathToFileURL('build/assets/index.html').href)
 const results=[]
 for(const [width,height,scale] of [[320,640,1.6],[390,844,1],[760,360,1.2]]){
  await p.setViewportSize({width,height})
  const row=await p.evaluate(scale=>{
   document.documentElement.style.fontSize=scale*16+'px'
   main.innerHTML='<div class="step"></div>'
   const frame=document.querySelector('.step')
   const sample={from:'任务甲检查当前可用的内存是否能容纳全部等待处理的资源',relation:'满足条件后交给',to:'任务乙',say:'下一步'}
   const fixed='<svg viewBox="0 0 300 100"><text x="10" y="20" font-size="16">'+sample.from+'</text><path stroke="black" d="M150 30V60L144 54M150 60L156 54"/><text x="10" y="90" font-size="16">任务乙</text></svg>'
   function measure(html){
    const times=[]
    for(let i=0;i<105;i++){
     const t=performance.now()
     frame.innerHTML=html
     frame.getBoundingClientRect()
     if(i>=5)times.push(performance.now()-t)
    }
    times.sort((a,b)=>a-b)
    return +times[94].toFixed(2)
   }
   const fixedP95=measure(fixed)
   const box=frame.querySelector('text').getBBox()
   const domP95=measure(picture(sample))
   const nodes=Array.from(frame.children)
   return {width:innerWidth,height:innerHeight,scale,fixedP95,domP95,fixedClips:box.x+box.width>300,
    domFits:nodes.every((x,i)=>x.scrollWidth<=x.clientWidth&&(!i||x.getBoundingClientRect().top>=nodes[i-1].getBoundingClientRect().bottom))}
  },scale)
  assert(row.domFits&&row.fixedClips)
  results.push(row)
 }
 console.log(JSON.stringify({chrome:await browser.version(),results},null,2))
 }finally{await browser.close()}
})()
