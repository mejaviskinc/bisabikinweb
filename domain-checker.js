(function(){
  const endpoint='https://kdlrobdzlxpjlkxbvzsd.supabase.co/functions/v1/bbweb-domain-check';
  const form=document.querySelector('#domainSearchForm');
  if(!form)return;
  const input=document.querySelector('#domainName');
  const checkButton=document.querySelector('#domainCheckButton');
  const result=document.querySelector('#domainCheckResult');
  const leadWrap=document.querySelector('#domainLeadWrap');
  const leadForm=document.querySelector('#domainLeadForm');
  const leadStatus=document.querySelector('#domainLeadStatus');
  const selectedDomain=document.querySelector('#domainSelectedValue');
  let checkedDomain='';

  function showResult(message,type){
    result.textContent=message;
    result.className='domain-result show'+(type?' '+type:'');
  }
  function setBusy(button,busy,label){
    button.disabled=busy;
    if(busy){button.dataset.originalLabel=button.textContent;button.textContent=label;}
    else{button.textContent=button.dataset.originalLabel||label;}
  }
  async function request(payload){
    const response=await fetch(endpoint,{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify(payload),
      cache:'no-store'
    });
    const data=await response.json().catch(()=>({ok:false,message:'Respons server tidak valid.'}));
    if(!response.ok||!data.ok)throw new Error(data.message||'Permintaan belum berhasil.');
    return data;
  }

  form.addEventListener('submit',async function(event){
    event.preventDefault();
    const domain=input.value.trim().toLowerCase();
    if(!domain){showResult('Masukkan nama domain terlebih dahulu.','error');input.focus();return;}
    leadWrap.classList.remove('show');
    checkedDomain='';
    setBusy(checkButton,true,'Memeriksa...');
    showResult('Sedang memeriksa ketersediaan domain melalui Hostinger.','');
    try{
      const data=await request({action:'check',domain});
      if(data.status==='available'){
        checkedDomain=data.domain;
        selectedDomain.textContent=data.domain;
        leadWrap.classList.add('show');
        showResult('Domain '+data.domain+' tersedia untuk diajukan. Isi formulir agar tim kami bisa menindaklanjuti.','success');
      }else{
        showResult('Domain '+data.domain+' sudah terdaftar. Coba nama lain atau ekstensi berbeda.','error');
      }
    }catch(error){
      showResult(error.message||'Pengecekan gagal. Coba lagi beberapa saat.','error');
    }finally{
      setBusy(checkButton,false,'Cek Domain');
    }
  });

  leadForm.addEventListener('submit',async function(event){
    event.preventDefault();
    if(!checkedDomain){showResult('Periksa domain terlebih dahulu.','error');return;}
    const data=new FormData(leadForm);
    const submit=leadForm.querySelector('button[type="submit"]');
    setBusy(submit,true,'Mengirim...');
    leadStatus.textContent='Memeriksa ulang domain dan menyimpan permintaan...';
    try{
      const resultData=await request({
        action:'submit_lead',
        domain:checkedDomain,
        name:data.get('name'),
        company:data.get('company'),
        phone:data.get('phone'),
        email:data.get('email'),
        request_type:data.get('request_type'),
        notes:data.get('notes')
      });
      leadStatus.textContent=resultData.message;
      leadForm.reset();
      leadWrap.classList.remove('show');
      showResult('Permintaan untuk '+resultData.domain+' berhasil dikirim. Tim BisaBikinWeb akan menghubungi kamu.','success');
      checkedDomain='';
    }catch(error){
      leadStatus.textContent=error.message||'Permintaan belum berhasil dikirim.';
      if(/tidak tersedia/i.test(leadStatus.textContent)){leadWrap.classList.remove('show');checkedDomain='';}
    }finally{
      setBusy(submit,false,'Kirim Permintaan');
    }
  });
})();
