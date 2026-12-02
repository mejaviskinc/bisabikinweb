import {indexNowKey} from '../static-source/lib/indexnow-key.mjs';

const origin='https://bisabikinweb.site';
const sitemapUrl=origin+'/sitemap.xml';
const sitemapResponse=await fetch(sitemapUrl,{headers:{accept:'application/xml,text/xml;q=0.9,*/*;q=0.8'}});
if(!sitemapResponse.ok)throw new Error('Sitemap fetch failed: HTTP '+sitemapResponse.status);
const xml=await sitemapResponse.text();
const blocks=[...xml.matchAll(/<url>([\\s\\S]*?)<\\/url>/g)].map(match=>match[1]);
const urls=[...new Set(blocks.map(block=>block.match(/<loc>([^<]+)<\\/loc>/)?.[1]?.trim()).filter(Boolean))];
if(!urls.length)throw new Error('No canonical URLs found in sitemap');
for(const url of urls){
  const parsed=new URL(url);
  if(parsed.protocol!=='https:'||parsed.hostname!=='bisabikinweb.site')throw new Error('Unexpected sitemap URL: '+url);
}
const payload={host:'bisabikinweb.site',key:indexNowKey,keyLocation:origin+'/'+indexNowKey+'.txt',urlList:urls};
const response=await fetch('https://api.indexnow.org/indexnow',{
  method:'POST',
  headers:{'content-type':'application/json; charset=utf-8'},
  body:JSON.stringify(payload)
});
const body=await response.text();
if(![200,202].includes(response.status))throw new Error('IndexNow rejected submission: HTTP '+response.status+' '+body);
console.log('IndexNow accepted '+urls.length+' sitemap URLs. HTTP '+response.status+'. '+body);
