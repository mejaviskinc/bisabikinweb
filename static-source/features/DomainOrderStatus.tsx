'use client';
import {useEffect,useState} from 'react';
import {CheckCircle2,Clock3,AlertCircle,RefreshCw,Globe2} from 'lucide-react';

const ENDPOINT='https://kdlrobdzlxpjlkxbvzsd.supabase.co/functions/v1/bbweb-domain-sales';
const labels:Record<string,string>={awaiting_payment:'Menunggu pembayaran',paid:'Pembayaran diterima',registering:'Sedang mendaftarkan domain',registered:'Domain berhasil terdaftar',registration_failed:'Registrasi perlu ditinjau',registration_unknown:'Menunggu konfirmasi Hostinger',expired:'Invoice kedaluwarsa',refund_review:'Perlu pemeriksaan pembayaran',cancelled:'Dibatalkan'};
export default function DomainOrderStatus(){
 const [order,setOrder]=useState<any>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[pollCount,setPollCount]=useState(0);
 async function refresh(){
  const params=new URLSearchParams(window.location.search),fragment=new URLSearchParams(window.location.hash.replace(/^#/,'')),order_no=params.get('order')||'',access_token=fragment.get('key')||params.get('key')||'';
  if(!order_no||!access_token){setError('Tautan status pesanan tidak lengkap.');setLoading(false);return}
  setLoading(true);setError('');
  try{const r=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'order_status',order_no,access_token}),cache:'no-store'});const d=await r.json();if(!r.ok||!d.ok)throw new Error(d.message||'Status pesanan belum tersedia.');setOrder(d.order)}
  catch(e:any){setError(e?.message||'Status pesanan belum dapat dimuat.')}
  finally{setLoading(false)}
 }
 useEffect(()=>{void refresh()},[]);
 useEffect(()=>{if(loading||!order||!['pending_hostinger','unknown'].includes(order.fulfillment_status)||pollCount>=12)return;const timer=window.setTimeout(()=>{setPollCount(v=>v+1);void refresh()},15000);return()=>window.clearTimeout(timer)},[order?.fulfillment_status,loading,pollCount]);
 const registered=order?.status==='registered';
 const failed=order?.status==='registration_failed'||order?.status==='refund_review';
 return <section className="section narrow domain-order-status">
  <div className="domain-order-status-card">
   <span className="eyebrow"><Globe2 size={15}/> BISABIKINWEB / DOMAIN ORDER</span>
   {loading?<div className="domain-order-state"><RefreshCw className="domain-spin"/><h1>Memeriksa status pesanan…</h1><p>Tunggu sebentar, kami sedang mengambil status terbaru.</p></div>
   :error?<div className="domain-order-state"><AlertCircle/><h1>Status belum tersedia</h1><p>{error}</p></div>
   :<div className="domain-order-state">
    {registered?<CheckCircle2 className="domain-order-success"/>:failed?<AlertCircle className="domain-order-error"/>:<Clock3/>}
    <h1>{registered?'Domain berhasil terdaftar':labels[order?.status]||'Pesanan diterima'}</h1>
    <p>{registered?'Registrasi domain telah dikonfirmasi oleh Hostinger.':order?.payment_status==='paid'?'Pembayaran sudah diterima. Sistem sedang memproses atau mengonfirmasi registrasi domain.':'Jika pembayaran baru saja dilakukan, status akan diperbarui setelah notifikasi DOKU diterima.'}</p>
    {order&&<div className="domain-order-details"><div><small>Nomor pesanan</small><strong>{order.order_no}</strong></div><div><small>Domain</small><strong>{order.domain}</strong></div><div><small>Status pembayaran</small><strong>{order.payment_status}</strong></div><div><small>Status registrasi</small><strong>{order.fulfillment_status}</strong></div></div>}
    {order?.registration_error&&<p className="domain-order-error-copy">{order.registration_error}</p>}
   </div>}
   <div className="domain-order-actions"><button className="btn" onClick={refresh} disabled={loading}><RefreshCw size={16}/> Perbarui status</button><a className="btn primary" href="/">Kembali ke BisaBikinWeb</a></div>
   <p className="domain-order-foot">Simpan nomor pesanan ini untuk referensi. Jangan bagikan tautan status kepada orang lain.</p>
  </div>
 </section>
}
