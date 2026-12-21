import { vi, type Mock } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import axios from "axios";
import TitleWatchProviders from "./TitleWatchProviders";

vi.mock("axios");
const get = axios.get as Mock;
const empty = "Aucune offre répertoriée pour ce pays.";
beforeEach(() => {
  get.mockReset();
  vi.stubEnv("REACT_APP_TMDB_API_KEY", "fixture-only");
});
const props = { id: "1623160", type: "movie" as const, lang: "fr" as const, darkMode: false };

test("n'annonce pas l'absence d'offres pendant la recherche", async () => {
  let resolve: (value: unknown) => void = () => {};
  get.mockImplementation(() => new Promise(done => { resolve = done; }));
  render(<TitleWatchProviders {...props} />);
  expect(screen.getByRole("status").textContent).toBe("Recherche des offres…");
  expect(screen.queryByText(empty)).toBeNull();
  await act(async () => resolve({ data: { results: { FR: { flatrate: [
    { provider_id: 8, provider_name: "Netflix", logo_path: "/fixture.png" },
  ] } } } }));
  expect(await screen.findByRole("img", { name: "Netflix" })).not.toBeNull();
  expect(screen.queryByText(empty)).toBeNull();
});

test("une fiche reprend le pays de la recherche et filtre sans nouvelle requête", async () => {
  get.mockResolvedValue({ data: { results: { FR: { flatrate: [
    { provider_id: 8, provider_name: "Netflix", logo_path: "/fixture.png" },
  ] }, US: { rent: [{ provider_id: 119, provider_name: "Prime Video" }] } } } });
  render(<TitleWatchProviders {...props} type="tv" initialCountry="US" />);
  await screen.findByText("Prime Video");
  expect(screen.queryByText(empty)).toBeNull();
  expect(screen.queryByRole("region", { name: "Abonnement" })).toBeNull();
  expect((screen.getByRole("combobox") as HTMLSelectElement).value).toBe("US");
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "FR" } });
  expect(await screen.findByRole("img", { name: "Netflix" })).not.toBeNull();
  expect(get).toHaveBeenCalledTimes(1);
  expect(get.mock.calls[0][0]).toContain("/tv/1623160/");
});

test("une panne d'offres est distincte d'un catalogue vide et réessayable", async () => {
  get.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({ data: { results: {} } });
  render(<TitleWatchProviders {...props} />);
  expect((await screen.findByRole("alert")).textContent).toContain("Impossible de vérifier les offres.");
  expect(screen.queryByText(empty)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
  expect(await screen.findByText(empty)).not.toBeNull();
});

test("les plateformes restent visibles avec une source discrète et sans bouton externe", async () => {
  get.mockResolvedValue({data:{results:{FR:{
    link:"https://www.themoviedb.org/movie/1623160/watch?locale=FR",
    flatrate:[{provider_id:8,provider_name:"Netflix"}],
  }}}});
  render(<TitleWatchProviders {...props} darkMode />);
  expect(await screen.findByText("Netflix")).not.toBeNull();
  expect(screen.getByText("Source : JustWatch").className).toContain("text-gray-300");
  expect(screen.queryByRole("link")).toBeNull();
});

test("les modes d’accès du pays choisi sont distincts, sans doublons internes", async () => {
  const provider = (provider_id: number, provider_name: string) => ({provider_id, provider_name});
  const prime = provider(119, "Prime Video");
  get.mockResolvedValue({data:{results:{
    FR: { flatrate:[provider(8,"Netflix")], rent:[prime,prime], buy:[prime],
      free:[provider(11,"Catalogue gratuit")], ads:[provider(12,"Catalogue avec publicité")] },
    GB: { rent:[provider(15,"Location UK")] }
  }}});
  render(<TitleWatchProviders {...props} />);
  await screen.findByRole("region", {name:"Avec publicité"});
  expect(screen.getAllByRole("region")).toHaveLength(5);
  expect(within(screen.getByRole("region",{name:"Location"})).getAllByText("Prime Video")).toHaveLength(1);
  expect(within(screen.getByRole("region",{name:"Achat"})).getByText("Prime Video")).not.toBeNull();
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "GB" } });
  expect(screen.getAllByRole("region")).toHaveLength(1);
  expect(screen.getByText("Location UK")).not.toBeNull();
  expect(screen.queryByText("Netflix")).toBeNull();
  expect(screen.queryByText(empty)).toBeNull();
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "US" } });
  expect(screen.getByText(empty)).not.toBeNull();
  expect(get).toHaveBeenCalledTimes(1);
});
