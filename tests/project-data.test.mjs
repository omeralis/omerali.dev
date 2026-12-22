import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import ts from "typescript";
const nodeRequire = createRequire(import.meta.url);
const root = fileURLToPath(new URL("../", import.meta.url));
const loaded=new Map();
function load(file){file=path.resolve(file);if(loaded.has(file))return loaded.get(file);const result={};loaded.set(file,result);const source=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;const localRequire=id=>id==='server-only'?{}:id==='react'?{cache:fn=>fn}:id.startsWith('@/')?load(path.join(root,id.slice(2)+'.ts')):id.startsWith('.')?load(path.resolve(path.dirname(file),id+'.ts')):nodeRequire(id);vm.runInNewContext(source,{exports:result,require:localRequire,process,URL,URLSearchParams,AbortSignal,fetch:(...args)=>global.fetch(...args),Intl,Date,Set,console},{filename:file});return result;}
const parser=load(path.join(root,'lib/cms/project-parser.ts'));
const api=load(path.join(root,'lib/cms/projects.ts'));
const project=(overrides={})=>({documentId:'sample-document',title:'Fixture only',slug:'fixture-only',locale:'en',publishedAt:'2026-01-01T00:00:00Z',projectType:'Enterprise',technologies:[],...overrides});
const response=(data)=>({data,meta:{pagination:{page:1,pageSize:12,pageCount:data.length?1:0,total:data.length}}});
test('reject drafts, mismatched locales and malformed CMS responses',()=>{assert.throws(()=>parser.parseProject(project({publishedAt:null}),'en'));assert.throws(()=>parser.parseProject(project({locale:'ar'}),'en'));assert.throws(()=>parser.parseProjectPage({data:null,meta:{pagination:{}}},'en'));assert.throws(()=>parser.parseProject(project({slug:'../admin'}),'en'));assert.equal(parser.parseProjectPage(response([]),'en').projects.length,0);});
test('safe links and media discard unsafe protocols and unknown origins',()=>{const parsed=parser.parseProject(project({demoUrl:'javascript:alert(1)',repositoryUrl:'https://github.com/example/public',coverImage:{url:'file:///private.png'},gallery:[{url:'https://private.example/image.png'}],description:[{type:'paragraph',children:[{type:'link',url:'javascript:alert(1)',children:[{type:'text',text:'link'}]}]}]}),'en');assert.equal(parsed.demoUrl,undefined);assert.equal(parsed.coverImage,undefined);assert.equal(parsed.gallery.length,0);assert.equal(parsed.description[0].children[0].url,undefined);assert.equal(parsed.repositoryUrl,'https://github.com/example/public');});
test('nonlocalized technology names and linked published translations survive parsing',()=>{const parsed=parser.parseProject(project({technologies:[{documentId:'angular',name:'Angular',slug:'angular'}],localizations:[{locale:'ar',slug:'fixture-only',publishedAt:'2026-01-01'}, {locale:'ar',slug:'draft',publishedAt:null}]}),'en');assert.equal(parsed.technologies[0].name,'Angular');assert.equal(parsed.localizations.length,1);});
test('queries enforce published status, locale, stable sorting and server-only auth',async()=>{const original=global.fetch,token=process.env.STRAPI_API_TOKEN;process.env.STRAPI_API_TOKEN='unit-test-token';let observed;global.fetch=async(url,options)=>{observed={url,options};return{ok:true,json:async()=>response([project()])};};try{const result=await api.queryProjects('en',{status:'draft',locale:'ar'});assert.equal(result.ok,true);assert.equal(observed.url.searchParams.get('status'),'published');assert.equal(observed.url.searchParams.get('locale'),'en');assert.equal(observed.url.searchParams.get('sort[1]'),'documentId:asc');assert.equal(observed.options.headers.Authorization,'Bearer unit-test-token');assert.equal(observed.options.redirect,'error');}finally{global.fetch=original;if(token===undefined)delete process.env.STRAPI_API_TOKEN;else process.env.STRAPI_API_TOKEN=token;}});
test('outages and invalid responses become safe unavailable results',async()=>{const original=global.fetch;try{global.fetch=async()=>{throw new Error('sensitive failure');};assert.equal((await api.queryProjects('en')).ok,false);global.fetch=async()=>({ok:true,json:async()=>({data:'invalid'})});assert.equal((await api.queryProjects('en')).ok,false);assert.equal((await api.getProject('en','../secret')).value,null);}finally{global.fetch=original;}});
test('Strapi 5 translations are resolved by documentId and actual published slug, without legacy population',async()=>{
 const original=global.fetch;const requests=[];global.fetch=async(url,options)=>{requests.push({url,options});const locale=url.searchParams.get('locale');return{ok:true,json:async()=>response([project({locale,slug:locale==='ar'?'arabic-project':'english-project'})])};};try{const result=await api.getProject('en','english-project');assert.equal(result.ok,true);assert.equal(result.value.localizations[0].slug,'arabic-project');assert.equal(requests[1].url.searchParams.get('filters[documentId][$eq]'),'sample-document');assert.ok(requests.every(({url})=>![...url.searchParams.keys()].some(key=>key.includes('localizations'))));assert.ok(requests.every(({options})=>options.next.revalidate===300&&options.next.tags.includes('projects')));}finally{global.fetch=original;}
});
test('missing published translations do not invent alternate routes',async()=>{
 const original=global.fetch;global.fetch=async url=>({ok:true,json:async()=>response(url.searchParams.get('locale')==='en'?[project()]:[])});try{const result=await api.getProject('en','fixture-only');assert.equal(result.ok,true);assert.equal(result.value.localizations.length,0);}finally{global.fetch=original;}
});
test('sitemap pairs published locales by documentId, including distinct localized slugs',async()=>{
 const original=global.fetch;global.fetch=async url=>{const locale=url.searchParams.get('locale');return{ok:true,json:async()=>response([project({locale,slug:locale==='ar'?'arabic-project':'english-project'})])};};try{const sitemap=load(path.join(root,'app/sitemap.ts')).default;const entries=await sitemap();assert.equal(entries.length,6);const detail=entries.find(e=>e.url.endsWith('/en/projects/english-project'));assert.ok(detail.alternates.languages.ar.endsWith('/ar/projects/arabic-project'));}finally{global.fetch=original;}
});
test('real production Strapi 5 publishes every project in both languages', {skip:process.env.TEST_LIVE_CMS!=='1'},async()=>{
 for(const locale of ['en','ar']){const result=await api.getProjectList(locale);assert.equal(result.ok,true);assert.equal(result.value.projects.map(p=>p.slug).join(','),'barahak,linklibrary,etimad,wisal,grc-platform');for(const project of result.value.projects)assert.equal((await api.getProject(locale,project.slug)).value.localizations.length,1);}
});
test('projects come only from the CMS',async()=>{
 const original=global.fetch;const sizes=[];global.fetch=async url=>{sizes.push(url.searchParams.get('pagination[pageSize]'));return{ok:true,json:async()=>response([])};};
 try{
  assert.equal((await api.getFeaturedProjects('en')).value.projects.length,0);
  assert.equal((await api.getProjectList('en')).value.projects.length,0);
  assert.equal((await api.getProject('en','barahak')).value,null);
  assert.equal(sizes[0],'6');
  global.fetch=async()=>{throw new Error('down');};assert.equal((await api.getFeaturedProjects('en')).ok,false);
 }finally{global.fetch=original;}
});
