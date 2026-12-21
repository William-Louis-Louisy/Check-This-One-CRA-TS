import {contentForList,readOwnListOptions,toggleListSelection,appendTag} from "./selection";
test("list submission preserves type and source for film, TV, YouTube and podcasts",()=>{
 const details={id:123,poster_path:"/p.jpg"};
 expect(contentForList("movie",details,"Film")).toEqual({provider_id:123,title:"Film",poster_path:"/p.jpg",type:"movie",source:"tmdb"});
 expect(contentForList("show",details,"Show")).toMatchObject({provider_id:123,type:"show",source:"tmdb"});
 expect(contentForList("youtube",{id:"abc_123",poster_path:"https://fixture.test/p.jpg"},"Video")).toMatchObject({provider_id:"abc_123",type:"youtube",source:"youtube"});
 expect(contentForList("podcast",{id:"1234567",poster_path:"https://fixture.test/p.jpg"},"Podcast")).toMatchObject({provider_id:"1234567",type:"podcast",source:"apple-podcasts"});
 expect(()=>contentForList("movie",{id:"123",poster_path:"/p.jpg"},"Film")).toThrow();
 expect(()=>contentForList("show",{id:12,poster_path:null},"Show")).toThrow();
});
test("selector ignores invalid rows and deduplicates selected list and tag ids",()=>{
 expect(readOwnListOptions({results:[{id:1,title:"A",other:"private"},{id:2,title:"B"},{id:3,title:2}]})).toEqual([{id:1,title:"A"},{id:2,title:"B"}]);
 expect(toggleListSelection([1],1,true)).toEqual([1]);
 expect(toggleListSelection([1,2],1,false)).toEqual([2]);
 const tag={name:"drama",name_fr:"drame"};
 expect(appendTag([],undefined)).toEqual([]);
 expect(appendTag([tag],tag)).toEqual([tag]);
});
