import {indexNowKey} from '../static-source/lib/indexnow-key.mjs';

const origin='https://bisabikinweb.site';
const sitemapUrl=origin+'/sitemap.xml';
const keyUrl=origin+'/'+indexNowKey+'.txt';

const keyResponse=await fetch(keyUrl,{cache:'no-store'});
if(!keyResponse.ok)throw new Error('IndexNow key file is not publicly reachable: HTTP '+keyResponse.status);
const publishedKey=(await keyResponse.text()).trim();
if(publishedKey!==indexNowKey)throw new Error('Published IndexNow key file content does not match the configured key');

const sitemapResponse=await fetch(sitemapUrl,{headers:{accept:'application/xml,text/xml;q=0.9,*/*;q=0.8'},cache:'no-store'});
if(!sitemapResponse.ok)throw new Error('Sitemap fetch failed: HTTP '+sitemapResponse.status);
const xml=await sitemapResponse.text();
const blocks=xml.split('<url>').slice(1).map(part=>part.split('</url>')[0]);
const entries=blocks.map(block=>({
  url:block.split('<loc>')[1]?.split('</loc>')[0]?.trim(),
  lastmod:block.split('<lastmod>')[1]?.split('</lastmod>')[0]?.trim()||null
})).filter(entry=>entry.url);
const fullSubmission=process.env.INDEXNOW_FULL==='true';
const cutoff=Date.now()-7*24*60*60*1000;
const urls=[...new Set(entries.filter(entry=>fullSubmission||entry.url===origin+'/'||(entry.lastmod&&Date.parse(entry.lastmod)>=cutoff)).map(entry=>entry.url))];
if(!urls.length)throw new Error('No recently changed canonical URLs found in sitemap');
for(const url of urls){
  const parsed=new URL(url);
  if(parsed.protocol!=='https:'||parsed.hostname!=='bisabikinweb.site')throw new Error('Unexpected sitemap URL: '+url);
}
const payload={host:'bisabikinweb.site',key:indexNowKey,keyLocation:keyUrl,urlList:urls};
let accepted=false;
for(let attempt=1;attempt<=3;attempt++){
  const response=await fetch('https://api.indexnow.org/indexnow',{
    method:'POST',
    headers:{'content-type':'application/json; charset=utf-8'},
    body:JSON.stringify(payload)
  });
  const body=await response.text();
  if([200,202].includes(response.status)){
    console.log('IndexNow accepted '+urls.length+' sitemap URLs. HTTP '+response.status+'. '+body);
    accepted=true;
    break;
  }
  if(response.status===403&&body.includes('SiteVerificationNotCompleted')){
    if(attempt<3){
      console.warn('IndexNow key verification is still propagating; retry '+attempt+'/3 in 30 seconds.');
      await new Promise(resolve=>setTimeout(resolve,30000));
      continue;
    }
    console.warn('IndexNow key file is live, but search-engine ownership verification is still pending. The daily workflow will retry.');
    accepted=true;
    break;
  }
  throw new Error('IndexNow rejected submission: HTTP '+response.status+' '+body);
}
if(!accepted)throw new Error('IndexNow submission was not accepted or deferred');
