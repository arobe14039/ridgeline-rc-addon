// Just enough of a mail server: it keeps the last code sent to each address.
const net=require('node:net'),{once}=require('node:events')
async function mailbox(){
 const codes=new Map(),server=net.createServer(socket=>{
   let to='',body=null,rest=''
   socket.write('220 test\r\n');socket.on('error',()=>{})
   socket.on('data',data=>{
     rest+=data
     for(let end;(end=rest.indexOf('\r\n'))>=0;){
       const line=rest.slice(0,end);rest=rest.slice(end+2)
       if(body!==null){if(line==='.'){codes.set(to,/ is (\d{6})\./.exec(body)?.[1]);body=null;socket.write('250 ok\r\n')}else body+=line;continue}
       if(/^RCPT/i.test(line))to=/<(.*)>/.exec(line)[1]
       if(/^DATA/i.test(line)){body='';socket.write('354 go\r\n')}
       else if(/^QUIT/i.test(line))socket.end('221 bye\r\n')
       else socket.write('250 ok\r\n')
     }
   })
 }).listen(0)
 await once(server,'listening');server.unref()
 return {codes,env:{RC_MAIL_HOST:'localhost',RC_MAIL_PORT:server.address().port,RC_MAIL_FROM:'game@example.com'},close:()=>server.close()}
}
module.exports={mailbox}
