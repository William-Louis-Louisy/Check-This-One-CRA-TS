import { vi, type Mock } from "vitest";
import React from "react";
import axios from "axios";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AppContext } from "../contexts/AppContext";
import { UserContext } from "../contexts/UserContext";
import ListEdition from "./ListEdition";

vi.mock("axios");
vi.mock("react-router", async (importOriginal) => ({
  ...await importOriginal<typeof import("react-router")>(),
  useParams: () => ({ listId: "10" }),
  useNavigate: () => vi.fn(),
}));
vi.mock("../components/Cards/SmallContentCard", () => ({ default: () => null }));
vi.mock("../components/Modals/DeleteConfirmation", () => ({ default: () => null }));
vi.mock("../components/Common/PageLoader", () => ({ default: () => null }));
vi.mock("react-toastify", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

beforeEach(() => {
  vi.clearAllMocks();
  (axios.put as Mock).mockResolvedValue({ data: {} });
});

describe.each([
  ["public", "private"],
  ["private", "public"],
])("ListEdition toggling visibility from %s", (initialPrivacy, expectedPrivacy) => {
  it("submits the edited title and description without losing them", async () => {
    (axios.get as Mock).mockResolvedValue({
      data: {
        list: {
          id: 10,
          title: "Titre initial",
          description: "Description initiale",
          privacy: initialPrivacy,
          content: [],
        },
      },
    });

    render(
      <AppContext.Provider value={{ lang: "fr", darkMode: false } as any}>
        <UserContext.Provider value={{ user: { id: 10 } } as any}>
          <ListEdition />
        </UserContext.Provider>
      </AppContext.Provider>
    );

    const title = await screen.findByDisplayValue("Titre initial");
    const description = screen.getByDisplayValue("Description initiale");

    fireEvent.change(title, { target: { value: "Titre modifié" } });
    fireEvent.change(description, { target: { value: "Description modifiée" } });
    fireEvent.click(screen.getByRole("switch"));
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    await waitFor(() => {
      expect(axios.put).toHaveBeenCalledWith(
        expect.stringContaining("/list/update/10"),
        {
          title: "Titre modifié",
          description: "Description modifiée",
          privacy: expectedPrivacy,
        }
      );
    });
  });
});
