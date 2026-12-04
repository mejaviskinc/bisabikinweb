export const count=(v)=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
const dateFmt=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'});
const day=(d)=>{const p=Object.fromEntries(dateFmt.formatToParts(d).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day};
export function category(id){return /news/.test(id)?'Berita':/quote|-q\d+-/.test(id)?'Quotes':/carousel/.test(id)?'Carousel':/reel/.test(id)?'Reels':'Lainnya'}
export function auditState(entries,now=new Date()){
 if(!entries||typeof entries!=='object'||Array.isArray(entries))throw Error('State tidak valid');
 const days=Object.fromEntries(Array.from({length:7},(_,i)=>[day(new Date(now.getTime()-(6-i)*86400000)),0]));const formats={};let unknown=0;
 for(const [id,r] of Object.entries(entries)){if(r?.status!=='published')continue;const ts=r.published_at||r.claimed_at;if(typeof ts!=='string'||!/(Z|[+-]\d\d:\d\d)$/.test(ts)){unknown++;continue}const d=new Date(ts);if(!Number.isFinite(+d)){unknown++;continue}const k=day(d);if(d>now||!Object.hasOwn(days,k))continue;days[k]++;const f=category(id);formats[f]=(formats[f]||0)+1}
 const today=days[day(now)];return {days,formats,today,week:Object.values(days).reduce((a,b)=>a+b,0),remaining:Math.max(0,5-today),unknown};
}
export function reviewDraft({headline='',caption='',topic='',kind='education',rights=false,original=false}){
 const h=headline.trim(),c=caption.trim(),t=topic.trim().toLowerCase(),tags=c.match(/#[\p{L}\p{N}_]+/gu)||[];
 const checks=[['Headline jelas dan terbaca (12–85 karakter)',h.length>=12&&h.length<=85],['Caption 30–2200 karakter',c.length>=30&&c.length<=2200],['Keyword ada secara natural di headline atau caption',!!t&&(h+' '+c).toLowerCase().includes(t)],['Ada CTA atau pertanyaan relevan',/\?|\b(simpan|bagikan|cek|baca|pelajari|lihat|komentar|diskusikan)\b/i.test(c)],['Hashtag tidak berlebihan (maks. 5)',tags.length<=5],['Orisinalitas diperiksa',original],['Hak penggunaan & fakta diperiksa',rights]];
 if(kind==='news')checks.push(['Caption mencantumkan tautan sumber',/https:\/\/[^\s]+/i.test(c)]);
 return {score:Math.round(100*checks.filter(x=>x[1]).length/checks.length),checks,reviewReady:rights&&original&&!!h&&!!c&&(kind!=='news'||/https:\/\/[^\s]+/i.test(c))};
}
export function headlines(topic,kind){const t=topic.trim().slice(0,100);if(!t)return [];const templates=kind==='news'?['Apa yang perlu diketahui tentang ','Mengapa perkembangan ini penting: ']:kind==='portfolio'?['Di balik proses: ','Apa yang berubah setelah ']:kind==='relatable'?['Kalau kamu pernah mengalami ini: ','Realita di balik ']:kind==='promotion'?['Pertimbangkan ini sebelum memilih ','Cara mengevaluasi ']:['Panduan praktis: ','Yang perlu kamu ketahui tentang '];return templates.map(x=>x+t)}
