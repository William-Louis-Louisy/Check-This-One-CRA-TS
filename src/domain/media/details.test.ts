import { readMediaDetail, readCast, readSimilar, validTitleId, mediaDetailPath } from "./details";
test("strict typed film and TV projection distinguishes shared TMDB IDs",()=>{
 const movie=readMediaDetail("movie","12",{id:12,title:"Film",original_title:"Film VO",poster_path:null,
   release_date:"2021-01-02",runtime:95,genres:[{id:10749,name:"Romance"}],production_countries:[{name:"France"}]});
 const tv=readMediaDetail("tv","12",{id:12,name:"Série",original_name:"Show",episode_run_time:[],
   number_of_episodes:8,number_of_seasons:1,genres:[{id:18,name:"Drama"}]});
 expect(movie).toMatchObject({kind:"movie",id:12,label:"Film",runtime:95,productionCountry:"France",poster_path:null});
 expect(tv).toMatchObject({kind:"tv",id:12,label:"Série",episodeRuntime:null,numberOfEpisodes:8});
 expect(mediaDetailPath("movie",12)).toBe("/movieDetails/12");
 expect(mediaDetailPath("tv",12)).toBe("/tvDetails/12");
});
test("rejects mismatched IDs or missing name while allowing optional absent fields",()=>{
 expect(()=>readMediaDetail("movie","12",{id:13,title:"Wrong"})).toThrow();
 expect(()=>readMediaDetail("tv","12",{id:12})).toThrow();
 expect(readMediaDetail("movie","12",{id:12,title:"Sparse"})).toMatchObject({poster_path:null,releaseDate:"",runtime:null,genres:[],productionCountry:null});
 for(const id of [undefined,"","0","12/3","-1","1.5","99999999999999999"])expect(validTitleId(id)).toBe(false);
});
test("optional collections are checked and malformed rows do not crash card rendering",()=>{
 expect(readCast({cast:[{id:7,name:"Actor",character:"Hero",profile_path:null},null,{}]}))
   .toEqual([{id:7,name:"Actor",department:"",character:"Hero",profilePath:null}]);
 expect(readSimilar({results:[{id:7,title:"Film associé",poster_path:"/p.jpg",backdrop_path:"/b.jpg"},{id:8,poster_path:22},null]}))
   .toEqual([{id:7,label:"Film associé",posterPath:"/p.jpg",backdropPath:"/b.jpg"},{id:8,label:"",posterPath:null,backdropPath:null}]);
 expect(()=>readSimilar({results:null})).toThrow();
});

import { youtubeVideoId } from "./youtube";
test("YouTube search and trending records resolve the same identity",()=>{
 expect(youtubeVideoId("abc_123")).toBe("abc_123");
 expect(youtubeVideoId({kind:"youtube#video",videoId:"abc_123"})).toBe("abc_123");
 expect(youtubeVideoId({kind:"youtube#channel",channelId:"abc_123"})).toBeUndefined();
 expect(youtubeVideoId("bad/path")).toBeUndefined();
});
