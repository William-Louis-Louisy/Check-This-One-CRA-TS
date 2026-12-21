"use strict";
const assert=require("node:assert/strict");
const { chromium }=require(process.env.CTO_BROWSER_MODULE || "playwright");
const fs=require("node:fs/promises");
const pathLib=require("node:path");
const fixtureRoot=process.env.CTO_WEB_ROOT ? pathLib.resolve(process.env.CTO_WEB_ROOT) : null;
if(process.env.CI && !fixtureRoot)throw new Error("CI requires local dist, not deployed web");
const staticBase="https://checkthisone.vercel.app";
const localBase="http://localhost:3000";
const providers=[
 {provider_id:2,provider_name:"Apple TV",logo_path:"/apple.png",display_priority:0,display_priorities:{FR:0}},
 {provider_id:337,provider_name:"Disney Plus",logo_path:"/disney.png",display_priority:80,display_priorities:{FR:80}},
 {provider_id:119,provider_name:"Amazon Prime Video",logo_path:"/prime.png",display_priority:90,display_priorities:{FR:90}},
 {provider_id:8,provider_name:"Netflix",logo_path:"/netflix.png",display_priority:99,display_priorities:{FR:99}},
 {provider_id:384,provider_name:"Max",logo_path:"/max.png",display_priority:99,display_priorities:{FR:99}},
 {provider_id:531,provider_name:"Paramount Plus",logo_path:"/param.png",display_priority:99,display_priorities:{FR:99}}
];
const genres=[{id:18,name:"Drama"},{id:35,name:"Comedy"},{id:80,name:"Crime"}];
const languages=[{iso_639_1:"en",english_name:"English",name:"English"},{iso_639_1:"fr",english_name:"French",name:"Français"},{iso_639_1:"ko",english_name:"Korean",name:"한국어"}];
const series=(i,page,lang)=>({id:900000+page*100+i+(lang==="en"?10000:0),name:"Série fictive "+page+"-"+i+(lang?" "+lang:""),original_name:"Test",original_language:lang||"fr",overview:"Synopsis fictif",poster_path:"/fixture.jpg",backdrop_path:null,first_air_date:new Date().getFullYear()+"-01-02",genre_ids:[18],vote_average:7.5,vote_count:10,popularity:50,adult:false,origin_country:["FR"]});
const requests=[];
const makeJSON=(r,data,status=200)=>r.fulfill({status,contentType:"application/json",headers:{"access-control-allow-origin":"*"},body:JSON.stringify(data)});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CTO_CHROMIUM||undefined,headless:true,args:["--disable-background-networking"]});
 let step="initialisation"; const errors=[];
 let page;
 try{
  const context=await browser.newContext({locale:"fr-FR",serviceWorkers:"block"});
  await context.route("**/*",async r=>{
    const u=new URL(r.request().url()),path=u.pathname;
    if(u.origin===localBase){
      if(path.startsWith("/api/"))return makeJSON(r,{message:"Authentication required"},401);
      if(r.request().method()==="GET" && (path==="/bingeBuddy"||/^(\/assets\/[\w.-]+|\/[\w.-]+\.(?:png|svg|ico|webp|json|woff2?))$/.test(path)) && path!=="/service-worker.js"){
        if(fixtureRoot){
          const relative=path==="/bingeBuddy"?"index.html":path.slice(1);
          const target=pathLib.resolve(fixtureRoot,relative);
          assert(target.startsWith(fixtureRoot+pathLib.sep));
          const mime=target.endsWith(".js")?"application/javascript":target.endsWith(".css")?"text/css":target.endsWith(".html")?"text/html":"application/octet-stream";
          try{return r.fulfill({status:200,contentType:mime,body:await fs.readFile(target)});}
          catch{return r.fulfill({status:404,body:"not found"});}
        }
        try{
          const res=await fetch(staticBase+path,{method:"GET",redirect:"error",signal:AbortSignal.timeout(15000)});
          return r.fulfill({status:res.status,contentType:res.headers.get("content-type")||undefined,body:Buffer.from(await res.arrayBuffer())});
        }catch{return r.abort("failed");}
      }
      return r.abort("blockedbyclient");
    }
    if(u.hostname==="api.themoviedb.org" && r.request().method()==="GET"){
      requests.push(path);
      if(path.endsWith("/watch/providers/tv")||path.endsWith("/watch/providers/movie")) return makeJSON(r,{results:providers});
      if(path.endsWith("/watch/providers/regions")) return makeJSON(r,{results:[{iso_3166_1:"FR",english_name:"France",native_name:"France"}]});
      if(path.endsWith("/configuration/countries")) return makeJSON(r,[{iso_3166_1:"FR",english_name:"France",native_name:"France"}]);
      if(path.endsWith("/configuration/languages")) return makeJSON(r,languages);
      if(/\/genre\/(tv|movie)\/list$/.test(path)) return makeJSON(r,{genres});
      if(path.endsWith("/discover/tv")){
        const q=u.searchParams;
        // Never retain URL credentials; save only search contract fields.
        requests.push({watch_region:q.get("watch_region"),providers:q.get("with_watch_providers"),keywords:q.get("with_keywords"),language:q.get("with_original_language"),page:q.get("page"),start:q.get("first_air_date.gte"),end:q.get("first_air_date.lte"),min:q.get("with_runtime.gte"),max:q.get("with_runtime.lte")});
        const p=Number(q.get("page")||1);
        return makeJSON(r,{page:p,results:Array.from({length:p===1?20:3},(_,i)=>series(i,p,q.get("with_original_language"))),total_pages:2,total_results:23});
      }
      return makeJSON(r,{results:[]});
    }
    return r.abort("blockedbyclient");
  });
  page=await context.newPage();page.on("pageerror",e=>errors.push(e.name));
  await page.goto(localBase+"/bingeBuddy",{waitUntil:"domcontentloaded"});
  await page.getByText(/Série|Series/).first().waitFor({timeout:15000});
  if(process.env.CTO_DEBUG==="1"){
    console.log("initial",await page.locator("body").ariaSnapshot());
  }
  const moon=page.locator('nav button svg[class*="fff6cc"]');
  if(await moon.count()===0)await page.locator("nav button:has(svg.text-primary)").click();
  await moon.waitFor({timeout:8000});
  step="choix séries";
  await page.getByRole("button",{name:"Série",exact:true}).click();
  await page.getByRole("button",{name:/Suivant|Next/i}).click();
  await page.getByRole("button",{name:"Netflix",exact:true}).waitFor();
  if(process.env.CTO_DEBUG==="1")console.log("providers",await page.locator("body").ariaSnapshot());
  step="plateformes";
  const ordered=await page.getByRole("button").allTextContents();
  const names=["Netflix","Disney Plus","Amazon Prime Video","Max","Paramount Plus","Apple TV"];
  assert.deepEqual(ordered.filter(v=>names.includes(v.trim())).map(v=>v.trim()),names);
  assert.equal(await page.getByRole("combobox").inputValue(),"FR");

  for(const name of ["Netflix","Amazon Prime Video","Disney Plus"])await page.getByRole("button",{name,exact:true}).click();
  await page.getByRole("button",{name:/Suivant|Next/i}).click();
  if(process.env.CTO_DEBUG==="1")console.log("languages",await page.locator("body").ariaSnapshot());
  await page.getByRole("button",{name:/Suivant|Next/i}).click();
  step="romance";
  await page.getByRole("button",{name:"Romance",exact:true}).click();
  await page.getByRole("button",{name:/Suivant|Next/i}).click();
  if(process.env.CTO_DEBUG==="1")console.log("years",await page.locator("body").ariaSnapshot());
  await page.getByRole("button",{name:/Suivant|Next/i}).click();
  if(process.env.CTO_DEBUG==="1")console.log("duration",await page.locator("body").ariaSnapshot());
  await page.getByRole("button",{name:/Terminer|Finish/i}).click();
  step="résultats";
  await page.getByRole("link",{name:"Série fictive 1-0",exact:true}).waitFor({timeout:15000});
  const q=requests.find(x=>typeof x==="object");
  assert(q);
  assert.equal(q.watch_region,"FR");
  assert.deepEqual(q.providers.split("|").map(Number).sort((a,b)=>a-b),[8,119,337]);
  assert(q.keywords.split("|").includes("9840"));
  assert(q.keywords.split("|").length>=15);
  assert.equal(await page.locator('a[href^="/tvDetails/"]').count(),20);
  await page.getByRole("button",{name:/Suivant|Next/i}).click();
  await page.getByRole("link",{name:"Série fictive 2-0",exact:true}).waitFor({timeout:15000});
  assert.equal(await page.locator('a[href^="/tvDetails/"]').count(),3);
  assert(requests.some(r=>typeof r==="object"&&r.page==="2"));
  step="annuler la modification";
  await page.getByRole("button",{name:"Modifier ma recherche"}).click();
  if(process.env.CTO_DEBUG==="1")console.log("edit",await page.locator("body").ariaSnapshot());
  await page.getByRole("button",{name:/^Annuler$/i}).click();
  await page.getByRole("link",{name:"Série fictive 2-0",exact:true}).waitFor();
  assert.equal(await page.locator('a[href^="/tvDetails/"]').count(),3);
  step="modification complète des critères";
  await page.getByRole("button",{name:"Modifier ma recherche"}).click();
  const crit=page.getByRole("combobox",{name:"Critère à modifier"});
  await crit.selectOption({label:"Langues originales"});
  const colorCheck=async button=>button.evaluate(el=>{
    const fg=getComputedStyle(el).color.match(/[\d.]+/g).map(Number);
    let bg;
    for(let n=el;n;n=n.parentElement){
      const c=getComputedStyle(n).backgroundColor.match(/[\d.]+/g)?.map(Number);
      if(c && (c[3]===undefined || c[3]===1)){bg=c;break;}
    }
    if(!bg)return null;
    const luminance=rgb=>rgb.slice(0,3).map(v=>v/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4).reduce((a,v,i)=>a+[.2126,.7152,.0722][i]*v,0);
    const f=luminance(fg),b=luminance(bg);
    return (Math.max(f,b)+.05)/(Math.min(f,b)+.05);
  });
  const unselected=await colorCheck(page.getByRole("button",{name:"Français",exact:true}));
  assert(unselected!==null && unselected>=4.5,"unselected language card is illegible in dark mode");

  for(const name of ["Français","Anglais"]){
    const button=page.getByRole("button",{name,exact:true});
    await button.click();
    assert.equal(await button.getAttribute("aria-pressed"),"true");
    const contrast=await colorCheck(button);
    assert(contrast!==null && contrast>=4.5,"selected language card is illegible in dark mode");
  }
  await crit.selectOption({label:"Période"});
  const year=new Date().getFullYear();
  await page.getByRole("combobox",{name:"Période",exact:true}).selectOption({label:`Cette année (${year})`});
  await crit.selectOption({label:"Durée"});
  await page.getByRole("combobox",{name:"Durée",exact:true}).selectOption({label:"Durée personnalisée"});
  if(process.env.CTO_DEBUG==="1")console.log("custom",await page.locator("body").ariaSnapshot());
  const low=page.getByRole("spinbutton",{name:"Minimum (min)"});
  const high=page.getByRole("spinbutton",{name:"Maximum (min)"});
  await low.fill("25");
  await high.fill("65");
  const min="25",max="65";
  const mark=requests.length;
  await page.getByRole("button",{name:"Appliquer les filtres"}).click();
  await page.getByRole("link",{name:/^Série fictive 1-0 (fr|en)$/}).first().waitFor({timeout:15000});
  const filtered=requests.slice(mark).filter(x=>typeof x==="object");
  assert(filtered.length>=2);
  assert.deepEqual([...new Set(filtered.map(x=>x.language))].sort(),["en","fr"]);
  for(const req of filtered){
    assert.equal(req.start,`${year}-01-01`);
    assert.equal(req.end,`${year}-12-31`);
    assert.equal(req.min,min);
    assert.equal(req.max,max);
  }
  assert.deepEqual(errors,[]);
  console.log("CTO11 BINGEBUDDY: provider order and OR, broad Romance, pagination, cancel, languages, current year duration range and dark-mode language contrast verified.");
 }catch(e){console.error("Step:",step,e.message,"Paths:",JSON.stringify(requests));if(process.env.CTO_DEBUG==="1"&&page)console.log(await page.locator("body").ariaSnapshot().catch(()=>"(unavailable)"));process.exitCode=1;}
 finally{await browser.close();}
})();
