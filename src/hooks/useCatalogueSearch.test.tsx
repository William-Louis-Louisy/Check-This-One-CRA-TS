import { act, renderHook } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import axios from "axios";
import { vi, type Mock } from "vitest";
import { readCataloguePage, useCatalogueSearch } from "./useCatalogueSearch";
vi.mock("axios");

const get=axios.get as Mock;
const wrapper=({children}:{children:React.ReactNode})=><MemoryRouter>{children}</MemoryRouter>;
const response=(title:string,total_pages=3)=>({data:{results:[{id:1,title}],total_pages}});

beforeEach(()=>{
  vi.useFakeTimers();
  vi.stubEnv("REACT_APP_TMDB_API_KEY","fixture");
  vi.stubEnv("REACT_APP_TMDB_SEARCH_URL","https://api.themoviedb.org/3/search/movie");
  get.mockReset();
  get.mockImplementation((url:string)=>Promise.resolve(response(new URL(url).searchParams.get("query") ?? "")));
});
afterEach(()=>{vi.useRealTimers();vi.unstubAllEnvs();});

test("six keystrokes become one request; pages reuse cached results",async()=>{
 const {result}=renderHook(()=>useCatalogueSearch("movie","fr"),{wrapper});
 await act(async()=>{});
 expect(get).toHaveBeenCalledTimes(1);
 for(const q of ["a","av","ava","avat","avata","avatar"]){
   act(()=>result.current.setQuery(q));
   await act(async()=>{await vi.advanceTimersByTimeAsync(50);});
 }
 expect(get).toHaveBeenCalledTimes(1);
 await act(async()=>{await vi.advanceTimersByTimeAsync(300);});
 expect(get).toHaveBeenCalledTimes(2);
 expect(result.current.items[0]?.title).toBe("avatar");
 expect(result.current.totalPages).toBe(3);
 await act(async()=>result.current.setPage(2));
 expect(get).toHaveBeenCalledTimes(3);
 expect(new URL(get.mock.calls[2][0]).searchParams.get("page")).toBe("2");
 await act(async()=>result.current.setPage(1));
 expect(get).toHaveBeenCalledTimes(3);
 expect(result.current.page).toBe(1);
 await act(async()=>result.current.setPage(4));
 expect(result.current.page).toBe(1);
});
test("stale provider request aborted and out-of-order response cannot overwrite",async()=>{
 let resolveOld:(value:unknown)=>void=()=>{};
 get.mockImplementationOnce(()=>new Promise(resolve=>{resolveOld=resolve;}));
 const {result}=renderHook(()=>useCatalogueSearch("movie","fr"),{wrapper});
 act(()=>result.current.setQuery("new & safe"));
 expect(get.mock.calls[0][1].signal.aborted).toBe(true);
 await act(async()=>{await vi.advanceTimersByTimeAsync(300);});
 expect(result.current.items[0]?.title).toBe("new & safe");
 await act(async()=>resolveOld(response("obsolete")));
 expect(result.current.items[0]?.title).toBe("new & safe");
});
test("short last page still returns previous pagination; invalid metadata is bounded",()=>{
 expect(readCataloguePage(response("last",3).data,3).totalPages).toBe(3);
 expect(readCataloguePage(response("max",900).data,1).totalPages).toBe(500);
 expect(readCataloguePage({results:[null,{id:"bad",title:"bad"},{id:1,title:"ok"}],total_pages:1},1).items).toHaveLength(1);
});
