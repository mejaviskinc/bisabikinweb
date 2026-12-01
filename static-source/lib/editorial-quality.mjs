// AdSense readiness is a conservative publication gate, not a guarantee of approval.
// Keep thin drafts readable by URL, but out of search indexes and advertising until expanded.
// Human review of accuracy, originality, image rights and sources is still required.
import {isNewsArticle} from './news.mjs';

const plain=value=>String(value??'').replace(/<[^>]*>/g,' ').replace(/^\s{0,3}#{1,6}\s+/gm,' ').replace(/\s+/g,' ').trim();
const wordCount=value=>(plain(value).match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)||[]).length;
const https=value=>/^https:\/\//i.test(String(value??'').trim());
const commercialReuseLicense=value=>{
  const license=String(value??'').trim();
  if(!license||/\bnon[- ]?commercial\b|\bcc\s*by(?:-sa)?-nc\b|\bno commercial use\b/i.test(license))return false;
  return /\bcc0(?:\s*1\.0)?\b|\bpublic domain\b|\bcc\s*by(?:-sa)?\s*[1-4](?:\.0)?\b/i.test(license)
    ||/written permission|izin tertulis|commercial use permitted|licensed for commercial use|commercial reuse permitted|izin penggunaan komersial/i.test(license);
};


const OWNER_APPROVED_AI_NEWS_IDS = new Set([
  // Owner explicitly approved generic photorealistic, disclosed AI illustrations on 2026-12-01
  // after commercial reuse permission for event photos could not be verified.
  'bimtek-k3l-kemendag-surabaya-206-peserta-2026',
  'bi-kemendag-mou-umkm-ekspor-2031-2026'
]);
const AI_NEWS_DISCLOSURE = 'Ilustrasi AI — bukan dokumentasi peristiwa';


const isOwnerApprovedAiNewsVisual=article=>{
  if(!OWNER_APPROVED_AI_NEWS_IDS.has(String(article?.id??'')))return false;
  const image=String(article?.image||article?.cover_image_url||'').trim();
  const source=String(article?.image_source_url??'').trim();
  const alt=String(article?.image_alt??'').trim();
  const caption=String(article?.image_caption??'').trim();
  const credit=String(article?.image_credit??'').trim();
  const license=String(article?.image_license??'').trim();
  return image.startsWith('https://bisabikinweb.site/editorial-covers/')
    &&source===image
    &&alt.includes(AI_NEWS_DISCLOSURE)
    &&caption.startsWith(AI_NEWS_DISCLOSURE)
    &&credit.includes(AI_NEWS_DISCLOSURE)
    &&/OpenAI Image Generation/i.test(credit)
    &&license.includes(AI_NEWS_DISCLOSURE)
    &&/ilustrasi ai orisinal/i.test(license)
    &&/bukan foto pihak ketiga/i.test(license);
};

const isDisallowedNewsVisual=value=>{
  const text=String(value??'').toLocaleLowerCase('id-ID');
  const pattern=/\b(?:foto\s+(?:arsip|ilustrasi|stok)|stock\s+photo)\b/g;
  for(const match of text.matchAll(pattern)){
    const prefix=text.slice(Math.max(0,match.index-40),match.index);
    if(/(?:bukan|tidak|not|no)\s+(?:(?:merupakan|adalah|a|an)\s+)?$/i.test(prefix))continue;
    return true;
  }
  return false;
};

export function assessEditorialQuality(article,now=Date.now()){
  const issues=[];
  const body=Array.isArray(article?.body)?article.body:typeof article?.body==='string'?article.body.split(/\n\s*\n/):[];
  // Count distinct substantive prose, not repeated paragraphs, headings or image/source credits.
  const prose=body.flatMap(block=>String(block??'').split(/\r?\n/))
    .filter(line=>!/^\s*#{1,6}\s+/.test(line))
    .map(plain).filter(text=>text&&!/^(?:sumber|referensi|keterangan gambar|image credit|foto)\b/i.test(text));
  const distinct=[...new Map(prose.map(text=>[text.toLocaleLowerCase('id-ID'),text])).values()];
  const paragraphs=distinct.filter(text=>text.length>=80);
  const bodyWords=wordCount(distinct.join(' '));
  if(!plain(article?.title))issues.push('judul kosong');
  if(plain(article?.summary).length<55)issues.push('ringkasan belum cukup informatif');
  if(bodyWords<180)issues.push('teks utama terlalu singkat untuk peninjauan otomatis');
  if(paragraphs.length<3)issues.push('penjelasan utama belum memiliki tiga paragraf substantif');
  if(isNewsArticle(article)){
    const sources=Array.isArray(article?.source_urls)?article.source_urls:[];
    if(!sources.some(url=>https(String(url)))&&!body.some(line=>/https?:\/\//i.test(String(line)))){
      issues.push('sumber berita belum dicantumkan');
    }
  }
  if(article?.published_at){
    const published=Date.parse(article.published_at);
    if(Number.isFinite(published)&&published>now)issues.push('tanggal publikasi masih di masa depan');
  }
  return {indexReady:issues.length===0,issues,bodyWords,paragraphs:paragraphs.length};
}

// News may remain readable while excluded from search until visual rights and editor review pass.
// AI illustrations never count as event evidence; only the two exact owner-approved IDs below can
// pass with full disclosure and a same-origin, repository-backed cover.
export function assessEditorialIndexReadiness(article,now=Date.now()){
  const quality=assessEditorialQuality(article,now);
  const issues=[...quality.issues];
  let visualReady=true;
  if(isNewsArticle(article)){
    const image=article?.image||article?.cover_image_url;
    const caption=String(article?.image_caption??'').trim();
    const alt=String(article?.image_alt??'').trim();
    const credit=String(article?.image_credit??'').trim();
    const license=String(article?.image_license??'').trim();
    const source=article?.image_source_url;
    const checked=Date.parse(article?.editorial_checked_at||'');
    const ownerApprovedAiNews=isOwnerApprovedAiNewsVisual(article);
    if(!https(image))issues.push('foto berita belum memiliki URL HTTPS');
    if(!https(source))issues.push('URL sumber visual berita belum dicatat');
    if(!alt)issues.push('alt foto berita belum diisi');
    if(!caption)issues.push('caption foto berita belum diisi');
    if(!credit)issues.push('kredit foto berita belum diisi');
    if(!commercialReuseLicense(license)&&!ownerApprovedAiNews)issues.push('lisensi/izin penggunaan komersial foto berita belum terverifikasi');
    if(!Number.isFinite(checked))issues.push('pemeriksaan visual editor belum dicatat');
    if(/ilustrasi\s+ai/i.test([caption,alt,credit].join(' '))&&!ownerApprovedAiNews)issues.push('ilustrasi AI tidak dapat menggantikan foto jurnalistik berita');
    if(isDisallowedNewsVisual([caption,alt].join(' ')))issues.push('foto arsip/ilustrasi konteks bukan dokumentasi peristiwa berita');
    visualReady=issues.length===quality.issues.length;
  }
  return {...quality,visualReady,indexReady:issues.length===0,issues};
}
