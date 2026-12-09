import {useEffect,useState,type FormEvent} from 'react';
import {Search,CheckCircle2,AlertCircle,LoaderCircle,ArrowUpRight,ShieldCheck} from 'lucide-react';
import './domain-checker.css';

const SALES='https://kdlrobdzlxpjlkxbvzsd.supabase.co/functions/v1/bbweb-domain-sales';
const money=(value:number)=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(value||0);

export default function DomainChecker(){
  const [domain,setDomain]=useState('');
  const [checked,setChecked]=useState('');
  const [product,setProduct]=useState<any>(null);
  const [status,setStatus]=useState<'idle'|'checking'|'available'|'unavailable'|'error'>('idle');
  const [message,setMessage]=useState('');
  const [catalog,setCatalog]=useState<any[]>([]);
  const [catalogError,setCatalogError]=useState('');

  useEffect(()=>{
    let active=true;
    fetch(SALES,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'catalog'}),cache:'no-store'})
      .then(async response=>{const data=await response.json();if(!response.ok||!data.ok)throw new Error(data.message||'Katalog domain belum tersedia.');return Array.isArray(data.catalog)?data.catalog:[]})
      .then(rows=>{if(active)setCatalog(rows)})
      .catch(error=>{if(active)setCatalogError(error?.message||'Harga domain belum dapat dimuat.')});
    return()=>{active=false};
  },[]);

  function chooseExtension(tld:string){
    const clean=domain.trim().toLowerCase().replace(/^https?:\/\//,'').split('.')[0].replace(/[^a-z0-9-]/g,'')||'namabisnis';
    setDomain(clean+'.'+tld);setStatus('idle');setChecked('');setProduct(null);setMessage('');
  }

  async function check(event:FormEvent){
    event.preventDefault();if(!domain.trim())return;
    setStatus('checking');setMessage('Memeriksa ketersediaan dan harga domain.');setChecked('');setProduct(null);
    try{
      const response=await fetch(SALES,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'check',domain:domain.trim().toLowerCase()}),cache:'no-store'});
      const result=await response.json().catch(()=>({ok:false,message:'Respons server tidak valid.'}));
      if(!response.ok||!result.ok)throw new Error(result.message||'Pengecekan domain belum berhasil.');
      setChecked(result.domain);setProduct(result.product||null);
      if(result.status==='available'){setStatus('available');setMessage(result.product?'Domain tersedia. Harga registrasi ditampilkan di bawah.':'Domain tersedia, tetapi harga otomatis untuk ekstensi ini belum tersedia.');}
      else{setStatus('unavailable');setMessage('Domain sudah terdaftar. Coba nama lain atau ekstensi berbeda.');}
    }catch(error:any){setStatus('error');setMessage(error?.message||'Pengecekan gagal. Coba lagi beberapa saat.');}
  }

  const checkoutUrl=checked?'/pesan-website/?mulai=domain&domain='+encodeURIComponent(checked):'/pesan-website/?mulai=domain';

  return <section className="section domain-checker domain-checker-page" id="cek-domain" aria-labelledby="domain-checker-title">
    <div className="domain-checker-inner">
      <div className="domain-checker-copy">
        <span className="eyebrow"><i className="status-dot"/> PENCARIAN DOMAIN</span>
        <h1 id="domain-checker-title">Temukan domain.<br/><em>Bangun website.</em></h1>
        <p>Cari nama domain bisnis, bandingkan harga ekstensi yang tersedia, lalu periksa ketersediaannya. Harga katalog diperbarui dari integrasi Hostinger dan dapat berubah mengikuti penyedia.</p>
        <div className="domain-checker-note"><ShieldCheck size={16}/> Harga domain ditampilkan terpisah dan ditambahkan ke total paket website.</div>
      </div>
      <div className="domain-checker-panel">
        <form className="domain-checker-search" onSubmit={check}>
          <label htmlFor="domain-checker-input">Cari nama domain</label>
          <div className="domain-checker-input-row">
            <input id="domain-checker-input" value={domain} onChange={e=>{setDomain(e.target.value);setStatus('idle');setChecked('');setProduct(null);setMessage('')}} placeholder="namabisnis.com" autoComplete="url" inputMode="url" required/>
            <button className="btn primary" type="submit" disabled={status==='checking'}>{status==='checking'?<LoaderCircle size={17} className="domain-spin"/>:<Search size={17}/>}Cek domain</button>
          </div>
          <small>Ketersediaan dan harga mengikuti katalog domain yang tersedia untuk BisaBikinWeb.</small>
        </form>
        {catalog.length>0&&<div className="domain-extension-picker"><div className="domain-extension-heading"><strong>Pilihan ekstensi dan harga domain</strong><small>Pilih ekstensi untuk mengisi kolom pencarian.</small></div><div className="domain-extension-grid">{catalog.map(item=><button type="button" key={item.tld} className={'domain-extension-option '+(domain.toLowerCase().endsWith('.'+item.tld)?'selected':'')} onClick={()=>chooseExtension(item.tld)}><span>.{item.tld}</span><strong>{money(Number(item.sale_price_idr))}</strong><small>{Number(item.registration_years)||1} tahun</small><em>{item.auto_registration_enabled?'Siap dibeli otomatis':'Perlu konfirmasi admin'}</em></button>)}</div><p>Harga registrasi awal. Masa berlaku berbeda menurut ekstensi. Harga perpanjangan dapat berbeda.</p></div>}
        {catalogError&&<p className="domain-catalog-error" role="status">{catalogError}</p>}
        {message&&<div className={'domain-checker-status '+(status==='available'?'is-success':status==='unavailable'||status==='error'?'is-error':'')} role="status" aria-live="polite">
          {status==='available'?<CheckCircle2 size={18}/>:status==='unavailable'||status==='error'?<AlertCircle size={18}/>:null}<span>{message}</span>
        </div>}
        {status==='available'&&checked&&<div className="domain-lead">
          <div className="domain-lead-domain"><span>DOMAIN TERSEDIA</span><strong>{checked}</strong></div>
          {product?<>
            <div className="domain-price-row"><div><small>Harga registrasi {product.registration_years} tahun</small><strong>{money(Number(product.sale_price_idr))}</strong></div><span>Biaya domain, di luar paket website</span></div>
            <p className="domain-bundle-note">Pilih paket website, template, dan lengkapi data bisnis. Harga domain ini akan otomatis ditambahkan ke total checkout.</p>
            {product.auto_registration_enabled?<a className="btn primary domain-submit" href={checkoutUrl}>Lanjut pilih website + domain <ArrowUpRight size={17}/></a>:<a className="btn domain-submit" href="/kontak/">Konsultasikan pemesanan domain <ArrowUpRight size={17}/></a>}
            {!product.auto_registration_enabled&&<p className="domain-bundle-note">Harga registrasi tersedia. Pembelian otomatis untuk ekstensi ini belum diaktifkan.</p>}
          </>:<>
            <p className="domain-bundle-note">Domain ini terdeteksi tersedia, tetapi harga atau registrasi otomatisnya belum didukung. Coba ekstensi lain yang memiliki harga tampil.</p>
            <a className="btn domain-submit" href="/kontak/">Konsultasikan domain ini <ArrowUpRight size={17}/></a>
          </>}
        </div>}
        <div className="domain-checker-foot">Pembayaran website dan domain dilakukan dalam satu transaksi. Registrasi domain diproses setelah pembayaran terverifikasi. Harga perpanjangan dapat berbeda dari harga registrasi awal.</div>
      </div>
    </div>
  </section>;
}
