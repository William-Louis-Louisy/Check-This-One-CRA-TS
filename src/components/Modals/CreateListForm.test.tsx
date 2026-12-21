import {fireEvent,render,screen,waitFor} from "@testing-library/react";
import axios from "axios";
import {toast} from "react-toastify";
import {vi,type Mock} from "vitest";
import CreateListForm from "./CreateListForm";
vi.mock("axios");
beforeEach(()=>vi.stubGlobal("IntersectionObserver",class { observe(){} unobserve(){} disconnect(){} }));
afterEach(()=>vi.unstubAllGlobals());
vi.mock("react-toastify",()=>({toast:{success:vi.fn(),error:vi.fn()}}));
test("Home can create a list without a refetch callback, and placeholder/duplicate tags are ignored",async()=>{
 (axios.post as Mock).mockReset().mockResolvedValue({data:{}});
 const {container}=render(<CreateListForm open={false} setOpen={vi.fn()} openNewList={true} setOpenNewList={vi.fn()} lang="en" user={{id:7}} darkMode={false}/>);
 // HeadlessUI's dialog uses a portal so use the associated controls rather than container descendants.
 const title=await screen.findByLabelText(/name of the list/i).catch(()=>document.getElementById("listTitle")!);
 fireEvent.change(title,{target:{value:"Fixture list"}});
 fireEvent.change(document.getElementById("description")!,{target:{value:"Fixture description"}});
 const select=document.getElementById("select")!;
 fireEvent.change(select,{target:{value:"must-see"}});
 fireEvent.change(select,{target:{value:"must-see"}});
 fireEvent.click(screen.getByRole("button",{name:"Add",exact:true}));
 await waitFor(()=>expect(axios.post).toHaveBeenCalledWith(expect.stringContaining("/list/create/7"),
  {title:"Fixture list",description:"Fixture description",tags:[{name:"must-see",name_fr:"à voir absolument"}]}));
 expect(toast.success).toHaveBeenCalled();
});
