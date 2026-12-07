import {useState,type FormEvent} from 'react';
import {Search,CheckCircle2,AlertCircle,LoaderCircle,ArrowUpRight} from 'lucide-react';
import './domain-checker.css';

const ENDPOINT='https://kdlrobdzlxpjlkxbvzsd.supabase.co/functions/v1/bbweb-domain-check';

export default function DomainChecker(){
  const [domain,setDomain]=useState('');
  const [checked,setChecked]=useState('');
  const [status,setStatus]=useState<'idle'|'checking'|'available'|'unavailable'|'error'>('idle');
  const [message,setMessage]=useState('');
  const [sending,setSending]=useState(false);
  const [submitted,setSubmitted]=useState(false);

  async function call(payload:any){
    const response=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store'});
    const data=await response.json().catch(()=>({ok:false,message:'Respons server tidak valid.'}));
    if(!response.ok||!data.ok)throw new Error(data.message||'Permintaan belum berhasil.');
    return data;
  }

  async function check(event:FormEvent){
    event.preventDefault();
    if(!domain.trim())return;
    setStatus('checking');setMessage('Sedang memeriksa ketersediaan melalui Hostinger.');setChecked('');setSubmitted(false);
    try{
      const result=await call({action:'check',domain:domain.trim().toLowerCase()});
      setChecked(result.domain);
      if(result.status==='available'){setStatus('available');setMessage('Domain tersedia. Isi data kontak untuk mengajukan permintaan.');}
      else{setStatus('unavailable');setMessage('Domain sudah terdaftar. Coba nama lain atau ekstensi berbeda.');}
    }catch(error:any){setStatus('error');setMessage(error?.message||'Pengecekan gagal. Coba lagi beberapa saat.');}
  }

  async function submitLead(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!checked||status!=='available')return;
    const formElement=event.currentTarget;
    const form=new FormData(formElement);
    setSending(true);setMessage('Memeriksa ulang domain dan menyimpan permintaan.');
    try{
      const result=await call({
        action:'submit_lead',domain:checked,
        name:form.get('name'),company:form.get('company'),phone:form.get('phone'),
        email:form.get('email'),request_type:form.get('request_type'),notes:form.get('notes')
      });
      setSubmitted(true);setStatus('idle');setChecked('');
      setMessage(result.message||'Permintaan berhasil dikirim. Tim kami akan menghubungi kamu.');
      formElement.reset();
    }catch(error:any){
      const text=error?.message||'Permintaan belum berhasil dikirim.';
      setMessage(text);
      if(/tidak tersedia/i.test(text)){setStatus('unavailable');setChecked('');}
    }finally{setSending(false);}
  }

  return <section className="section domain-checker" id="cek-domain" aria-labelledby="domain-checker-title">
    <div className="domain-checker-inner">
      <div className="domain-checker-copy">
        <span className="eyebrow"><i className="status-dot"/> DOMAIN CHECKER / HOSTINGER</span>
        <h2 id="domain-checker-title">Nama bisnis kamu.<br/><em>Alamat digital kamu.</em></h2>
        <p>Cek ketersediaan domain sebelum mulai membangun website. Kalau tersedia, kirim permintaan dan tim kami akan bantu proses selanjutnya.</p>
        <div className="domain-checker-note"><CheckCircle2 size={16}/> Pengecekan dilakukan langsung melalui Hostinger.</div>
      </div>
      <div className="domain-checker-panel">
        <form className="domain-checker-search" onSubmit={check}>
          <label htmlFor="domain-checker-input">Cari nama domain</label>
          <div className="domain-checker-input-row">
            <input id="domain-checker-input" value={domain} onChange={e=>setDomain(e.target.value)} placeholder="namabisnis.com" autoComplete="url" inputMode="url" required/>
            <button className="btn primary" type="submit" disabled={status==='checking'}>{status==='checking'?<LoaderCircle size={17} className="domain-spin"/>:<Search size={17}/>}Cek</button>
          </div>
          <small>Didukung: .com, .id, .co.id, .net, .org, .site, .online, .store, .web.id</small>
        </form>
        {message&&<div className={'domain-checker-status '+(status==='available'?'is-success':status==='unavailable'||status==='error'?'is-error':'')} role="status" aria-live="polite">
          {status==='available'?<CheckCircle2 size={18}/>:status==='unavailable'||status==='error'?<AlertCircle size={18}/>:submitted?<CheckCircle2 size={18}/>:null}
          <span>{message}</span>
        </div>}
        {status==='available'&&checked&&!submitted&&<div className="domain-lead">
          <div className="domain-lead-domain"><span>DOMAIN TERSEDIA</span><strong>{checked}</strong></div>
          <form onSubmit={submitLead}>
            <div className="domain-lead-fields">
              <label>Nama lengkap<input name="name" required minLength={2} maxLength={120} placeholder="Nama kamu" autoComplete="name"/></label>
              <label>Nama bisnis (opsional)<input name="company" maxLength={160} placeholder="Nama bisnis / brand" autoComplete="organization"/></label>
              <label>WhatsApp<input name="phone" required minLength={8} maxLength={40} inputMode="tel" placeholder="08xxxxxxxxxx" autoComplete="tel"/></label>
              <label>Email (opsional)<input name="email" type="email" maxLength={160} placeholder="email@contoh.com" autoComplete="email"/></label>
            </div>
            <label className="domain-lead-full">Kebutuhan
              <select name="request_type" required defaultValue="">
                <option value="" disabled>Pilih kebutuhan</option>
                <option value="Domain saja">Domain saja</option>
                <option value="Domain + Website">Domain + Website</option>
              </select>
            </label>
            <label className="domain-lead-full">Catatan (opsional)<textarea name="notes" rows={3} maxLength={1200} placeholder="Ceritakan kebutuhan tambahan jika ada."/></label>
            <button className="btn primary domain-submit" type="submit" disabled={sending}>{sending?<LoaderCircle size={17} className="domain-spin"/>:<>Kirim Permintaan <ArrowUpRight size={17}/></>}{sending?'Mengirim...':''}</button>
          </form>
        </div>}
        <div className="domain-checker-foot">Ketersediaan akan diperiksa ulang saat permintaan dikirim. Domain belum otomatis dibeli atau didaftarkan.</div>
      </div>
    </div>
  </section>;
}
