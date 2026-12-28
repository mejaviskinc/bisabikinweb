import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const BASE = "https://developers.hostinger.com";
const ALLOWED_ORIGINS = new Set(["https://bisabikinweb.site", "https://www.bisabikinweb.site"]);
const ROUTES: Record<string,string> = {
  domains: "/api/domains/v1/portfolio",
  websites: "/api/hosting/v1/websites",
  vps: "/api/vps/v1/virtual-machines"
};
function response(data:unknown,status=200,origin:string|null=null){
  return new Response(JSON.stringify(data),{status,headers:{
    "Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",
    "Access-Control-Allow-Origin":origin&&ALLOWED_ORIGINS.has(origin)?origin:"https://bisabikinweb.site",
    "Access-Control-Allow-Headers":"authorization, apikey, content-type",
    "Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"
  }});
}
function fail(message:string,status=400){return response({ok:false,message},status)}
function secretKey(){
  const packed=Deno.env.get("SUPABASE_SECRET_KEYS")||"";
  if(packed){try{const obj=JSON.parse(packed);const value=obj?.default||Object.values(obj)[0];if(typeof value==="string"&&value)return value}catch{}}
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||Deno.env.get("SUPABASE_SECRET_KEY")||"";
}
function publicKey(){return Deno.env.get("SUPABASE_PUBLISHABLE_KEY")||Deno.env.get("SUPABASE_ANON_KEY")||secretKey()}
async function requireAdmin(req:Request){
  const auth=req.headers.get("authorization")||"";
  if(!/^Bearer\s+\S+$/i.test(auth))throw Object.assign(new Error("Silakan login sebagai administrator."),{status:401});
  const root=Deno.env.get("SUPABASE_URL")||"", key=publicKey(), service=secretKey();
  if(!root||!key||!service)throw Object.assign(new Error("Supabase backend belum dikonfigurasi."),{status:503});
  const userRes=await fetch(root+"/auth/v1/user",{headers:{apikey:key,Authorization:auth,Accept:"application/json"},signal:AbortSignal.timeout(10000)});
  const user:any=await userRes.json().catch(()=>null);
  if(!userRes.ok||!user?.email)throw Object.assign(new Error("Sesi login tidak valid."),{status:401});
  const email=String(user.email).trim().toLowerCase();
  const dbKey=service;
  const dbHeaders:Record<string,string>={apikey:dbKey,Accept:"application/json"};if(!dbKey.startsWith("sb_secret_"))dbHeaders.Authorization="Bearer "+dbKey;const allowRes=await fetch(root+"/rest/v1/bbweb_admin_allowlist?select=email&email=eq."+encodeURIComponent(email)+"&limit=1",{headers:dbHeaders,signal:AbortSignal.timeout(10000)});
  const allow:any=await allowRes.json().catch(()=>null);
  if(!allowRes.ok)throw Object.assign(new Error("Validasi administrator gagal."),{status:503});
  if(!Array.isArray(allow)||allow[0]?.email!==email)throw Object.assign(new Error("Akses Control Center tidak diizinkan."),{status:403});
  return email;
}
async function hostingerGet(path:string){
  const token=Deno.env.get("HOSTINGER_API_TOKEN")||"";
  if(!token)throw Object.assign(new Error("HOSTINGER_API_TOKEN belum tersedia di Supabase Edge Function Secrets."),{status:503});
  const r=await fetch(BASE+path,{method:"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json"},signal:AbortSignal.timeout(18000)});
  const raw=await r.text();let data:any=null;try{data=raw?JSON.parse(raw):null}catch{data={raw:raw.slice(0,500)}}
  if(!r.ok)return {ok:false,status:r.status,message:r.status===401||r.status===403?"Token Hostinger tidak memiliki izin untuk endpoint ini.":r.status===429?"Batas permintaan Hostinger tercapai. Coba lagi nanti.":"Hostinger API mengembalikan HTTP "+r.status};
  return {ok:true,status:r.status,data};
}
Deno.serve(async(req:Request)=>{
  const origin=req.headers.get("origin");
  if(req.method==="OPTIONS")return response({ok:true},200,origin);
  if(req.method!=="POST")return fail("Method tidak diizinkan.",405);
  if(origin&&!ALLOWED_ORIGINS.has(origin))return fail("Origin tidak diizinkan.",403);
  try{
    await requireAdmin(req);
    const body=await req.json().catch(()=>({}));
    const action=String(body?.action||"overview");
    if(action==="overview"){
      const [domains,websites,vps]=await Promise.all([
        hostingerGet(ROUTES.domains),hostingerGet(ROUTES.websites),hostingerGet(ROUTES.vps)
      ]);
      return response({ok:true,read_only:true,domains,websites,vps},200,origin);
    }
    if(!Object.hasOwn(ROUTES,action))return fail("Aksi tidak dikenal.",400);
    const result=await hostingerGet(ROUTES[action]);
    return response({ok:true,read_only:true,[action]:result},200,origin);
  }catch(error){
    const e=error as Error & {status?:number};
    console.error("hostinger-control",e.message);
    return fail(e.message||"Terjadi kesalahan backend.",e.status||500);
  }
});
