import { access, cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve, relative, sep } from 'node:path';

const kind = process.argv[2];
if (!['media','shop'].includes(kind)) throw new Error('Gunakan: node scripts/build-subdomain.mjs media|shop');
const root = process.cwd();
const source = resolve(root,process.env.BBWEB_SITE_DIST||'site-dist');
const target = resolve(root,process.env.BBWEB_OUTPUT_DIST||kind+'-dist');
const local = join(root,'subdomains',kind);
if (source === target || target === local) throw new Error('Output harus terpisah dari folder sumber.');
await access(join(source,'index.html'));
await rm(target,{recursive:true,force:true});
await mkdir(target,{recursive:true});

async function copyFromBuild(entry,required=true){
  const from=join(source,entry);
  try{await access(from);}
  catch{if(required)throw new Error('Build belum memuat: '+entry);return;}
  await cp(from,join(target,entry),{recursive:true});
}
for(const entry of ['assets','brand','favicon.ico','favicon.svg','apple-touch-icon.png','og.svg']){
  await copyFromBuild(entry,entry==='assets');
}
if(kind==='media'){
  for(const entry of ['artikel','berita','redaksi'])await copyFromBuild(entry);
  await writeFile(join(target,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: https://media.bisabikinweb.site/sitemap.xml\n');
}else{
  for(const entry of ['merch','cart','checkout','track-order','account'])await copyFromBuild(entry);
  await copyFromBuild('index.html');
  await cp(join(source,'index.html'),join(target,'_spa.html'));
  await writeFile(join(target,'robots.txt'),'User-agent: *\nAllow: /\n');
}
for(const entry of ['index.html','404.html','_headers','_redirects']){
  await cp(join(local,entry),join(target,entry));
}
for(const forbidden of ['CNAME','sitemap.xml','news-sitemap.xml','admin','seller','auto-artikel']){
  const contents=await readdir(target);
  if(contents.includes(forbidden))throw new Error('Output subdomain memiliki file terlarang: '+forbidden);
}
async function walkHtml(directory){
  const found=[];
  for(const entry of await readdir(directory,{withFileTypes:true})){
    const file=join(directory,entry.name);
    if(entry.isDirectory())found.push(...await walkHtml(file));
    else if(entry.isFile()&&entry.name.endsWith('.html'))found.push(file);
  }
  return found;
}
await cp(join(root,'subdomains/navigation.js'),join(target,'subdomain-navigation.js'));
async function prepareHtml(directory){
  for(const entry of await readdir(directory,{withFileTypes:true})){
    const file=join(directory,entry.name);
    if(entry.isDirectory()){await prepareHtml(file);continue;}
    if(!entry.isFile()||!entry.name.endsWith('.html'))continue;
    let html=await readFile(file,'utf8');
    const relativePath=relative(target,file).split(sep).join('/');
    // Media currently copies main-site pages; these are mirrors, not original MediaWeb stories.
    const mediaMirrorPage=kind==='media'&&/^(?:artikel|berita)\//.test(relativePath);
    if(kind==='shop'){
      html=html.replace(/<meta\s+name="robots"[^>]*>/gi,'');
      html=html.replace(/<meta\s+name="googlebot"[^>]*>/gi,'');
      html=html.replace(/<head([^>]*)>/i,'<head$1><meta name="robots" content="noindex,nofollow"><meta name="googlebot" content="noindex,nofollow">');
    }
    if(mediaMirrorPage){
      html=html.replace(/<meta\s+name="robots"[^>]*>/gi,'');
      html=html.replace(/<meta\s+name="googlebot"[^>]*>/gi,'');
      html=html.replace(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/gi,'');
      html=html.replace(/<head([^>]*)>/i,'<head$1><meta name="robots" content="noindex,follow"><meta name="googlebot" content="noindex,follow">');
    }
    html=html.replace(/<meta\b(?=[^>]*\bname=["']google-adsense-account["'])[^>]*>/gi,'');
    html=html.replace(/<script\b(?=[^>]*\bsrc=["']https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js(?:\?[^"']*)?["'])[^>]*>\s*<\/script>/gi,'');
    if(mediaMirrorPage){
      const routePath=relativePath.endsWith('/index.html')?'/'+relativePath.slice(0,-'index.html'.length):'/'+relativePath.replace(/\.html$/,'');
      const publicUrl='https://media.bisabikinweb.site'+routePath;
      html=html.replace(/<meta\b(?=[^>]*\bproperty=["']og:url["'])[^>]*>/gi,`<meta property="og:url" content="${publicUrl}">`);
    }else{
      html=html.replace(/(<link\b(?=[^>]*\brel=["']canonical["'])[^>]*\bhref=["'])https:\/\/bisabikinweb\.site([^"']*)(["'][^>]*>)/i,'$1https://media.bisabikinweb.site$2$3');
      html=html.replace(/(<meta\b(?=[^>]*\bproperty=["']og:url["'])[^>]*\bcontent=["'])https:\/\/bisabikinweb\.site([^"']*)(["'][^>]*>)/i,'$1https://media.bisabikinweb.site$2$3');
    }
    html=html.replace(/<\/body>/i,'<script src="/subdomain-navigation.js" defer></script></body>');
    await writeFile(file,html);
  }
}
await prepareHtml(target);
if(kind==='media'){
  const htmlFiles=await walkHtml(target);
  const urls=[];
  for(const file of htmlFiles){
    const html=await readFile(file,'utf8');
    if(/<meta\b[^>]*\bname=["'](?:robots|googlebot)["'][^>]*\bcontent=["'][^"']*noindex/i.test(html))continue;
    const rel=relative(target,file).split(sep).join('/');
    const path=rel==='index.html'?'/' : rel.endsWith('/index.html')?'/'+rel.slice(0,-'index.html'.length):'/'+rel.replace(/\.html$/,'');
    urls.push('  <url><loc>https://media.bisabikinweb.site'+path+'</loc></url>');
  }
  const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.join('\n')+'\n</urlset>\n';
  await writeFile(join(target,'sitemap.xml'),sitemap);
}
console.log('Subdomain '+kind+' -> '+target);
