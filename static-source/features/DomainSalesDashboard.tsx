'use client';
import {useCallback,useEffect,useMemo,useState} from 'react';
import {RefreshCw,Save,ShieldCheck,AlertTriangle,CheckCircle2,RotateCw} from 'lucide-react';
import type {AdminSession} from '../lib/supabase';
const ENDPOINT='https://kdlrobdzlxpjlkxbvzsd.supabase.co/functions/v1/bbweb-domain-sales';
const money=(v:any)=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(v||0));
const marginFor=(cost:number)=>cost<=100000?15000:cost<=200000?25000:cost<=350000?35000:45000;
const suggestedPrice=(cost:number)=>Math.ceil((cost+marginFor(cost))/1000)*1000;
type Props={session:AdminSession|null};
export default function DomainSalesDashboard({session}:Props){
 const [preview,setPreview]=useState<any>(null),[catalog,setCatalog]=useState<any[]>([]),[orders,setOrders]=useState<any[]>([]);
 const [tld,setTld]=useState('com'),[itemId,setItemId]=useState(''),[sale,setSale]=useState(''),[costIdr,setCostIdr]=useState(''),[years,setYears]=useState('1'),[active,setActive]=useState(false),[automatic,setAutomatic]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const call=useCallback(async(action:string,extra:any={})=>{
  if(!session?.access_token)throw new Error('Sesi admin tidak tersedia.');
  const r=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({action,...extra}),cache:'no-store'});
  const d=await r.json().catch(()=>({ok:false,message:'Respons server tidak valid.'}));
  if(!r.ok||!d.ok)throw new Error(d.message||'Permintaan belum berhasil.');
  return d;
 },[session?.access_token]);
 const refresh=useCallback(async()=>{
  setBusy(true);setError('');
  try{const [p,c,o]=await Promise.all([call('admin_hostinger_preview'),call('admin_catalog'),call('admin_orders')]);setPreview(p);setCatalog(c.catalog||[]);setOrders(o.orders||[]);setMessage('Data Hostinger dan pesanan berhasil diperbarui.')}
  catch(e:any){setError(e?.message||'Gagal memuat data domain.')}
  finally{setBusy(false)}
 },[call]);
 useEffect(()=>{void refresh()},[refresh]);
 const priceOptions=useMemo(()=>{const out:any[]=[];for(const item of preview?.catalog||[]){const category=String(item.category||'').toLowerCase(),name=String(item.name||'').toLowerCase();if(!category.includes('domain')&&!name.includes('domain'))continue;for(const price of item.prices||[]){if(price?.id)out.push({id:String(price.id),name:item.name||item.id,currency:String(price.currency||'').toUpperCase(),cost:Number(price.first_period_price??price.price)/100,period:price.period,period_unit:price.period_unit})}}return out},[preview]);
 const selected=priceOptions.find(x=>x.id===itemId);
 function chooseItem(id:string){setItemId(id);const p=priceOptions.find(x=>x.id===id);if(p){setTld((p.name.match(/\.([a-z]{2,12}(?:\.[a-z]{2,12})?)/i)||[])[1]?.toLowerCase()||tld);setYears(String(p.period_unit&&String(p.period_unit).toLowerCase().startsWith('month')?Number(p.period)/12:p.period||1));setCostIdr(p.currency==='IDR'?String(Math.round(p.cost)):'' );if(p.currency==='IDR')setSale(String(suggestedPrice(p.cost)));else setSale('');}}
 const modalIdr=selected?(selected.currency==='IDR'?selected.cost:Number(costIdr)):0;
 const hasIdrCost=Boolean(selected&&Number.isFinite(modalIdr)&&modalIdr>0);
 const suggested=hasIdrCost?suggestedPrice(modalIdr):0;
 const margin=hasIdrCost?marginFor(modalIdr):0;
 useEffect(()=>{if(selected){if(selected.currency==='IDR')setSale(String(suggestedPrice(selected.cost)));else if(Number(costIdr)>0)setSale(String(suggestedPrice(Number(costIdr))));else setSale('')}},[selected?.id,selected?.cost,selected?.currency,costIdr]);
 async function saveCatalog(e:any){e.preventDefault();if(!selected){setError('Pilih item harga Hostinger terlebih dahulu.');return}setBusy(true);setError('');setMessage('');try{await call('admin_save_catalog',{tld,hostinger_item_id:itemId,hostinger_cost:selected.cost,hostinger_currency:selected.currency,sale_price_idr:Number(sale),registration_years:Number(years),is_active:active,auto_registration_enabled:automatic});setMessage('Harga dan pengaturan ekstensi berhasil disimpan.');const c=await call('admin_catalog');setCatalog(c.catalog||[])}catch(e:any){setError(e?.message||'Harga belum berhasil disimpan.')}finally{setBusy(false)}}
 async function bulkSync(){
  setBusy(true);setError('');setMessage('Mengambil katalog domain Hostinger dan menghitung harga jual otomatis…');
  try{
   const result=await call('admin_bulk_sync_catalog');
   const [c,p]=await Promise.all([call('admin_catalog'),call('admin_hostinger_preview')]);
   setCatalog(c.catalog||[]);setPreview(p);
   const skipped=(result.skipped||[]).length;
   setMessage(result.auto_ready
    ? result.synced+' ekstensi berhasil disinkronkan dan dipublikasikan. '+(skipped?skipped+' ekstensi dilewati karena harga perlu konversi manual.':'')
    : result.synced+' ekstensi berhasil disinkronkan. Belum dipublikasikan untuk pembelian otomatis karena DOKU production dan metode pembayaran default Hostinger belum sama-sama siap. '+(skipped?skipped+' ekstensi dilewati karena harga perlu konversi manual.':''));
  }catch(e:any){setError(e?.message||'Sinkronisasi massal gagal.')}
  finally{setBusy(false)}
 }
 async function reconcile(id:string){setBusy(true);setError('');setMessage('Memeriksa status registrasi melalui Hostinger.');try{const result=await call('admin_reconcile',{order_id:id});setMessage(result.status==='registered'?'Domain telah terkonfirmasi terdaftar.':'Status Hostinger belum final. Tidak ada pembelian kedua yang dikirim.');const o=await call('admin_orders');setOrders(o.orders||[])}catch(e:any){setError(e?.message||'Rekonsiliasi gagal.')}finally{setBusy(false)}}
 const defaultPayment=(preview?.payment_methods||[]).find((x:any)=>x.is_default===true&&!x.is_expired&&!x.is_suspended);const canEnableAutomatic=Boolean(defaultPayment&&preview?.doku?.environment==='production'&&preview?.doku?.configured===true);
 const pending=orders.filter(x=>['pending_hostinger','unknown','failed'].includes(x.fulfillment_status)&&x.payment_status==='paid').length;
 return <div className="domain-sales-admin">
  <div className="domain-sales-admin-actions"><div><span className="admin-section-kicker">DOMAIN CENTER · DOMAIN MANDIRI · HOSTINGER API</span><p>Khusus customer yang membeli domain saja. Pesanan website + domain tetap diproses melalui Penjualan Website.</p></div><button className="admin-btn" onClick={refresh} disabled={busy}><RefreshCw size={15} className={busy?'domain-spin':''}/> Sinkronkan data</button><button className="admin-btn primary" onClick={bulkSync} disabled={busy}><RefreshCw size={15} className={busy?'domain-spin':''}/> Sinkronkan & Publikasikan Semua</button></div>
  {error&&<div className="admin-alert error">{error}</div>}{message&&<div className="admin-alert success">{message}</div>}
  <div className="admin-stats domain-sales-stats">
   <div className="admin-stat"><span>Ekstensi aktif</span><strong>{catalog.filter(x=>x.is_active&&x.auto_registration_enabled).length}</strong><small>Dapat dipesan otomatis</small></div>
   <div className="admin-stat"><span>Pesanan domain mandiri</span><strong>{orders.length}</strong><small>Tidak termasuk domain bundling website</small></div>
   <div className="admin-stat"><span>Menunggu pemeriksaan</span><strong>{pending}</strong><small>Perlu konfirmasi Hostinger</small></div>
   <div className="admin-stat"><span>Mode DOKU</span><strong>{preview?.doku?.environment||'—'}</strong><small>{preview?.doku?.configured?'Kredensial terpasang':'Kredensial belum lengkap'}</small></div>
  </div>
  <section className="admin-panel domain-sales-panel">
   <div className="admin-panel-head"><div><span className="admin-section-kicker">ACCOUNT READINESS</span><h2>Kesiapan akun Hostinger</h2><p>Registrasi domain menggunakan metode pembayaran default akun Hostinger.</p></div></div>
   <div className="domain-sales-readiness">
    <div><span className="domain-readiness-icon"><ShieldCheck size={18}/></span><div><strong>{defaultPayment?'Metode pembayaran default tersedia':'Metode pembayaran default belum terdeteksi'}</strong><small>{defaultPayment?'Akun memiliki metode pembayaran default untuk order Hostinger.':'Tambahkan dan tetapkan metode pembayaran di hPanel sebelum mengaktifkan registrasi otomatis.'}</small></div></div>
    <div><span className="domain-readiness-icon"><CheckCircle2 size={18}/></span><div><strong>{preview?.doku?.configured?'DOKU terkonfigurasi':'DOKU belum siap'}</strong><small>Mode: {preview?.doku?.environment||'tidak diketahui'}. Webhook domain memakai override URL khusus setiap transaksi.</small></div></div>
   </div>
   {!canEnableAutomatic&&<p className="domain-sales-warning"><AlertTriangle size={16}/> Penjualan otomatis terkunci sampai DOKU memakai mode production dan akun Hostinger memiliki metode pembayaran default yang aktif.</p>}
  </section>
  <section className="admin-panel domain-sales-panel">
   <div className="admin-panel-head"><div><span className="admin-section-kicker">SELLING PRICE</span><h2>Atur katalog dan margin</h2><p>Pilih item registrasi dari katalog Hostinger, lalu tetapkan harga jual dalam rupiah. Registrasi otomatis mendukung .com, .net, .org, .site, .online, .store, .id, .co.id, dan .web.id jika tersedia pada katalog Hostinger.</p></div></div>
   <form className="admin-form admin-form-grid" onSubmit={saveCatalog}>
    <label className="wide">Item harga Hostinger<select required value={itemId} onChange={e=>chooseItem(e.target.value)}><option value="">Pilih item katalog</option>{priceOptions.map(x=><option key={x.id} value={x.id}>{x.name} · {x.currency} {Number.isFinite(x.cost)?x.cost.toFixed(2):'—'} · {x.id}</option>)}</select></label>
    <label>Ekstensi TLD<input required value={tld} onChange={e=>setTld(e.target.value.toLowerCase().replace(/[^a-z.]/g,''))} placeholder="com"/></label>
    <label>Harga modal Hostinger<input readOnly value={selected?selected.currency+' '+selected.cost.toFixed(2):'Pilih item katalog'}/></label>
    {selected&&selected.currency!=='IDR'&&<label>Konversi modal ke IDR<input required type="number" min="1" step="1" value={costIdr} onChange={e=>setCostIdr(e.target.value)} placeholder="Masukkan modal hasil konversi IDR"/><small>Gunakan nilai konversi terbaru dari kurs pembayaran Hostinger.</small></label>}
    <label>Harga jual rekomendasi (IDR)<input required type="number" min="1" step="1000" value={sale} onChange={e=>setSale(e.target.value)} placeholder="Harga jual"/></label>
    {hasIdrCost&&<div className="domain-sales-margin-note wide"><strong>Rekomendasi otomatis: {money(suggested)}</strong><span>Modal {money(modalIdr)} + margin {money(margin)}. Harga dibulatkan ke atas per Rp1.000. Harga jual bisa disesuaikan manual.</span></div>}
    <label>Masa registrasi (tahun)<input required type="number" min="1" max="10" step="1" value={years} onChange={e=>setYears(e.target.value)}/></label>
    <label className="admin-check"><input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)}/><span>Aktifkan ekstensi di katalog publik</span></label>
    <label className="admin-check"><input type="checkbox" checked={automatic} disabled={!canEnableAutomatic} onChange={e=>setAutomatic(e.target.checked)}/><span>Izinkan pembelian dan registrasi otomatis</span></label>
    <div className="admin-form-footer wide"><button className="admin-btn primary" disabled={busy||!selected||!sale}><Save size={15}/> Simpan ekstensi</button></div>
   </form>
   <div className="domain-sales-catalog-list">{catalog.map(x=><div key={x.tld}><strong>.{x.tld}</strong><span>{money(x.sale_price_idr)}</span><small>{x.hostinger_currency} {x.hostinger_cost} · {x.registration_years} tahun</small><em className={x.is_active&&x.auto_registration_enabled?'enabled':'disabled'}>{x.is_active&&x.auto_registration_enabled?'Tayang & otomatis':'Nonaktif / belum otomatis'}</em></div>)}{!catalog.length&&<p className="empty-small">Belum ada ekstensi yang disimpan.</p>}</div>
  </section>
  <section className="admin-panel domain-sales-panel">
   <div className="admin-panel-head"><div><span className="admin-section-kicker">DOMAIN ORDERS</span><h2>Pesanan domain mandiri</h2><p>Hanya pembelian domain tanpa paket website. Domain bundling ditampilkan di Website Center.</p></div><span className="admin-count-pill">{orders.length} pesanan</span></div>
   <div className="domain-sales-orders">{orders.map(o=><article key={o.id} className="domain-sales-order"><div><strong>{o.domain}</strong><small>{o.order_no} · {o.buyer_name} · {o.buyer_email}</small></div><div><strong>{money(o.sale_price_idr)}</strong><small>Pembayaran: {o.payment_status}</small></div><div><span className={'domain-order-badge '+o.fulfillment_status}>{o.fulfillment_status}</span><small>{o.status}</small></div>{['pending_hostinger','unknown','failed'].includes(o.fulfillment_status)&&o.payment_status==='paid'&&<button className="admin-btn" onClick={()=>reconcile(o.id)} disabled={busy}><RotateCw size={14}/> Periksa</button>}</article>)}{!orders.length&&<p className="empty-small">Belum ada pesanan domain.</p>}</div>
  </section>
  <p className="domain-sales-disclaimer"><AlertTriangle size={15}/> Pembelian domain Hostinger menggunakan metode pembayaran default akun. Jika respons registrasi ambigu, sistem tidak mengirim pembelian kedua otomatis untuk mencegah tagihan ganda.</p>
 </div>
}
