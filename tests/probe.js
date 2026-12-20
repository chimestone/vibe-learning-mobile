// Included only in the dedicated synthetic-data APK.
;(async()=>{
 const db=()=>JSON.parse(Phone.load())
 const first=db()[0]
 const before=Phone.load()
 const note={...tutorial(),id:uid(),title:'试验笔记',links:[first.id],draft:{question:'未发送'}}
 note.blocks[1].index=2
 const fail=Phone.restore(JSON.stringify([note,first]))
 if(fail||Phone.load()!==before)throw Error('rollback')
 const peer={...tutorial(),id:uid(),links:[note.id],folder:'甲/乙'}
 const incoming=[note,peer]
 const file=await pack([...db(),...incoming])
 const planned=await mergePlan((await unpack(file)).notes,db())
 if(planned.incoming.length!==2||!Phone.restore(JSON.stringify(planned.incoming)))throw Error('commit')
 const after=db()
 for(const n of incoming)if(JSON.stringify(after.find(x=>x.id===n.id))!==JSON.stringify(n))throw Error('readback')
 if((await mergePlan((await unpack(file)).notes,after)).incoming.length)throw Error('repeat')
 main.innerHTML='<h1>SQLite 验证通过</h1><p>第二条主键冲突 → 整批回滚</p><p>两篇新笔记 → 事务提交成功</p><p>步骤、草稿、关联 → 逐字段一致</p><p>重复恢复 → 新增 0 篇</p>'
})().catch(e=>{main.textContent='试验失败 '+e.message})
