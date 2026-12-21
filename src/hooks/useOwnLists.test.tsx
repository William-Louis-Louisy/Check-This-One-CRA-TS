import { act,renderHook,waitFor } from "@testing-library/react";
import axios from "axios";
import { vi,type Mock } from "vitest";
import { useOwnLists } from "./useOwnLists";
vi.mock("axios");
test("fetches every list and never displays previous-account list data after user switch",async()=>{
 let finishOld:(x:unknown)=>void=()=>{};
 (axios.get as Mock).mockReset().mockImplementation(url=>url.includes("/1?")?new Promise(resolve=>{finishOld=resolve}):
   Promise.resolve({data:{results:[{id:22,title:"Other account"}]}}));
 const {result,rerender}=renderHook(({id}:{id:number|undefined})=>useOwnLists(id),{initialProps:{id:1}});
 expect(axios.get).toHaveBeenCalledWith(expect.stringContaining("/1?paginate=false"),expect.objectContaining({signal:expect.anything()}));
 rerender({id:2});
 await waitFor(()=>expect(result.current.lists).toEqual([{id:22,title:"Other account"}]));
 await act(async()=>finishOld({data:{results:[{id:11,title:"Old account"}]}}));
 expect(result.current.lists).toEqual([{id:22,title:"Other account"}]);
 rerender({id:undefined});
 expect(result.current.lists).toEqual([]);
});
