const https=require('node:https')
const {readFileSync}=require('node:fs')
const server=https.createServer({cert:readFileSync('work/mock.pem'),key:readFileSync('work/mock.key')},(req,res)=>{
 let raw=''
 req.on('data',b=>raw+=b)
 req.on('end',()=>{
  const data=JSON.parse(raw)
  const ok=req.method==='POST'&&req.url==='/v1/chat/completions'&&/^Bearer .+/.test(req.headers.authorization)&&
   Object.keys(data).sort().join()==='messages,model'&&data.model==='test'&&data.messages.length===1&&
   data.messages[0].role==='user'&&data.messages[0].content.endsWith('问题：Moon')&&!raw.includes('冰块')
  console.log(ok?'PASS single text question, bearer header, no tutorial':'FAIL unexpected fields')
  const answer={answer:'月球始终有朝向太阳的一半被照亮。从地球看，我们能看到的亮面比例随着月球绕地球运动而改变。',steps:[
    {moon:'新月',say:'月球在太阳方向，亮面背向我们。'},
    {moon:'上弦月',say:'从北半球看，右半边亮。'},
    {moon:'满月',say:'月球和太阳方向相反，我们看到整个亮面。'},
    {moon:'下弦月',say:'从北半球看，左半边亮。'}]}
  res.writeHead(ok?200:400,{'Content-Type':'application/json'})
  res.end(JSON.stringify({choices:[{message:{content:JSON.stringify(answer)}}]}))
  server.close()
 })
})
server.listen(18443,'127.0.0.1')
setTimeout(()=>server.close(),600000).unref()
