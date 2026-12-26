// The payment company, behind a few plain calls. Players pay on Stripe's own page,
// so no card number ever reaches this server. Without a key nothing can be sold.
const {createHmac,timingSafeEqual}=require('node:crypto')
const API=process.env.STRIPE_API||'https://api.stripe.com',VERSION='2025-03-31.basil'
// Stripe's tax category for a game that is bought once and kept.
const GAME='txcd_10201000'
function createPayments({key='',webhook=''}={}){
 key=key.trim();webhook=webhook.trim()
 const kind=/^(sk|rk)_live_\w+$/.test(key)?'live':/^(sk|rk)_test_\w+$/.test(key)?'test':key?'wrong':'none'
 const ready=kind==='live'||kind==='test'
 async function ask(path,body,once){
   if(!ready)throw Error('No payment key is set')
   const response=await fetch(API+path,{method:body?'POST':'GET',signal:AbortSignal.timeout(15000),
     headers:{Authorization:'Bearer '+key,'Stripe-Version':VERSION,...body&&{'Content-Type':'application/x-www-form-urlencoded'},...once&&{'Idempotency-Key':once}},
     ...body&&{body:new URLSearchParams(body).toString()}})
   const data=await response.json().catch(()=>({}))
   if(!response.ok)throw Object.assign(Error('Stripe: '+(data.error?.message??response.status)),{status:response.status})
   return data
 }
 return {kind,ready,live:kind==='live',hears:!!webhook,
   async checkout({purchase,email,about,address,managed}){
     const s=await ask('/v1/checkout/sessions',{
       mode:'payment',client_reference_id:purchase.id,customer_email:email,'metadata[purchase]':purchase.id,
       'line_items[0][quantity]':1,'line_items[0][price_data][currency]':purchase.currency,'line_items[0][price_data][unit_amount]':purchase.amount,
       'line_items[0][price_data][product_data][name]':purchase.pack_name,'line_items[0][price_data][product_data][tax_code]':GAME,
       ...about&&{'line_items[0][price_data][product_data][description]':about},
       ...managed&&{'managed_payments[enabled]':'true'},
       expires_at:Math.floor(Date.now()/1000)+3600,
       success_url:address+'/?bought='+purchase.id,cancel_url:address+'/?bought=no'
     },'checkout-'+purchase.id)
     return {session:s.id,url:s.url}
   },
   // {state:'paid'|'open'|'over', payment, amount, tax}
   async look(purchase){
     const s=await ask('/v1/checkout/sessions/'+encodeURIComponent(purchase.session))
     if(s.client_reference_id!==purchase.id)throw Error('Stripe answered about another purchase')
     return {state:s.payment_status==='paid'?'paid':s.status==='expired'?'over':'open',payment:typeof s.payment_intent==='string'?s.payment_intent:s.payment_intent?.id??null,amount:s.amount_total,tax:s.total_details?.amount_tax??0}
   },
   // What became of a payment afterwards: 'paid', 'refunded' or 'disputed'.
   async after(purchase){
     const {latest_charge:c}=await ask('/v1/payment_intents/'+encodeURIComponent(purchase.payment)+'?expand[]=latest_charge')
     return c?.refunded?'refunded':c?.disputed?'disputed':'paid'
   },
   refund:purchase=>ask('/v1/refunds',{payment_intent:purchase.payment,reason:'requested_by_customer'},'refund-'+purchase.id),
   test:()=>ask('/v1/checkout/sessions?limit=1'),
   // A message from Stripe, or null when it was not signed with our secret.
   read(raw,header){
     if(!webhook||typeof header!=='string')return null
     const parts=header.split(',').map(p=>p.split('=')),at=parts.find(([k])=>k==='t')?.[1]
     if(!at||Math.abs(Date.now()/1000-at)>300)return null
     const want=Buffer.from(createHmac('sha256',webhook).update(at+'.').update(raw).digest('hex'))
     if(!parts.some(([k,v])=>k==='v1'&&v?.length===want.length&&timingSafeEqual(Buffer.from(v),want)))return null
     try{return JSON.parse(raw)}catch{return null}
   }}
}
module.exports={createPayments}
