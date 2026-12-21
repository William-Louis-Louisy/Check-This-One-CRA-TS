"use strict";
const assert=require("node:assert/strict");
const { chromium }=require(process.env.CTO_BROWSER_MODULE || "playwright");
const fs=require("node:fs/promises");
const path=require("node:path");
if(!process.env.CTO_WEB_ROOT)throw new Error("Provide local candidate build");
const origin="http://localhost:3000",root=path.resolve(process.env.CTO_WEB_ROOT);
const baseline=process.env.CTO_A11Y_BASELINE==="1";
const json=(r,data,status=200)=>r.fulfill({status,contentType:"application/json",headers:{"access-control-allow-origin":"*"},body:JSON.stringify(data)});
const pixel=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRuwAAAAASUVORK5CYII=","base64");
const providers=[{provider_id:8,provider_name:"Netflix",logo_path:"/fixture.png",display_priority:1}];
const result={id:1,name:"Série fictive",original_name:"Série fictive",original_language:"fr",poster_path:"/fixture.jpg",first_air_date:"2020-01-01"};
const audit=[];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CTO_CHROMIUM||undefined,headless:true,args:["--disable-background-networking"]});
 try {
  for(const dark of [false,true]){
   const context=await browser.newContext({locale:"fr-FR",serviceWorkers:"block",viewport:{width:390,height:844},reducedMotion:"reduce"});
   await context.addInitScript(value=>{localStorage.setItem("lang","fr");localStorage.setItem("darkMode",JSON.stringify(value));},dark);
   let loginRequests=0;
   await context.route("**/*",async r=>{
    const u=new URL(r.request().url()),p=u.pathname,m=r.request().method();
    if(u.origin===origin){
     if(p==="/api/session")return json(r,{message:"Authentication required"},401);
     if(p==="/api/login"&&m==="POST"){loginRequests++;return json(r,{message:"Fixture"},401);}
     if(p.startsWith("/api/"))return json(r,{message:"Authentication required"},401);
     if(m!=="GET")return r.abort("blockedbyclient");
     const file=path.resolve(root,p.startsWith("/assets/")?p.slice(1):"index.html");
     if(!file.startsWith(root+path.sep))return r.abort("blockedbyclient");
     const type=file.endsWith(".js")?"application/javascript":file.endsWith(".css")?"text/css":file.endsWith(".html")?"text/html":"application/octet-stream";
     try{return r.fulfill({status:200,contentType:type,body:await fs.readFile(file)});}catch{return r.fulfill({status:404,body:"not found"});}
    }
    if(u.hostname==="api.themoviedb.org"&&m==="GET"){
     if(p.endsWith("/watch/providers/tv"))return json(r,{results:providers});
     if(p.endsWith("/genre/tv/list"))return json(r,{genres:[{id:18,name:"Drame"}]});
     if(p.endsWith("/discover/tv"))return json(r,{page:1,total_pages:2,total_results:2,results:[result]});
     return json(r,{results:[]});
    }
    if(u.hostname==="image.tmdb.org"||u.hostname==="ucarecdn.com")return r.fulfill({status:200,contentType:"image/png",body:pixel});
    return r.abort("blockedbyclient");
   });
   const page=await context.newPage(),errors=[];
   page.on("pageerror",err=>errors.push(err.message));
   const contrast=locator=>locator.evaluate(el=>{
    const color=s=>s.match(/[\d.]+/g)?.map(Number);
    const fg=color(getComputedStyle(el).color);
    let bg;
    for(let n=el;n;n=n.parentElement){const c=color(getComputedStyle(n).backgroundColor);if(c&&(c[3]===undefined||c[3]===1)){bg=c;break;}}
    const lum=rgb=>rgb.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+[.2126,.7152,.0722][i]*v,0);
    if(!fg||!bg)return null;
    const f=lum(fg),b=lum(bg);return (Math.max(f,b)+.05)/(Math.min(f,b)+.05);
   });
   const noOverflow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"Horizontal mobile overflow");
   const stats={theme:dark?"dark":"light"};
   await page.goto(origin+"/bingeBuddy");
   const series=page.getByRole("button",{name:"Série",exact:true});
   await series.waitFor();
   stats.htmlLang=await page.locator("html").getAttribute("lang");
   stats.mainCount=await page.getByRole("main").count();
   if(!baseline)assert.equal(await page.locator("#floating-bot").first().evaluate(e=>getComputedStyle(e).animationName),"none");
   if(!baseline){
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(()=>document.activeElement?.textContent?.trim()),"Aller au contenu principal");
    await page.keyboard.press("Enter");
    assert.equal(await page.evaluate(()=>document.activeElement?.id),"cto-main");
    await page.route("https://image.tmdb.org/t/p/w500/fixture.jpg",r=>r.abort("failed"));
   }
   await series.focus();
   await page.keyboard.press("Space");
   assert.equal(await series.getAttribute("aria-pressed"),"true");
   await page.waitForTimeout(100);
   stats.selectedContrast=await contrast(series);
   stats.selectedBorder=await series.evaluate(e=>getComputedStyle(e).boxShadow);
   // Locate the actual step heading by its known DOM region if translation changes.
   stats.headingContrast=await contrast(page.locator("h4, h2").first());
   await noOverflow();
   const next=page.getByRole("button",{name:"Suivant",exact:true});
   await next.focus();
   stats.nextFocus=await next.evaluate(e=>({style:getComputedStyle(e).outlineStyle,width:getComputedStyle(e).outlineWidth}));
   await page.keyboard.press("Enter");
   await page.getByRole("button",{name:"Netflix",exact:true}).waitFor();
   stats.focusAfterNext=await page.evaluate(()=>({tag:document.activeElement?.tagName,text:document.activeElement?.textContent?.trim().slice(0,75)}));
   await noOverflow();
   await page.getByRole("button",{name:"Netflix",exact:true}).focus();await page.keyboard.press("Space");
   assert.equal(await page.getByRole("button",{name:"Netflix",exact:true}).getAttribute("aria-pressed"),"true");
   await next.click();
   await page.getByRole("button",{name:"Français",exact:true}).waitFor();
   await page.getByRole("button",{name:"Français",exact:true}).focus();await page.keyboard.press("Space");
   assert.equal(await page.getByRole("button",{name:"Français",exact:true}).getAttribute("aria-pressed"),"true");
   await noOverflow();
   await next.click();
   await page.getByRole("button",{name:"Romance",exact:true}).focus();await page.keyboard.press("Space");
   await next.click();
   await noOverflow();
   await next.click();
   await noOverflow();
   await page.getByRole("button",{name:"Terminer",exact:true}).focus();await page.keyboard.press("Enter");
   await page.getByRole("link",{name:"Série fictive",exact:true}).waitFor();
   stats.resultFocus=await page.evaluate(()=>document.activeElement?.tagName);
   if(!baseline)await page.waitForFunction(()=>document.querySelector('a[href="/tvDetails/1"] img')?.getAttribute("src")?.startsWith("/assets/poster-"));
   const menu=page.getByRole("button",{name:/Ouvrir.*menu/i}).first();
   await menu.click();
   const toggle=page.locator('nav [role="switch"]:visible');
   stats.switchName=await toggle.getAttribute("aria-label");
   const theme=page.locator('nav button:visible').filter({has:page.locator("svg.text-primary, svg[class*='fff6cc']")}).last();
   stats.themeName=await theme.getAttribute("aria-label");
   await page.setViewportSize({width:390,height:420});
   await page.waitForTimeout(150);
   stats.menuScroll=await toggle.evaluate(e=>{for(let n=e.parentElement;n;n=n.parentElement){if(["auto","scroll"].includes(getComputedStyle(n).overflowY)&&n.scrollHeight>n.clientHeight)return true;}return false;});
   if(!baseline){
    assert.equal(stats.htmlLang,"fr");assert.equal(stats.mainCount,1);
    assert(stats.selectedContrast>=4.5);assert(stats.headingContrast>=4.5);
    assert(stats.selectedBorder.includes("2px inset") && !stats.selectedBorder.includes("rgba(0, 0, 0, 0)"));
    assert.notEqual(stats.nextFocus.style,"none");
    assert.equal(stats.focusAfterNext.tag,"H2");assert.equal(stats.resultFocus,"H2");
    assert(stats.switchName);assert(stats.themeName);assert(stats.menuScroll);
    await theme.focus();await page.keyboard.press("Space");
    await page.waitForFunction(value=>document.documentElement.dataset.ctoTheme===(value?"light":"dark"),dark);
    assert.equal(await theme.getAttribute("aria-pressed"),String(!dark));
    await theme.focus();await page.keyboard.press("Space");
    await page.waitForFunction(value=>document.documentElement.dataset.ctoTheme===(value?"dark":"light"),dark);
    await toggle.focus();await page.keyboard.press("Space");
    await page.waitForFunction(()=>document.documentElement.lang==="en");
    assert.equal(await toggle.getAttribute("aria-checked"),"true");
    await toggle.focus();await page.keyboard.press("Space");
    await page.waitForFunction(()=>document.documentElement.lang==="fr");
    await toggle.press("Escape");
    await toggle.waitFor({state:"hidden"});
    assert.equal(await menu.getAttribute("aria-expanded"),"false");
   }
   await page.goto(origin+"/login");
   await page.locator("#email").fill("fixture@example.test");
   await page.locator("#password").fill("Fixture123!");
   await page.locator("#password").press("Enter");
   await page.waitForTimeout(300);
   stats.loginEnterRequests=loginRequests;
   if(!baseline)assert.equal(loginRequests,1);
   assert.deepEqual(errors,[]);
   audit.push(stats);await context.close();
  }
  console.log(JSON.stringify(audit));
  if(!baseline)console.log("CTO18: mobile keyboard, focus, contrast, switch labels, language, scrollable menu and login Enter validated.");
 }finally{await browser.close();}
})().catch(err=>{console.error(err.message);process.exitCode=1;});
