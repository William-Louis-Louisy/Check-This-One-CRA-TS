import fs from "node:fs/promises";
import path from "node:path";
const data=JSON.parse(await fs.readFile(new URL("../src/seo/routes.json",import.meta.url),"utf8"));
const config=JSON.parse(await fs.readFile(new URL("../vercel.json",import.meta.url),"utf8"));
const dist=path.resolve("dist");
const source=await fs.readFile(path.join(dist,"index.html"),"utf8");
const escape=value=>value.replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
function html(route){
 const meta=(route??data.fallback).fr;
 const url=route?data.origin+route.path:null;
 const tags=[
  "<title>"+escape(meta.title)+"</title>",
  '<meta name="description" content="'+escape(meta.description)+'" />',
  '<meta name="robots" content="'+(route?"index,follow":"noindex,follow")+'" />',
  ...(url?['<link rel="canonical" href="'+escape(url)+'" />','<meta property="og:url" content="'+escape(url)+'" />']:[]),
  '<meta property="og:title" content="'+escape(meta.title)+'" />',
  '<meta property="og:description" content="'+escape(meta.description)+'" />',
  '<meta property="og:locale" content="fr_FR" />',
  '<meta property="og:image" content="'+data.origin+data.image+'" />',
  '<meta name="twitter:card" content="summary" />',
  '<meta name="twitter:title" content="'+escape(meta.title)+'" />',
  '<meta name="twitter:description" content="'+escape(meta.description)+'" />',
  '<meta name="twitter:image" content="'+data.origin+data.image+'" />',
 ].join("\n    ");
 if(!source.includes("<!-- CTO_SEO_START -->")||!source.includes("<!-- CTO_SEO_END -->"))throw new Error("Missing SEO insertion markers");
 return source.replace(/<!-- CTO_SEO_START -->[\s\S]*?<!-- CTO_SEO_END -->/,tags);
}
// Guard against deploying indexable shells through the fallback by mistake.
for(const route of data.publicRoutes){
 if(route.file!=="index.html"&&!config.rewrites.some(rule=>rule.source===route.path&&rule.destination==="/"+route.file))throw new Error("Missing rewrite for "+route.path);
 const file=path.resolve(dist,route.file);
 if(!file.startsWith(dist+path.sep))throw new Error("Unsafe output");
 await fs.mkdir(path.dirname(file),{recursive:true});
 await fs.writeFile(file,html(route));
}
if(config.rewrites.at(-1)?.destination!=="/app.html")throw new Error("Fallback must be the noindex app shell");
await fs.writeFile(path.join(dist,"app.html"),html(null));
const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+data.publicRoutes.map(r=>'  <url><loc>'+escape(data.origin+r.path)+'</loc></url>').join("\n")+'\n</urlset>\n';
await fs.writeFile(path.join(dist,"sitemap.xml"),sitemap);
console.log("CTO SEO: "+data.publicRoutes.length+" public route heads, sitemap, noindex fallback.");
