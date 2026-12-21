"use strict";
const assert=require("node:assert/strict");
const { chromium }=require(process.env.CTO_BROWSER_MODULE || "playwright");
const fs=require("node:fs/promises");
const path=require("node:path");
const zlib=require("node:zlib");
if(!process.env.CTO_WEB_ROOT)throw new Error("Provide local candidate build");
const origin="http://localhost:3000";
const json=(r,data,status=200)=>r.fulfill({status,contentType:"application/json",headers:{"access-control-allow-origin":"*"},body:JSON.stringify(data)});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CTO_CHROMIUM||undefined,headless:true,args:["--disable-background-networking"]});
 try {
  async function setup(root){
   const context=await browser.newContext({locale:"fr-FR",serviceWorkers:"block",viewport:{width:390,height:844}});
   root=path.resolve(root);
   const js=new Map(),search=[],lists=[];
   await context.addInitScript(()=>{localStorage.setItem("lang","fr");localStorage.setItem("darkMode","true");});
   await context.route("**/*",async r=>{
    const u=new URL(r.request().url()),p=u.pathname,m=r.request().method();
    if(u.origin===origin){
     if(p==="/api/session")return json(r,{message:"Authentication required"},401);
     if(p==="/api/lists/getAllListsFiltered/"&&m==="POST"){
      lists.push({page:u.searchParams.get("page"),title:u.searchParams.get("title"),body:r.request().postDataJSON()});
      return json(r,{lists:[],totalPages:u.searchParams.has("title")?1:3});
     }
     if(p.startsWith("/api/"))return json(r,{message:"Authentication required"},401);
     if(m!=="GET")return r.abort("blockedbyclient");
     const file=path.resolve(root,p.startsWith("/assets/")?p.slice(1):"index.html");
     if(!file.startsWith(root+path.sep))return r.abort("blockedbyclient");
     const type=file.endsWith(".js")?"application/javascript":file.endsWith(".css")?"text/css":file.endsWith(".html")?"text/html":"application/octet-stream";
     try{
      const data=await fs.readFile(file);
      if(file.endsWith(".js"))js.set(p,{raw:data.length,gzip:zlib.gzipSync(data).length});
      return r.fulfill({status:200,contentType:type,body:data});
     }catch{return r.fulfill({status:404,body:"not found"});}
    }
    if(u.hostname==="api.themoviedb.org"&&m==="GET"&&/^\/3\/search\/(movie|tv)$/.test(p)){
     const q=u.searchParams.get("query"),page=Number(u.searchParams.get("page"));
     search.push({q,page,p});
     const title=q==="a"?"Départ":q;
     return json(r,{results:[{id:page,title:title+" "+page,name:title+" "+page,poster_path:null}],total_pages:3});
    }
    return r.abort("blockedbyclient");
   });
   const page=await context.newPage(),errors=[];
   page.on("pageerror",err=>errors.push(err.message));
   return {page,context,js,search,lists,errors};
  }
  async function measureLogin(root){
   const f=await setup(root);
   await f.page.goto(origin+"/login");
   await f.page.locator('input[type="password"]').waitFor();
   await f.page.waitForTimeout(300);
   const stats=[...f.js.values()].reduce((a,v)=>({raw:a.raw+v.raw,gzip:a.gzip+v.gzip}),{raw:0,gzip:0});
   assert.deepEqual(f.errors,[]);
   assert(![...f.js.keys()].some(n=>/AdminDashboard|YoutubeSearch|BingeBuddy|uploader-/.test(n)));
   await f.context.close();
   return stats;
  }
  const candidate=await measureLogin(process.env.CTO_WEB_ROOT);
  if(process.env.CTO_BASELINE_WEB_ROOT){
    const baseline=await measureLogin(process.env.CTO_BASELINE_WEB_ROOT);
    assert(candidate.raw<baseline.raw*.8);
    console.log("LOGIN JS bytes baseline/candidate",JSON.stringify({baseline,candidate}));
  } else console.log("LOGIN JS bytes",JSON.stringify(candidate));
  for (const [route,p] of [["/moviesSearch","/3/search/movie"],["/showsSearch","/3/search/tv"]]){
    const f=await setup(process.env.CTO_WEB_ROOT);
    await f.page.goto(origin+route);
    await f.page.getByText("Départ 1",{exact:true}).waitFor();
    await f.page.locator("#search").pressSequentially("Avatar",{delay:30});
    await f.page.getByText("Avatar 1",{exact:true}).waitFor();
    assert.deepEqual(f.search,[{q:"a",page:1,p},{q:"Avatar",page:1,p}]);
    await f.page.getByRole("button",{name:"Suivant",exact:true}).click();
    await f.page.getByText("Avatar 2",{exact:true}).waitFor();
    await f.page.getByRole("button",{name:"Précédent",exact:true}).click();
    await f.page.getByText("Avatar 1",{exact:true}).waitFor();
    assert.equal(f.search.length,3);
    await f.page.locator("#search").fill("Film & série");
    await f.page.getByText("Film & série 1",{exact:true}).waitFor();
    assert.equal(f.search.at(-1).q,"Film & série");
    assert.equal(f.search.at(-1).page,1);
    assert.deepEqual(f.errors,[]);
    await f.context.close();
  }
  const f=await setup(process.env.CTO_WEB_ROOT);
  await f.page.goto(origin+"/browseLists");
  await f.page.locator("#search").waitFor();
  await f.page.getByRole("button",{name:"Suivant",exact:true}).click();
  for(let i=0;i<30 && f.lists.length<2;i++)await f.page.waitForTimeout(50);
  assert.equal(f.lists.at(-1).page,"2");
  for(const title of ["A","A&","A&B","A&B ","A&B é","A&B ét","A&B été"]){await f.page.locator("#search").fill(title);await f.page.waitForTimeout(30);}
  for(let i=0;i<30 && f.lists.length<3;i++)await f.page.waitForTimeout(50);
  await f.page.waitForTimeout(350);
  assert.equal(f.lists.length,3);
  assert.deepEqual(f.lists.at(-1),{page:"1",title:"A&B été",body:{}});
  assert.deepEqual(f.errors,[]);
  await f.context.close();
  const failed=await setup(process.env.CTO_WEB_ROOT);
  await failed.context.route("**/assets/MoviesSearch-*.js",r=>r.abort("failed"));
  await failed.page.goto(origin+"/moviesSearch");
  await failed.page.getByRole("alert").getByText("Impossible de charger cette page.").waitFor();
  await failed.page.getByRole("button",{name:"Recharger la page"}).waitFor();
  await failed.context.close();
  console.log("CTO17: film/TV 6 keystrokes→1 request, back page→0; list query escaped, page reset, chunk-load recovery, all network intercepted.");
 }finally{await browser.close();}
})().catch(err=>{console.error(err.message);process.exitCode=1;});
