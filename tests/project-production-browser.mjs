import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { pathToFileURL } from "node:url";
const modulePath=process.env.PLAYWRIGHT_MODULE_PATH;
const {chromium}=modulePath?await import(pathToFileURL(`${modulePath}/index.mjs`).href):await import('playwright');
const origin=process.env.BROWSER_ORIGIN||'http://127.0.0.1:3017';
const api=process.env.STRAPI_API_URL||'https://api.omerali.dev';
await fs.mkdir('test-results',{recursive:true});
const browser=await chromium.launch({headless:true,channel:'msedge'});
const page=await browser.newPage();
const slugs=['barahak','linklibrary','etimad','wisal','grc-platform'];
const retired=['cyber-imtithal','investor-vendor-portal'];
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
const results=[];
try{
 for(const locale of ['en','ar']){
  const response=await fetch(`${api}/api/projects?locale=${locale}&populate=*&sort=displayOrder:asc`);
  assert.equal(response.status,200);
  const {data}=await response.json();
  assert.equal(data.map(p=>p.slug).join(','),slugs.join(','));
  const total=data.length,ofType=type=>data.filter(p=>p.projectType===type).length;
  for(const width of [360,768,1280,1600]){
   await page.setViewportSize({width,height:1000});
   assert.equal((await page.goto(`${origin}/${locale}`,{waitUntil:'domcontentloaded'})).status(),200);
   await page.locator('#projects .project-preview').first().waitFor();
   assert.equal(await page.locator('html').getAttribute('dir'),locale==='ar'?'rtl':'ltr');
   assert.equal(await page.locator('html').getAttribute('lang'),locale);
   assert.equal(await page.locator('#projects .project-preview').count(),Math.min(6,data.filter(p=>p.featured).length));
   assert.equal(await page.locator('#projects .project-art img').count(),4);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   if(width===360||width===1280)await page.locator('#projects').screenshot({path:`test-results/${locale}-featured-${width}.png`});
   assert.equal((await page.goto(`${origin}/${locale}/projects`,{waitUntil:'domcontentloaded'})).status(),200);
   await page.locator('.project-preview').first().waitFor();
   assert.equal(await page.locator('.project-preview').count(),total);
   for(const slug of slugs)assert.ok(await page.locator(`.project-preview a[href="/${locale}/projects/${slug}"]`).count());
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   results.push({locale,width,listing:total});
  }
  for(const slug of slugs){
   await page.setViewportSize({width:360,height:1000});
   assert.equal((await page.goto(`${origin}/${locale}/projects/${slug}`,{waitUntil:'domcontentloaded'})).status(),200);
   await page.locator('.case-heading h1').waitFor();
   assert.ok(await page.locator('.case-features li').count()>=6);
   assert.equal(await page.locator('.case-cover').count(),slug==='grc-platform'?0:1);
   assert.equal(await page.locator('.case-links').count(),slug==='grc-platform'?0:1);
   assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),`${process.env.SITE_URL||origin}/${locale}/projects/${slug}`);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   const other=locale==='en'?'ar':'en';
   assert.ok((await page.locator(`link[rel="alternate"][hreflang="${other}"]`).getAttribute('href')).endsWith(`/${other}/projects/${slug}`));
   await page.locator(`.header-controls a[hreflang="${other}"]`).click();
   await page.waitForURL(`**/${other}/projects/${slug}`);
  }
  {const moved=await fetch(`${origin}/${locale}/projects/cyber-imtithal`,{redirect:'manual'});assert.equal(moved.status,308);assert.ok(moved.headers.get('location').endsWith(`/${locale}/projects/grc-platform`));}
  assert.equal((await fetch(`${origin}/${locale}/projects/investor-vendor-portal`)).status,404);
  assert.equal((await page.goto(`${origin}/${locale}/projects/missing-project`,{waitUntil:'domcontentloaded'})).status(),404);
  await page.goto(`${origin}/${locale}/projects?type=Enterprise`,{waitUntil:'domcontentloaded'});
  await page.locator('.project-preview').first().waitFor();
  assert.equal(await page.locator('.project-preview').count(),ofType('Enterprise'));
  await page.goto(`${origin}/${locale}/projects?type=Business`,{waitUntil:'domcontentloaded'});
  await page.locator('.project-preview').first().waitFor();
  assert.equal(await page.locator('.project-preview').count(),ofType('Business'));
  await page.goto(`${origin}/${locale}`,{waitUntil:'domcontentloaded'});
  await page.locator('.theme-toggle').waitFor();
  const setTheme=async theme=>{for(let i=0;i<20&&await page.locator('html').getAttribute('data-theme')!==theme;i++){await page.locator('.theme-toggle').click();await page.waitForTimeout(150);}};
  await setTheme('dark');
  assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
  await setTheme('light');
  assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
 }
 const sitemapResponse=await fetch(`${origin}/sitemap.xml`);assert.equal(sitemapResponse.status,200);
 const sitemap=await sitemapResponse.text();
 for(const locale of ['en','ar']){for(const slug of slugs)assert.ok(sitemap.includes(`/${locale}/projects/${slug}<`));for(const slug of retired)assert.ok(!sitemap.includes(`/${locale}/projects/${slug}<`));}
 const unauthorized=await fetch(`${origin}/api/revalidate`,{method:'POST',body:'{}'});assert.ok([401,503].includes(unauthorized.status));
 assert.equal(errors.length,0,errors.join('\n'));
 const report={origin,results,detailPages:slugs.length*2,sitemap:true,metadata:true,languageSwitching:true,consoleErrors:errors.length};
 await fs.writeFile('test-results/browser-verification.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser.close();}
