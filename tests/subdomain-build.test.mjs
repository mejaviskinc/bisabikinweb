import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';

for (const kind of ['media','shop']) {
  test('build '+kind+' isolates public pages and applies the correct indexing policy',async()=>{
    const dir=await mkdtemp(join(tmpdir(),'bbweb-'+kind+'-'));
    const source=join(dir,'site-dist'),out=join(dir,'dist');
    try{
      for(const path of ['assets','brand','artikel','berita','redaksi','merch','cart','checkout','track-order','account','admin','seller','auto-artikel','portfolio']){
        await mkdir(join(source,path),{recursive:true});
        await writeFile(join(source,path,'index.html'),'<html><head><link rel="canonical" href="https://bisabikinweb.site/'+path+'/"><meta name="robots" content="index,follow"><meta name="google-adsense-account" content="ca-pub-123"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-123" crossorigin="anonymous"></script></head><body>'+path+'</body></html>');
      }
      await writeFile(join(source,'index.html'),'<html><head></head><body>home</body></html>');
      await writeFile(join(source,'assets/client.js'),'test');
      await writeFile(join(source,'CNAME'),'bisabikinweb.site');
      for(const route of ['artikel/mirror-sample','berita/mirror-sample']){
        await mkdir(join(source,route),{recursive:true});
        await writeFile(join(source,route,'index.html'),'<html><head><link rel="canonical" href="https://bisabikinweb.site/'+route+'/"><meta name="robots" content="index,follow"><meta name="googlebot" content="index,follow"></head><body>mirror sample</body></html>');
      }
      await writeFile(join(source,'sitemap.xml'),'<urlset/>');
      execFileSync(process.execPath,['scripts/build-subdomain.mjs',kind],{
        cwd:process.cwd(),env:{...process.env,BBWEB_SITE_DIST:source,BBWEB_OUTPUT_DIST:out},stdio:'pipe'
      });
      const entries=await readdir(out);
      for(const forbidden of ['admin','seller','auto-artikel','portfolio','CNAME'])assert.ok(!entries.includes(forbidden),forbidden);
      for(const needed of ['index.html','_headers','_redirects','assets','subdomain-navigation.js'])assert.ok(entries.includes(needed),needed);
      assert.match(await readFile(join(out,'robots.txt'),'utf8'),/Allow: \//);
      assert.doesNotMatch(await readFile(join(out,'robots.txt'),'utf8'),/Disallow:/);
      const rootHtml=await readFile(join(out,'index.html'),'utf8');
      if(kind==='media'){
        assert.match(rootHtml,/name="robots" content="index,follow/);
        assert.match(rootHtml,/canonical" href="https:\/\/media\.bisabikinweb\.site\//);
        assert.match(await readFile(join(out,'_headers'),'utf8'),/X-Content-Type-Options/);
        assert.doesNotMatch(await readFile(join(out,'_headers'),'utf8'),/X-Robots-Tag/);
      }else assert.match(rootHtml,/noindex,nofollow/);
      for(const route of (kind==='media'?['artikel','berita','redaksi']:['merch','cart','checkout','track-order','account'])){
        const preview=await readFile(join(out,route,'index.html'),'utf8');
        assert.doesNotMatch(preview,/google-adsense-account|adsbygoogle\.js/);
        if(kind==='media'&&['artikel','berita'].includes(route)){
          assert.match(preview,/name="robots" content="noindex,follow"/);
          assert.match(preview,/name="googlebot" content="noindex,follow"/);
          assert.doesNotMatch(preview,/<link\b[^>]*\brel=["']canonical["']/i);
        }else if(kind==='media'){
          assert.match(preview,/name="robots" content="index,follow/);
          assert.match(preview,/rel="canonical"[^>]*media\.bisabikinweb\.site/i);
        }else assert.match(preview,/noindex,nofollow/);
      }
      if(kind==='media'){
        const home=await readFile(join(out,'index.html'),'utf8');
        assert.match(home,/BisaBikinWeb Media/);
        assert.doesNotMatch(home,/http-equiv="refresh"|location\.replace/);
        const sitemap=await readFile(join(out,'sitemap.xml'),'utf8');
        assert.match(sitemap,/https:\/\/media\.bisabikinweb\.site\/redaksi\//);
        assert.doesNotMatch(sitemap,/https:\/\/media\.bisabikinweb\.site\/artikel\//);
        assert.doesNotMatch(sitemap,/https:\/\/media\.bisabikinweb\.site\/berita\//);
        assert.doesNotMatch(home,/Ideas worth|THE COLLECTION/i);
        for(const needed of ['artikel','berita','redaksi'])assert.ok(entries.includes(needed));
        for(const forbidden of ['merch','cart','checkout','track-order','account','_spa.html'])assert.ok(!entries.includes(forbidden));
        const html=await readFile(join(out,'artikel/index.html'),'utf8');
        assert.match(html,/content="noindex,follow/);
        assert.doesNotMatch(html,/rel="canonical"/i);
        assert.match(html,/subdomain-navigation.js/);
        for(const route of ['artikel/mirror-sample/index.html','berita/mirror-sample/index.html']){
          const mirror=await readFile(join(out,route),'utf8');
          assert.match(mirror,/noindex,follow/);
          assert.doesNotMatch(mirror,/rel="canonical"/i);
        }
      }else{
        assert.ok(!entries.includes('sitemap.xml'));
        for(const needed of ['merch','cart','checkout','track-order','account','_spa.html'])assert.ok(entries.includes(needed));
        for(const forbidden of ['artikel','berita','redaksi'])assert.ok(!entries.includes(forbidden));
        assert.match(await readFile(join(out,'_redirects'),'utf8'),/\/toko\/\*/);
      }
    }finally{await rm(dir,{recursive:true,force:true});}
  });
}

test('shop navigation retains storefront paths and previews remain noindex',async()=>{
  const nav=await readFile('subdomains/navigation.js','utf8');
  const storefront=await readFile('static-source/features/Storefront.tsx','utf8');
  assert.match(nav,/shop\.bisabikinweb\.site[^\n]*\/toko/);
  assert.match(storefront,/window\.location\.hostname==='shop\.bisabikinweb\.site'\?'noindex,nofollow'/);
});


test('Dens Export gets an isolated GitHub Pages deployment package',async()=>{
  execFileSync(process.execPath,['scripts/prepare-pages-subdomains.mjs','dens'],{
    cwd:process.cwd(),stdio:'pipe'
  });
  const out='pages-dens';
  const entries=await readdir(out);
  assert.ok(entries.includes('index.html'));
  assert.ok(entries.includes('CNAME'));
  assert.ok(entries.includes('.nojekyll'));
  assert.ok(!entries.includes('_headers'));
  assert.ok(!entries.includes('_redirects'));
  assert.equal((await readFile(join(out,'CNAME'),'utf8')).trim(),'densexportindonesia.bisabikinweb.site');
  const html=await readFile(join(out,'index.html'),'utf8');
  assert.ok(html.includes('<title>Dens Export Indonesia | Platform Ekspor dan Impor</title>'));
});
