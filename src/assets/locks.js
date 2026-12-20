'use strict'
// The first task acquires its first resource before the second task runs.
function lockLesson(same,transfer){
 const [a,b]=transfer?['扫描仪','打印机']:['锁 A','锁 B']
 const premise='甲先拿到'+a+'，还要用'+b+'。乙先申请'+(same?a:b)+'，再申请'+(same?b:a)+'。两者都要拿齐才能完成，完成前不释放，资源不能共享。'
 const steps=same?[
  {from:'乙',relation:'等待'+a,to:'甲',say:'乙还没有拿到任何资源，'+b+'仍然空闲。'},
  {from:'甲',relation:'取得'+b+'并完成',to:'释放两项资源',say:'甲不必等待乙，完成后乙也能依次拿齐。没有形成环路。'}
 ]:[
  {from:'甲',relation:'等待'+b,to:'乙',say:'甲拿着'+a+'，乙已经拿到'+b+'。'},
  {from:'乙',relation:'等待'+a,to:'甲',say:'两条等待关系闭合。双方都不能先完成，因此谁也不会释放手里的资源。'}
 ]
 return {premise,steps}
}
function locks(){
 const same=!!view.same,transfer=!!view.transfer
 const {premise,steps}=lockLesson(same,transfer)
 const choose=guess=>{view.guess=guess;view.index=0;render()}
 const reset=(order,test)=>{view.same=order;view.transfer=test;delete view.guess;render(0)}
 let html=header()+'<div class="eyebrow">离线实验 · '+(transfer?'换个情境':'两把锁')+'</div><h1>两个任务会互相等下去吗？</h1>'+
 '<p>'+esc(premise)+'</p><p>两者都先尝试第一项，再尝试第二项。</p>'
 if(view.guess===undefined)return html+'<nav>'+button('会互相等待',()=>choose(true),'soft')+button('可以依次完成',()=>choose(false),'soft')+'</nav>'
 const i=view.index
 html+='<div class="step"><div class="eyebrow">第 '+(i+1)+' 步，共 2 步</div>'+chain(steps,i)+'<p>'+esc(steps[i].say)+'</p>'+
 button(i?'上一步':'下一步',()=>{view.index=1-i;render()},'primary')+'</div>'
 if(i)html+='<p>'+(view.guess===!same?'判断正确。':'再看两条关系。')+(same?'等待没有成环。':'这里发生了死锁。')+'</p><nav>'+
 button(same?'改回相反顺序':'改为相同顺序',()=>reset(!same,transfer),'soft')+
 button(transfer?'回到两把锁':'换一题',()=>reset(!same,!transfer))+
 button('保存为笔记',()=>{
  const n={id:uid(),title:'两个任务会互相等下去吗？',folder:'',links:[],tags:['离线实验','死锁'],
   blocks:[textBlock(premise+'两者都先尝试第一项，再尝试第二项。'),textBlock('我的预测：'+(view.guess?'会互相等待':'可以依次完成')),{id:uid(),steps}]}
  if(!save(n)){dirty=false;toast('未能保存，请检查空间');return}
  notes.unshift(n);view={name:'read',id:n.id};render(0)
 },'primary')+'</nav>'
 return html
}
