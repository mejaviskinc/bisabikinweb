import {useState,type FormEvent} from 'react';
import {Search,CheckCircle2,AlertCircle,LoaderCircle,ArrowUpRight,ShieldCheck} from 'lucide-react';
import './domain-checker.css';

const SALES='https://kdlrobdzlxpjlkxbvzsd.supabase.co/functions/v1/bbweb-domain-sales';
const LEADS='https://kdlrobdzlxpjlkxbvzsd.supabase.co/functions/v1/bbweb-domain-check';
const money=(value:number)=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(value||0);

export default function DomainChecker(){
  const [domain,setDomain]=useState('');
  const [checked,setChecked]=useState('');
  const [product,setProduct]=useState<any>(null);
  const [status,setStatus]=useState<'idle'|'checking'|'available'|'unavailable'|'error'>('idle');
  const [message,setMessage]=useState('');
  const [sending,setSending]=useState(false);
  const [submitted,setSubmitted]=useState(false);

  async function call(endpoint:string,payload:any){
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store'});
    const data=await response.json().catch(()=>({ok:false,message:'Respons server tidak valid.'}));
    if(!response.ok||!data.ok)throw new Error(data.message||'Permintaan belum berhasil.');
    return data;
  }

  async function check(event:FormEvent){
    event.preventDefault();if(!domain.trim())return;
    setStatus('checking');setMessage('Memeriksa ketersediaan domain melalui Hostinger.');setChecked('');setProduct(null);setSubmitted(false);
    try{
      const result=await call(SALES,{action:'check',domain:domain.trim().toLowerCase()});
      setChecked(result.domain);setProduct(result.product||null);
      if(result.status==='available'){setStatus('available');setMessage(result.product?'Domain tersedia dan siap dipesan.':'Domain tersedia. Pemesanan otomatis untuk ekstensi ini belum dibuka.');}
      else{setStatus('unavailable');setMessage('Domain sudah terdaftar. Coba nama lain atau ekstensi berbeda.');}
    }catch(error:any){setStatus('error');setMessage(error?.message||'Pengecekan gagal. Coba lagi beberapa saat.');}
  }

  async function submitPurchase(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!checked||status!=='available'||!product)return;
    const formElement=event.currentTarget,form=new FormData(formElement);
    setSending(true);setMessage('Memeriksa ulang domain dan menyiapkan pembayaran DOKU.');
    const registrant={full_name:form.get('full_name'),email:form.get('email'),phone:form.get('phone'),country:form.get('country'),address:form.get('address'),city:form.get('city'),state:form.get('state'),zip:form.get('zip')};
    try{
      const result=await call(SALES,{action:'create_order',domain:checked,registrant,accepted_terms:form.get('accepted_terms')==='on'});
      setMessage('Invoice berhasil dibuat. Mengarahkan ke halaman pembayaran…');
      window.location.assign(result.redirect_url);
    }catch(error:any){setMessage(error?.message||'Pesanan belum berhasil dibuat.');setSending(false);}
  }

  async function submitLead(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!checked||status!=='available')return;
    const formElement=event.currentTarget,form=new FormData(formElement);setSending(true);setMessage('Memeriksa ulang domain dan menyimpan permintaan.');
    try{
      const result=await call(LEADS,{action:'submit_lead',domain:checked,name:form.get('name'),company:form.get('company'),phone:form.get('phone'),email:form.get('email'),request_type:form.get('request_type'),notes:form.get('notes')});
      setSubmitted(true);setStatus('idle');setChecked('');setMessage(result.message||'Permintaan berhasil dikirim. Tim kami akan menghubungi kamu.');formElement.reset();
    }catch(error:any){const text=error?.message||'Permintaan belum berhasil dikirim.';setMessage(text);if(/tidak tersedia/i.test(text)){setStatus('unavailable');setChecked('');}}
    finally{setSending(false);}
  }

  return <section className="section domain-checker" id="cek-domain" aria-labelledby="domain-checker-title">
    <div className="domain-checker-inner">
      <div className="domain-checker-copy">
        <span className="eyebrow"><i className="status-dot"/> DOMAIN SEARCH / HOSTINGER</span>
        <h2 id="domain-checker-title">Nama bisnis kamu.<br/><em>Alamat digital kamu.</em></h2>
        <p>Cari domain, lihat harga, lalu pesan langsung dari website BisaBikinWeb. Domain yang berhasil dibayar akan diproses otomatis melalui Hostinger.</p>
        <div className="domain-checker-note"><ShieldCheck size={16}/> Pembayaran diverifikasi sebelum registrasi domain diproses.</div>
      </div>
      <div className="domain-checker-panel">
        <form className="domain-checker-search" onSubmit={check}>
          <label htmlFor="domain-checker-input">Cari nama domain</label>
          <div className="domain-checker-input-row">
            <input id="domain-checker-input" value={domain} onChange={e=>setDomain(e.target.value)} placeholder="namabisnis.com" autoComplete="url" inputMode="url" required/>
            <button className="btn primary" type="submit" disabled={status==='checking'}>{status==='checking'?<LoaderCircle size={17} className="domain-spin"/>:<Search size={17}/>}Cek</button>
          </div>
          <small>Ekstensi yang dapat dibeli akan ditampilkan bersama harga setelah pengecekan.</small>
        </form>
        {message&&<div className={'domain-checker-status '+(status==='available'?'is-success':status==='unavailable'||status==='error'?'is-error':'')} role="status" aria-live="polite">
          {status==='available'?<CheckCircle2 size={18}/>:status==='unavailable'||status==='error'?<AlertCircle size={18}/>:submitted?<CheckCircle2 size={18}/>:null}<span>{message}</span>
        </div>}
        {status==='available'&&checked&&!submitted&&product&&<div className="domain-lead">
          <div className="domain-lead-domain"><span>DOMAIN TERSEDIA</span><strong>{checked}</strong></div>
          <div className="domain-price-row"><div><small>Harga registrasi {product.registration_years} tahun</small><strong>{money(Number(product.sale_price_idr))}</strong></div><span>Termasuk proses registrasi</span></div>
          <form onSubmit={submitPurchase}>
            <div className="domain-lead-fields">
              <label>Nama lengkap pemilik domain<input name="full_name" required minLength={3} maxLength={120} placeholder="Nama sesuai identitas" autoComplete="name"/></label>
              <label>Email<input name="email" type="email" required maxLength={254} placeholder="email@contoh.com" autoComplete="email"/></label>
              <label>WhatsApp<input name="phone" required minLength={8} maxLength={30} inputMode="tel" placeholder="+628xxxxxxxxxx" autoComplete="tel"/></label>
              <label>Negara (kode ISO 2 huruf)<input name="country" required minLength={2} maxLength={2} defaultValue="ID" placeholder="ID"/></label>
              <label className="domain-lead-full">Alamat lengkap<input name="address" required minLength={5} maxLength={240} placeholder="Jalan, nomor, kelurahan"/></label>
              <label>Kota<input name="city" required minLength={2} maxLength={100} placeholder="Kota"/></label>
              <label>Provinsi / negara bagian<input name="state" required minLength={2} maxLength={100} placeholder="Provinsi"/></label>
              <label>Kode pos<input name="zip" required minLength={3} maxLength={24} placeholder="Kode pos"/></label>
            </div>
            <label className="domain-terms"><input type="checkbox" name="accepted_terms" required/><span>Saya menyetujui <a href="/terms/" target="_blank" rel="noreferrer">syarat pembelian</a> dan <a href="/privacy/" target="_blank" rel="noreferrer">kebijakan privasi</a>. Data di atas digunakan untuk pendaftaran pemilik domain (WHOIS).</span></label>
            <button className="btn primary domain-submit" type="submit" disabled={sending}>{sending?<LoaderCircle size={17} className="domain-spin"/>:<>Bayar & Daftarkan Domain <ArrowUpRight size={17}/></>}{sending?'Menyiapkan…':''}</button>
          </form>
        </div>}
        {status==='available'&&checked&&!submitted&&!product&&<div className="domain-lead">
          <div className="domain-lead-domain"><span>DOMAIN TERSEDIA</span><strong>{checked}</strong></div>
          <form onSubmit={submitLead}>
            <div className="domain-lead-fields">
              <label>Nama lengkap<input name="name" required minLength={2} maxLength={120} placeholder="Nama kamu" autoComplete="name"/></label>
              <label>Nama bisnis (opsional)<input name="company" maxLength={160} placeholder="Nama bisnis / brand" autoComplete="organization"/></label>
              <label>WhatsApp<input name="phone" required minLength={8} maxLength={40} inputMode="tel" placeholder="08xxxxxxxxxx" autoComplete="tel"/></label>
              <label>Email (opsional)<input name="email" type="email" maxLength={160} placeholder="email@contoh.com" autoComplete="email"/></label>
            </div>
            <label className="domain-lead-full">Kebutuhan<select name="request_type" required defaultValue=""><option value="" disabled>Pilih kebutuhan</option><option value="Domain saja">Domain saja</option><option value="Domain + Website">Domain + Website</option></select></label>
            <label className="domain-lead-full">Catatan (opsional)<textarea name="notes" rows={3} maxLength={1200} placeholder="Ceritakan kebutuhan tambahan jika ada."/></label>
            <button className="btn primary domain-submit" type="submit" disabled={sending}>{sending?<LoaderCircle size={17} className="domain-spin"/>:<>Kirim Permintaan <ArrowUpRight size={17}/></>}{sending?'Mengirim...':''}</button>
          </form>
        </div>}
        <div className="domain-checker-foot">Harga ditetapkan BisaBikinWeb berdasarkan katalog Hostinger. Registrasi dilakukan setelah pembayaran terverifikasi. Perpanjangan domain mengikuti harga dan ketentuan periode berikutnya.</div>
      </div>
    </div>
  </section>;
}
