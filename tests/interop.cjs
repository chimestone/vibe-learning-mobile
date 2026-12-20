// Only synthetic files from the isolated emulator. Never pass a personal backup.
const fs=require('node:fs')
const crypto=require('node:crypto')
const assert=require('node:assert/strict')
const read=name=>fs.readFileSync('work/'+name)
const sha=b=>crypto.createHash('sha256').update(b).digest('hex')
const testPass='fixture'+sha(read('roundtrip.json')).slice(0,12).toUpperCase()
function key(header){
 return crypto.pbkdf2Sync(testPass,header.subarray(4,20),600000,32,'sha256')
}
function decodeFile(file){
 const header=file.subarray(0,32)
 assert.equal(header.subarray(0,4).toString('hex'),'564c4201')
 const dec=crypto.createDecipheriv('aes-256-gcm',key(header),header.subarray(20))
 dec.setAAD(header)
 dec.setAuthTag(file.subarray(-16))
 const data=JSON.parse(Buffer.concat([dec.update(file.subarray(32,-16)),dec.final()]))
 const {sha256,...manifest}=data
 assert.equal(sha(JSON.stringify(manifest)),sha256)
 return data.notes
}
function encodeFile(payload){
 const header=Buffer.concat([Buffer.from([86,76,66,1]),crypto.randomBytes(28)])
 const enc=crypto.createCipheriv('aes-256-gcm',key(header),header.subarray(20))
 enc.setAAD(header)
 return Buffer.concat([header,enc.update(payload),enc.final(),enc.getAuthTag()])
}
if(process.argv[2]==='lunar06'){
 const initial=decodeFile(read('initial06.vlb'))
 const restored=decodeFile(read('restored06.vlb'))
 const updated=decodeFile(read('lunar06.vlb'))
 const final=decodeFile(read('final06.vlb'))
 assert.equal(updated.length,12)
 assert.equal(final.length,13)
 const added=updated.filter(n=>!initial.some(o=>o.id===n.id))
 assert.equal(added.length,1)
 assert(added[0].blocks.some(b=>b.steps?.some(t=>t.scene==='moon'&&t.cursor===5)))
 const sorted=items=>items.slice().sort((a,b)=>a.id.localeCompare(b.id))
 assert.deepEqual(sorted(final),sorted([...restored,...added]))
 console.log('PASS 0.6 incremental encrypted import, all 13 fields sets match including waxing gibbous')
 process.exit(0)
}
if(process.argv[2]==='device06'){
 const initial=decodeFile(read('initial06.vlb'))
 const final=decodeFile(read('restored06.vlb'))
 assert.equal(initial.length,11)
 assert.equal(final.length,12)
 const index=new Map(final.map(n=>[n.id,n]))
 for(const note of initial){
  if(note.id!=='intro')assert.deepEqual(index.get(note.id),note)
  else assert(final.some(n=>n.id!=='intro'&&JSON.stringify({...n,id:'intro'})===JSON.stringify(note)))
 }
 assert(initial.some(n=>n.blocks.some(b=>b.steps?.some(t=>t.scene==='meeting'&&t.cursor===50))))
 assert(final.some(n=>n.id==='intro'))
 console.log('PASS 11 originals including 50% motion, plus isolated tutorial, all fields match after ID mapping')
 process.exit(0)
}
const before=decodeFile(read('phone.vlb'))
assert.deepEqual(before,JSON.parse(read('roundtrip.json')).notes)
if(process.argv[2]==='generate'){
 const fixture=JSON.parse(read('v3-fixture.json'))
 fixture.notes=fixture.notes.filter(n=>n.id!=='intro')
 fixture.count=fixture.notes.length
 delete fixture.sha256
 fixture.sha256=sha(JSON.stringify(fixture))
 const bytes=encodeFile(Buffer.from(JSON.stringify(fixture)))
 assert.deepEqual(decodeFile(bytes),fixture.notes)
 fs.writeFileSync('work/v3-device.vlb',bytes)
 console.log('PASS Android → Node (6 notes), prepared authenticated archive for Android (4 charts)')
}else{
 const sorted=items=>items.slice().sort((a,b)=>a.id.localeCompare(b.id))
 const incoming=decodeFile(read('v3-device.vlb'))
 const result=decodeFile(read('after.vlb'))
 assert.equal(incoming.length,4)
 assert.equal(result.length,10)
 assert.deepEqual(sorted(result),sorted(before.concat(incoming)))
 if(process.argv[2]==='interrupt'){
  const after=read('after-interrupt.vlb')
  assert.notDeepEqual(after,read('after.vlb'))
  assert.deepEqual(sorted(decodeFile(after)),sorted(result))
  console.log('PASS interrupted preview, all 10 unchanged')
 }
 console.log('PASS independent authenticated round trip: 6 originals + 4 charts, all persisted fields match')
}
