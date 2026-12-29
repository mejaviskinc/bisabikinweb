import "jsr:@supabase/functions-js/edge-runtime.d.ts";
const SENDER="bussines@bisabikinweb.site",MAILBOX_ID="AC5774d7c90567091132114c549377",SITE="https://bisabikinweb.site";
function reply(data:unknown,status=200){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}})}
function serviceKey(){const raw=Deno.env.get("SUPABASE_SECRET_KEYS")||"";if(raw){try{const o=JSON.parse(raw),k=o?.default||Object.values(o||{})[0];if(typeof k==="string"&&k)return k}catch{}}return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||Deno.env.get("SUPABASE_SECRET_KEY")||""}
async function db(path:string,method="GET",body?:unknown){const root=Deno.env.get("SUPABASE_URL")||"",key=serviceKey();if(!root||!key)throw Error("SUPABASE_BACKEND_UNAVAILABLE");const h=new Headers({apikey:key,Accept:"application/json"});if(!key.startsWith("sb_secret_"))h.set("Authorization","Bearer "+key);if(body!==undefined){h.set("Content-Type","application/json");h.set("Prefer","return=representation")}const r=await fetch(root+"/rest/v1/"+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(12000)});const raw=await r.text();let data:any=null;try{data=raw?JSON.parse(raw):null}catch{}if(!r.ok)throw Error("DATABASE_HTTP_"+r.status);return data}
const esc=(x:unknown)=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
const cash=(x:unknown)=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(x||0));
async function send(to:string,subject:string,html:string,text:string,token:string){const r=await fetch("https://api.mail.hostinger.com/api/v1/mailboxes/"+encodeURIComponent(MAILBOX_ID)+"/send",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({to:[to],subject,html,text,displayName:"BisaBikinWeb"}),signal:AbortSignal.timeout(15000)});if(r.status!==204)throw Error("HOSTINGER_MAIL_HTTP_"+r.status)}
Deno.serve(async(req:Request)=>{
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 const key=serviceKey();if(!key||req.headers.get("authorization")!=="Bearer "+key)return reply({error:"Unauthorized"},401);
 const token=Deno.env.get("HOSTINGER_MAIL_API_TOKEN")||"";if(!token)return reply({configured:false,message:"HOSTINGER_MAIL_API_TOKEN belum tersedia; email tetap berada di antrean."},503);
 let input:any;try{input=await req.json()}catch{return reply({error:"Invalid JSON"},400)}
 const orderId=String(input?.order_id||"");if(orderId&&!/^[a-f0-9-]{36}$/i.test(orderId))return reply({error:"Invalid order id"},400);
 try{
  if(orderId)await db("rpc/bbweb_enqueue_domain_email_jobs",{method:"POST",body:JSON.stringify({p_order_id:orderId})});
  const jobs=await db("rpc/bbweb_claim_domain_email_jobs",{method:"POST",body:JSON.stringify({p_order_id:orderId||null,p_max:8})});
  let sent=0,failed=0;
  for(const job of Array.isArray(jobs)?jobs:[]){
   try{
    const rows=await db("bbweb_domain_orders?select=order_no,domain,buyer_name,buyer_email,registration_years,sale_price_idr,payment_status,fulfillment_status,expires_at&id=eq."+encodeURIComponent(job.order_id)+"&limit=1");
    const order=Array.isArray(rows)?rows[0]:null;if(!order||order.payment_status!=="paid")throw Error("ORDER_PAYMENT_NOT_CONFIRMED");
    const admin=job.recipient_role==="admin",fulfil=String(order.fulfillment_status||"pending");
    const status=fulfil==="registered"?"Domain berhasil didaftarkan.":fulfil==="failed"?"Registrasi domain memerlukan pemeriksaan tim.":"Pembayaran berhasil; registrasi domain sedang diproses.";
    const subject="[BisaBikinWeb] "+(admin?"Penjualan domain ":"Pembelian domain ")+String(order.domain);
    const lines=[["Nomor pesanan",order.order_no],["Domain",order.domain],["Nama pelanggan",order.buyer_name],["Email pelanggan",order.buyer_email],["Durasi",String(order.registration_years||1)+" tahun"],["Total pembayaran",cash(order.sale_price_idr)],["Status pembayaran","LUNAS"],["Status registrasi",fulfil],["Masa aktif sampai",order.expires_at||"Menunggu konfirmasi Hostinger"]];
    const rowsHtml=lines.map(([k,v])=>"<tr><td style='padding:10px;border-bottom:1px solid #e5e7eb;color:#64748b'>"+esc(k)+"</td><td style='padding:10px;border-bottom:1px solid #e5e7eb;font-weight:600'>"+esc(v)+"</td></tr>").join("");
    const intro=admin?"Pembayaran pembelian domain telah terverifikasi.":status;
    const html="<!doctype html><html lang='id'><meta charset='utf-8'><body style='margin:0;background:#f3f4f6;font-family:Arial,sans-serif;color:#111827'><div style='max-width:620px;margin:28px auto;background:white;border-radius:12px;overflow:hidden'><header style='background:#080a09;color:white;padding:26px'><b style='font-size:22px'>BisaBikinWeb<span style='color:#c3f85c'>↗</span></b><p style='color:#c3f85c;font-size:11px;letter-spacing:1px'>DOMAIN ORDER NOTIFICATION</p></header><main style='padding:26px'><h2>"+esc(admin?"Pembelian domain baru":"Pembayaran domain diterima")+"</h2><p>"+esc(intro)+"</p><table style='width:100%;border-collapse:collapse'>"+rowsHtml+"</table><p style='margin-top:22px'><a href='"+SITE+"/account/' style='background:#c3f85c;color:#111827;padding:12px 18px;text-decoration:none;border-radius:6px'>Buka dashboard pelanggan</a></p><p style='font-size:12px;color:#64748b'>Jangan bagikan OTP, PIN, atau kata sandi melalui email.</p></main><footer style='padding:18px 26px;background:#f8fafc;font-size:12px;color:#64748b'>PT Ghazali Digital Indonesia · "+SENDER+"<br>"+SITE+"</footer></div></body></html>";
    const text=[intro,...lines.map(([k,v])=>k+": "+v),"Pengirim: "+SENDER,SITE].join("\n");
    await send(String(job.recipient_email),subject,html,text,token);
    await db("bbweb_domain_email_outbox?id=eq."+encodeURIComponent(job.id),"PATCH",{status:"sent",sent_at:new Date().toISOString(),last_error:null});sent++;
   }catch(e){
    failed++;const message=String(e instanceof Error?e.message:e).slice(0,250);
    await db("bbweb_domain_email_outbox?id=eq."+encodeURIComponent(job.id),"PATCH",{status:"failed",last_error:message,next_attempt_at:new Date(Date.now()+Math.min(360,5*Math.pow(2,Math.max(0,Number(job.attempts||1)-1)))*60000).toISOString()}).catch(()=>{});
   }
  }
  return reply({ok:true,sent,failed});
 }catch(e){console.error("Domain email worker",String(e).slice(0,180));return reply({error:"Domain email queue unavailable"},503)}
});
