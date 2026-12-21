"use strict";
const assert=require("node:assert/strict");
const { chromium }=require(process.env.CTO_BROWSER_MODULE || "playwright");
const fs=require("node:fs/promises");
const path=require("node:path");
if(!process.env.CTO_WEB_ROOT)throw new Error("Provide local candidate build");
const root=path.resolve(process.env.CTO_WEB_ROOT),origin="http://localhost:3000";
const writes=[], requests=[];
const json=(r,data,status=200)=>r.fulfill({status,contentType:"application/json",headers:{"access-control-allow-origin":"*"},body:JSON.stringify(data)});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CTO_CHROMIUM||undefined,headless:true,args:["--disable-background-networking"]});
 try {
  const context=await browser.newContext({locale:"fr-FR",serviceWorkers:"block",viewport:{width:390,height:844}});
  await context.addInitScript(()=>{localStorage.setItem("lang","fr");localStorage.setItem("darkMode","true");});
  await context.route("**/*",async r=>{
   const u=new URL(r.request().url()),p=u.pathname,m=r.request().method();
   if(u.origin===origin){
    if(p==="/api/session")return json(r,{user:{id:7,user_name:"Fixture",role:"user"},csrfToken:"fixture-only"});
    if(p==="/api/lists/getByUserId/7"){
     requests.push({p,paginate:u.searchParams.get("paginate")});
     return json(r,{results:[{id:5,title:"Mes favoris"}]});
    }
    if(p==="/api/5/content"&&m==="PUT"){writes.push(r.request().postDataJSON());return json(r,{message:"Fixture"});}
    if(p.startsWith("/api/")){requests.push({p});return json(r,{message:"Authentication required"},401);}
    if(m!=="GET")return r.abort("blockedbyclient");
    const file=path.resolve(root,/^\/(movieDetails|tvDetails)\/\d+$/.test(p)?"index.html":p.slice(1));
    if(!file.startsWith(root+path.sep))return r.abort("blockedbyclient");
    const type=file.endsWith(".js")?"application/javascript":file.endsWith(".css")?"text/css":file.endsWith(".html")?"text/html":"application/octet-stream";
    try{return r.fulfill({status:200,contentType:type,body:await fs.readFile(file)});}catch{return r.fulfill({status:404,body:"not found"});}
   }
   if(u.hostname==="api.themoviedb.org"&&m==="GET"){
    // Never log URL queries which might contain provider credentials.
    const match=p.match(/^\/3\/(movie|tv)\/(\d+)(?:\/(credits|similar|watch\/providers))?$/);
    if(!match)return json(r,{results:[]});
    const [,kind,id,suffix]=match;
    if(suffix==="watch/providers")return json(r,{results:{FR:{flatrate:[{provider_id:8,provider_name:"Netflix",logo_path:"/n.jpg"}]}}});
    if(suffix==="credits")return json(r,{cast:[{id:2,name:"Acteur fictif",character:"Rôle",known_for_department:"Acting",profile_path:null}]});
    if(suffix==="similar")return json(r,{results:[{id:99,poster_path:"/similar.jpg",backdrop_path:"/background.jpg"}]});
    return json(r,kind==="movie"?{id:+id,title:"Film fictif",original_title:"Film VO",release_date:"2021-02-03",runtime:95,poster_path:"/p.jpg",genres:[{id:18,name:"Drame"}],overview:"Synopsis"}:
     {id:+id,name:"Série fictive",original_name:"TV VO",first_air_date:"2020-05-06",episode_run_time:[40],number_of_episodes:8,number_of_seasons:1,poster_path:"/p.jpg",genres:[{id:18,name:"Drame"}]});
   }
   return r.abort("blockedbyclient");
  });
  const page=await context.newPage();
  const errors=[];page.on("pageerror",err=>errors.push(err.message));
  for(const [route,title,type] of [["/movieDetails/12","Film fictif","movie"],["/tvDetails/12","Série fictive","show"]]){
   await page.goto(origin+route);
   await page.getByRole("heading",{name:title}).waitFor();
   await page.getByRole("img",{name:"Netflix"}).waitFor();
   await page.getByRole("link",{name:"Fiche du média 99"}).waitFor();
   await page.getByRole("button",{name:"Casting"}).click();
   assert.equal(await page.getByRole("button",{name:"Casting"}).getAttribute("aria-pressed"),"true");
   await page.getByText("Acteur fictif").waitFor();
   await page.getByRole("button",{name:"Ajouter à une liste"}).click();
   await page.getByLabel("Mes favoris").check();
   await page.getByRole("button",{name:"Ajouter",exact:true}).click();
   await page.waitForFunction(()=>true);
   for(let i=0;i<30 && !writes.some(x=>x.type===type);i++)await new Promise(r=>setTimeout(r,100));
   assert.deepEqual(writes.find(w=>w.type===type),{provider_id:12,title,poster_path:"/p.jpg",type,source:"tmdb"});
  }
  assert.equal(writes.length,2);
  assert(requests.filter(r=>r.p.includes("/lists/getByUserId/")).every(r=>r.paginate==="false"));
  assert(!requests.some(r=>r.p.includes("getCountByProviderId")));
  assert.deepEqual(errors,[]);
  console.log("CTO16 MEDIA: mobile-width film/TV, country offers, cast and typed list save passed; no production traffic.");
 }finally{await browser.close();}
})().catch(err=>{console.error(err.message);process.exitCode=1;});
