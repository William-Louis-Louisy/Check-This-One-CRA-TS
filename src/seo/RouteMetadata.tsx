import { useContext, useEffect } from "react";
import { useLocation } from "react-router";
import { AppContext } from "../contexts/AppContext";
import routes from "./routes.json";

export function getRouteMetadata(pathname:string,lang:"fr"|"en"){
 const normalized=pathname.replace(/\/+$/,"").toLowerCase() || "/";
 const route=routes.publicRoutes.find(value=>value.path.toLowerCase()===normalized);
 const value=(route??routes.fallback)[lang];
 return {...value,canonical:route?routes.origin+route.path:null,robots:route?"index,follow":"noindex,follow"};
}
function meta(attribute:"name"|"property",key:string,value:string|null){
 const existing=document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
 if(value===null){existing?.remove();return;}
 const element=existing??document.createElement("meta");
 element.setAttribute(attribute,key);element.content=value;
 if(!existing)document.head.append(element);
}
export default function RouteMetadata(){
 const {pathname}=useLocation(),{lang}=useContext(AppContext);
 useEffect(()=>{
  const value=getRouteMetadata(pathname,lang);
  document.title=value.title;
  meta("name","description",value.description);
  meta("name","robots",value.robots);
  meta("property","og:title",value.title);
  meta("property","og:description",value.description);
  meta("property","og:url",value.canonical);
  meta("property","og:locale",lang==="fr"?"fr_FR":"en_US");
  meta("name","twitter:title",value.title);
  meta("name","twitter:description",value.description);
  const existing=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if(value.canonical){
   const link=existing??document.createElement("link");
   link.rel="canonical";link.href=value.canonical;
   if(!existing)document.head.append(link);
  }else existing?.remove();
 },[pathname,lang]);
 return null;
}
