import {getRouteMetadata} from "./RouteMetadata";
test("stable public routes have their own canonical and localized title",()=>{
 const fr=getRouteMetadata("/bingeBuddy","fr"),en=getRouteMetadata("/BINGEBUDDY/","en");
 expect(fr.canonical).toBe("https://checkthisone.vercel.app/bingeBuddy");
 expect(en.canonical).toBe(fr.canonical);
 expect(fr.robots).toBe("index,follow");
 expect(fr.title).not.toBe(en.title);
});
test.each(["/login","/signup","/reset-password/fixture-token","/userProfile","/listDetails/12","/adminDashboard","/movieDetails/12","/missing"])("non-indexable route %s has no canonical or identifier in metadata",path=>{
 const info=getRouteMetadata(path,"fr");
 expect(info.canonical).toBeNull();
 expect(info.robots).toContain("noindex");
 expect(info.title).toBe("Check This One");
 expect(info.description).not.toContain("fixture-token");
});
