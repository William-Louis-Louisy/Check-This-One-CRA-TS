"use strict";
const assert = require("node:assert/strict");
const { chromium } = require(process.env.CTO_BROWSER_MODULE || "playwright");
const fs = require("node:fs/promises");
const path = require("node:path");
const root = path.resolve(process.env.CTO_WEB_ROOT || "");
if (!process.env.CTO_WEB_ROOT) throw new Error("Provide the local fixture dist directory");
const origin = "http://localhost:3000";
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CTO_CHROMIUM || undefined, headless:true,args:["--disable-background-networking"]});
  try {
    for (const [lang, button, message] of [
      ["fr", "Se connecter", "Trop de tentatives. Réessaie dans environ 2 min."],
      ["en", "Login", "Too many attempts. Try again in about 2 min."]
    ]) {
      const context=await browser.newContext({locale:lang,serviceWorkers:"block"});
      await context.addInitScript(({lang})=>{localStorage.setItem("lang",lang);localStorage.setItem("darkMode","true");},{lang});
      let posts=0;
      await context.route("**/*",async r=>{
        const url=new URL(r.request().url()), pathname=url.pathname;
        if(url.origin!==origin) return r.abort("blockedbyclient");
        if(pathname==="/api/login"&&r.request().method()==="POST"){
          posts++;
          return r.fulfill({status:429,contentType:"application/json",headers:{"retry-after":"120","cache-control":"no-store"},body:JSON.stringify({message:"Too many requests."})});
        }
        if(pathname.startsWith("/api/")) return r.fulfill({status:401,contentType:"application/json",body:'{"message":"Authentication required"}'});
        if(r.request().method()!=="GET")return r.abort("blockedbyclient");
        const file=path.resolve(root,pathname==="/login"?"index.html":pathname.slice(1));
        if(!file.startsWith(root+path.sep))return r.abort("blockedbyclient");
        const type=file.endsWith(".js")?"application/javascript":file.endsWith(".css")?"text/css":file.endsWith(".html")?"text/html":"application/octet-stream";
        try{return r.fulfill({status:200,contentType:type,body:await fs.readFile(file)});}catch{return r.fulfill({status:404,body:"not found"});}
      });
      const p=await context.newPage();
      await p.goto(origin+"/login");
      await p.locator("#email").fill("fixture@example.test");
      await p.locator("#password").fill("Fixture123!");
      await p.getByRole("button",{name:button,exact:true}).click();
      await p.getByText(message,{exact:true}).waitFor();
      await p.locator(".Toastify__toast-theme--dark").filter({hasText:message}).waitFor();
      assert.equal(posts,1);
      assert.equal(new URL(p.url()).pathname,"/login");
      await context.close();
    }
    console.log("CTO14 BROWSER : FR/EN 429 message, dark theme, no navigation or external traffic.");
  } finally {await browser.close();}
})().catch(err=>{console.error(err.message);process.exitCode=1;});
