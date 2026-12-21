"use strict";
const assert=require("node:assert/strict");
const http=require("node:http");
const { chromium }=require(process.env.CTO_BROWSER_MODULE || "playwright");
const fs=require("node:fs/promises");
const path=require("node:path");
const {once}=require("node:events");
const config=require("../vercel.json");
const seo=require("../src/seo/routes.json");
if(!process.env.CTO_WEB_ROOT)throw new Error("Provide local candidate build");
const root=path.resolve(process.env.CTO_WEB_ROOT);
const requests=[];
let sessionVersion=1;
function match(pattern,p) {
 if(pattern.endsWith("/:path*")){const base=pattern.slice(0,-7);return p===base||p.startsWith(base+"/");}
 return pattern===p;
}
const mime={".html":"text/html; charset=utf-8",".js":"application/javascript",".css":"text/css",".json":"application/json",".xml":"application/xml",".png":"image/png",".ico":"image/x-icon",".txt":"text/plain; charset=utf-8",".jpg":"image/jpeg"};
const server=http.createServer(async(req,res)=>{
 const parsed=new URL(req.url,"http://127.0.0.1"),p=parsed.pathname;
 for(const rule of config.headers||[])if(match(rule.source,p))for(const h of rule.headers)res.setHeader(h.key,h.value);
 if(/^\/api(?:\/|$)/i.test(p)){
  requests.push({method:req.method,path:p});
  res.setHeader("Content-Type","application/json");
  res.setHeader("Cache-Control","private, no-store");
  if(req.method==="POST"){res.end(JSON.stringify({message:"fixture POST"}));return;}
  if(p==="/api/session"){res.end(JSON.stringify({user:{id:42,user_name:"Fixture"+sessionVersion,email:"fixture@example.test",role:"user"},csrfToken:"fixture-only"}));return;}
  if(p.endsWith("/notifications/unseen")){res.end('{"notifications":[]}');return;}
  if(p.includes("/lists/")){res.end("[]");return;}
  res.statusCode=404;res.end('{"message":"fixture not found"}');return;
 }
 if(req.method!=="GET"){res.statusCode=405;res.end();return;}
 // Model source file precedence and ordered Vercel rewrites locally. No external targets.
 let file=path.resolve(root,p==="/"?"index.html":p.slice(1));
 if(!file.startsWith(root+path.sep)){res.statusCode=400;res.end();return;}
 try{if(!(await fs.stat(file)).isFile())throw new Error("Not file");}
 catch{
  const rewrite=config.rewrites.find(r=>match(r.source,p));
  if(!rewrite||!rewrite.destination.startsWith("/")){res.statusCode=404;res.end();return;}
  file=path.resolve(root,rewrite.destination.slice(1));
 }
 try{const content=await fs.readFile(file);res.setHeader("Content-Type",mime[path.extname(file)]||"application/octet-stream");res.end(content);}
 catch{res.statusCode=404;res.end("not found");}
});
(async()=>{
 server.listen(0,"127.0.0.1");await once(server,"listening");
 const origin="http://127.0.0.1:"+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CTO_CHROMIUM||undefined,headless:true,args:["--disable-background-networking"]});
 try {
  // Check real HTTP HTML before any JS executes, not just DOM metadata.
  for(const route of seo.publicRoutes){
   const r=await fetch(origin+route.path);assert.equal(r.status,200);
   const html=await r.text();
   assert(html.includes('name="robots" content="index,follow"'));
   assert(html.includes('rel="canonical" href="'+seo.origin+route.path+'"'));
   assert(html.includes("<title>"+route.fr.title+"</title>"));
   assert(html.includes('rel="manifest" href="/manifest.json"'));
  }
  for(const p of ["/login","/signup","/forgottenPassword","/reset-password/fixture-only-token","/adminDashboard","/userProfile","/userLists","/listEdition/1","/listDetails/1","/movieDetails/12","/missing"]){
   const r=await fetch(origin+p);const html=await r.text();
   assert(html.includes('name="robots" content="noindex,follow"'));
   assert(!html.includes('rel="canonical"'));
   assert(!html.includes("fixture-only-token"));
   if(p.startsWith("/reset-password"))assert.equal(r.headers.get("referrer-policy"),"no-referrer");
  }
  const sitemap=await (await fetch(origin+"/sitemap.xml")).text();
  assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]),seo.publicRoutes.map(r=>seo.origin+r.path));
  assert((await (await fetch(origin+"/robots.txt")).text()).includes("Sitemap: "+seo.origin+"/sitemap.xml"));
  const manifest=await (await fetch(origin+"/manifest.json")).json();
  assert.equal(manifest.id,"/");assert.equal(manifest.start_url,"/");assert.equal(manifest.scope,"/");assert.equal(manifest.display,"standalone");
  for(const icon of manifest.icons){
   const response=await fetch(origin+icon.src);assert.equal(response.status,200);
   const blob=Buffer.from(await response.arrayBuffer());
   assert.equal(blob.toString("hex",0,8),"89504e470d0a1a0a");
   assert.equal(blob.readUInt32BE(16)+"x"+blob.readUInt32BE(20),icon.sizes);
   if(icon.purpose==="maskable")assert.equal(blob[25],2,"maskable must be opaque RGB");
  }
  const context=await browser.newContext({locale:"fr-FR",viewport:{width:390,height:844},serviceWorkers:"allow"});
  await context.addInitScript(()=>{localStorage.setItem("lang","fr");localStorage.setItem("darkMode","false");});
  // Worker only fetches same-origin navigations; all external browser requests are blocked.
  await context.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort("blockedbyclient"));
  const page=await context.newPage();
  const errors=[];page.on("pageerror",err=>errors.push(err.message));
  await page.goto(origin+"/bingeBuddy");
  await page.getByRole("button",{name:"Série",exact:true}).waitFor();
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
  assert.equal(await page.title(),seo.publicRoutes.find(r=>r.path==="/bingeBuddy").fr.title);
  const cdp=await context.newCDPSession(page);
  const browserManifest=await cdp.send("Page.getAppManifest");
  assert.equal(browserManifest.errors.filter(e=>e.critical).length,0);
  assert.equal(JSON.parse(browserManifest.data).name,"Check This One");
  await cdp.detach();
  // Real client navigation: the document remains alive while metadata changes.
  await page.evaluate(()=>window.__ctoNavigationFixture="same-document");
  await page.getByRole("link",{name:"Accueil CTO",exact:true}).click();
  await page.waitForFunction(title=>document.title===title,seo.publicRoutes[0].fr.title);
  await page.getByRole("link",{name:"Binge Buddy",exact:true}).click();
  await page.waitForFunction(title=>document.title===title,seo.publicRoutes.find(r=>r.path==="/bingeBuddy").fr.title);
  assert.equal(await page.evaluate(()=>window.__ctoNavigationFixture),"same-document");
  assert.deepEqual(await page.evaluate(()=>caches.keys()),[]);
  assert.equal(await page.evaluate(async()=>{const r=await fetch("/api/session");return (await r.json()).user.user_name;}),"Fixture1");
  sessionVersion=2;
  assert.equal(await page.evaluate(async()=>{const r=await fetch("/api/session");return (await r.json()).user.user_name;}),"Fixture2");
  const countBefore=requests.filter(r=>r.path==="/api/session").length;
  // Actual worker navigation must not cache authentication or POSTs.
  await page.evaluate(()=>fetch("/api/fixture",{method:"POST"}));
  assert.equal(requests.filter(r=>r.method==="POST").length,1);
  await context.setOffline(true);
  assert.equal(await page.evaluate(()=>fetch("/api/session").then(()=>false,()=>true)),true);
  assert.equal(await page.evaluate(()=>fetch("/api/fixture",{method:"POST"}).then(()=>false,()=>true)),true);
  assert.equal(requests.filter(r=>r.method==="POST").length,1);
  assert.equal(requests.filter(r=>r.path==="/api/session").length,countBefore);
  let response=await page.goto(origin+"/userProfile");
  assert.equal(response.status(),503);
  assert.equal(await response.headerValue("cache-control"),"no-store");
  await page.getByRole("heading",{name:"CTO est hors connexion"}).waitFor();
  assert(!(await page.locator("body").innerText()).includes("Fixture"));
  assert.deepEqual(await page.evaluate(()=>caches.keys()),[]);
  await context.setOffline(false);
  await page.goto(origin+"/bingeBuddy");
  await page.getByRole("button",{name:"Série",exact:true}).waitFor();
  // Direct non-indexable route retains noindex after React mounts.
  await page.goto(origin+"/login");
  await page.locator("#password").waitFor();
  assert.equal(await page.locator('meta[name=robots]').getAttribute("content"),"noindex,follow");
  assert.equal(await page.locator('link[rel=canonical]').count(),0);
  assert.deepEqual(errors,[]);
  await context.close();
  console.log("CTO20: 9 raw public heads/canonical/sitemap, private fallback noindex, manifest 3 icons, real worker offline 503, no CacheStorage, fresh authenticated API and no offline replay.");
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(err=>{console.error(err.message);server.close();process.exitCode=1;});
