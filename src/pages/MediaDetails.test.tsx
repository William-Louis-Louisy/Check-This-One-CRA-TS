import { act,fireEvent,render,screen,waitFor } from "@testing-library/react";
import { Link,MemoryRouter,Route,Routes } from "react-router";
import axios from "axios";
import { vi,type Mock } from "vitest";
import { AppContext } from "../contexts/AppContext";
import { UserContext } from "../contexts/UserContext";
import MovieDetails from "./MovieDetails";
import TvShowDetails from "./TvShowDetails";
vi.mock("axios");
beforeEach(()=>vi.stubGlobal("IntersectionObserver",class { observe(){} unobserve(){} disconnect(){} }));
afterEach(()=>vi.unstubAllGlobals());
vi.mock("../components/Common/PageLoader",()=>({default:()=> <div role="status">Loading</div>}));
vi.mock("react-toastify",()=>({toast:{success:vi.fn(),error:vi.fn()}}));
const get=axios.get as Mock;
const put=axios.put as Mock;
const response=(kind:string,id:number)=>kind==="movie"?
  {id,title:"Film "+id,original_title:"Original "+id,release_date:"2021-02-03",runtime:95,poster_path:"/film.jpg",genres:[{id:18,name:"Drame"}],overview:"Synopsis"}:
  {id,name:"Série "+id,original_name:"Original "+id,first_air_date:"2020-05-06",episode_run_time:[40],number_of_episodes:8,number_of_seasons:1,poster_path:"/tv.jpg",genres:[{id:18,name:"Drame"}]};
function fixture(url:string){
 if(url.includes("/lists/getByUserId/"))return {data:{results:[{id:5,title:"Mes favoris"},{id:6,title:"À voir"}]}};
 if(url.includes("/watch/providers"))return {data:{results:{FR:{flatrate:[{provider_id:8,provider_name:"Netflix",logo_path:"/n.jpg"}]}}}};
 const match=url.match(/\/3\/(movie|tv)\/(\d+)(?:\/(credits|similar))?\?/);
 if(!match)throw new Error("Unrecognized fixture route");
 const [,kind,id,suffix]=match;
 if(suffix==="credits")return {data:{cast:[{id:9,name:"Acteur "+id,character:"Personnage",known_for_department:"Acting",profile_path:null}]}};
 if(suffix==="similar")return {data:{results:[{id:99,poster_path:"/similar.jpg",backdrop_path:"/background.jpg"}]}};
 return {data:response(kind,Number(id))};
}
beforeEach(()=>{
 vi.stubEnv("REACT_APP_TMDB_API_KEY","fixture-only");
 vi.stubEnv("REACT_APP_TMDB_MOVIE_URL","https://api.themoviedb.org/3/movie");
 vi.stubEnv("REACT_APP_TMDB_SHOWS_URL","https://api.themoviedb.org/3/tv");
 get.mockReset().mockImplementation(async url=>fixture(url));put.mockReset().mockResolvedValue({data:{}});
});
function mount(path:string,userId=7){
 render(<MemoryRouter initialEntries={[{pathname:path,state:{watchCountry:"FR"}}]}>
  <AppContext.Provider value={{lang:"fr",darkMode:true} as any}>
   <UserContext.Provider value={{user:{id:userId}} as any}>
    <Link to="/movieDetails/42">Change movie</Link>
    <Routes>
     <Route path="/movieDetails/:movieId" element={<MovieDetails/>}/>
     <Route path="/tvDetails/:tvShowId" element={<TvShowDetails/>}/>
    </Routes>
   </UserContext.Provider>
  </AppContext.Provider>
 </MemoryRouter>);
}
test.each([["/movieDetails/12","Film 12","movie"],["/tvDetails/12","Série 12","show"]])("renders %s and saves the correct media identity to the selected list",async(path,title,type)=>{
 mount(path);
 await screen.findByRole("heading",{name:title});
 expect(await screen.findByRole("img",{name:"Netflix"})).toBeTruthy();
 expect(get.mock.calls.some(([url])=>url.includes("getCountByProviderId"))).toBe(false);
 fireEvent.click(screen.getByRole("button",{name:"Casting"}));
 expect(await screen.findByText("Acteur 12")).toBeTruthy();
 fireEvent.click(screen.getByRole("button",{name:"Ajouter à une liste"}));
 const box=await screen.findByLabelText("Mes favoris");
 fireEvent.click(box);
 fireEvent.click(screen.getByRole("button",{name:"Ajouter",exact:true}));
 await waitFor(()=>expect(put).toHaveBeenCalledWith(expect.stringContaining("/5/content"),
  {provider_id:12,title,poster_path:type==="movie"?"/film.jpg":"/tv.jpg",type,source:"tmdb"}));
});
test("route change ignores an older pending detail response",async()=>{
 let finishOld:(x:unknown)=>void=()=>{};
 get.mockImplementation(url=>url.includes("/movie/12?")?new Promise(resolve=>{finishOld=resolve}):Promise.resolve(fixture(url)));
 mount("/movieDetails/12",0);
 fireEvent.click(screen.getByRole("link",{name:"Change movie"}));
 await screen.findByRole("heading",{name:"Film 42"});
 await act(async()=>finishOld({data:response("movie",12)}));
 expect(screen.queryByRole("heading",{name:"Film 12"})).toBeNull();
 expect(screen.getByRole("heading",{name:"Film 42"})).toBeTruthy();
 expect(get.mock.calls.some(([url])=>url.includes("/lists/getByUserId/0"))).toBe(false);
});
test("main detail failure gives a retry without showing stale data",async()=>{
 get.mockImplementation(url=>url.includes("/movie/12?")?Promise.reject(Error("fixture offline")):Promise.resolve(fixture(url)));
 mount("/movieDetails/12",0);
 expect((await screen.findByRole("alert")).textContent).toBe("Impossible de charger cette fiche.");
 get.mockImplementation(async url=>fixture(url));
 fireEvent.click(screen.getByRole("button",{name:"Réessayer"}));
 expect(await screen.findByRole("heading",{name:"Film 12"})).toBeTruthy();
});
