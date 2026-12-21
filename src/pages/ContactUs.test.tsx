import { vi, type Mock } from "vitest";
import axios from "axios";
import { toast } from "react-toastify";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AppContext } from "../contexts/AppContext";
import ContactUs from "./ContactUs";

vi.mock("axios");
vi.mock("react-toastify", () => ({toast:{success:vi.fn(),error:vi.fn()}}));
vi.mock("../components/Common/LazyImage", () => ({default:()=>null}));
const mount = () => {
  render(<AppContext.Provider value={{lang:"en",darkMode:true} as any}><ContactUs/></AppContext.Provider>);
  fireEvent.change(screen.getByLabelText("Email"), {target:{value:"fixture@example.test"}});
  fireEvent.change(screen.getByLabelText("Subject"), {target:{value:"Fixture"}});
  fireEvent.change(screen.getByLabelText("Message"), {target:{value:"Synthetic message"}});
};
beforeEach(()=>vi.clearAllMocks());
test("English contact success shows the translated confirmation", async()=>{
  (axios.post as Mock).mockResolvedValue({data:{message:"fixture"}});
  mount();fireEvent.click(screen.getByRole("button",{name:"Send"}));
  await waitFor(()=>expect(toast.success).toHaveBeenCalledWith("Message sent!",expect.objectContaining({theme:"dark"})));
});
test("English contact failure and 429 show distinct localized feedback", async()=>{
  (axios.post as Mock).mockRejectedValueOnce({response:{status:500}})
    .mockRejectedValueOnce({response:{status:429,headers:{"retry-after":"60"}}});
  mount();
  const button=screen.getByRole("button",{name:"Send"});
  fireEvent.click(button);
  await waitFor(()=>expect(toast.error).toHaveBeenCalledWith("An error occurred while sending your message.",expect.objectContaining({theme:"dark"})));
  fireEvent.click(button);
  await waitFor(()=>expect(toast.error).toHaveBeenCalledWith("Too many attempts. Try again in about 1 min.",expect.objectContaining({theme:"dark"})));
});
