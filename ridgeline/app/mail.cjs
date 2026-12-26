// Emails with codes, sent through the owner's mail provider.
function createMail({host='',port=587,user='',password='',from=''}={}){
 const ready=!!(host&&from)
 let transport=null
 return {ready,from,
   async send(to,subject,text){
     if(!ready)throw Error('Email is not set up')
     transport??=require('nodemailer').createTransport({host,port:+port,secure:+port===465,
       // Codes never travel in the open, except to a mail server on this computer.
       requireTLS:+port!==465&&!/^(localhost|127\.0\.0\.1)$/.test(host),...user&&{auth:{user,pass:password}},
       connectionTimeout:10000,greetingTimeout:10000,socketTimeout:20000,disableFileAccess:true,disableUrlAccess:true})
     await transport.sendMail({from:{name:'Ridgeline RC',address:from},to,subject,text})
   }}
}
module.exports={createMail}
