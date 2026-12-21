import { vi } from "vitest";
import { mergeLanguagePages, readDiscoveryPage } from "./buddyLanguagePages";

const catalog = {
  fr: Array.from({ length: 44 }, (_, i) => ({ id: i * 2 + 1, popularity: 100 - i * 2, original_language: "fr" })),
  ko: Array.from({ length: 7 }, (_, i) => ({ id: i * 2 + 2, popularity: 99 - i * 2, original_language: "ko" })),
  ja: [],
};
const fixturePage = async (language: string, page: number) => {
  const values = catalog[language as keyof typeof catalog];
  return { results: values.slice((page - 1) * 20, page * 20), total_pages: Math.ceil(values.length / 20), total_results: values.length };
};
const load = vi.fn<typeof fixturePage>();
beforeEach(() => { load.mockImplementation(fixturePage); });

test("la fusion pagine globalement, sans répéter de titre ni perdre la langue minoritaire", async () => {
  const expected = [...catalog.fr, ...catalog.ko].sort((a, b) => b.popularity - a.popularity).map(item => item.id);
  const pages = await Promise.all([1, 2, 3].map(page => mergeLanguagePages(["fr", "ko", "ja"], page, load)));
  expect(pages.flatMap(value => value.results.map(item => item.id))).toEqual(expected);
  expect(pages.map(value => value.total_pages)).toEqual([3,3,3]);
  expect(pages.map(value => value.results.length)).toEqual([20,20,11]);
  expect(load.mock.calls.every(([lang, page]) => (lang === "fr" || page === 1))).toBe(true);
});

test("une réponse dans la mauvaise langue ne doit pas faire passer le filtrage pour correct", () => {
  expect(() => readDiscoveryPage({ results: [catalog.ko[0]], total_pages: 1, total_results: 1 }, "fr")).toThrow();
});

test("un échec d’une des langues ne produit pas une page partielle présentée comme complète", async () => {
  await expect(mergeLanguagePages(["fr", "ko"], 1, (language, page) =>
    language === "ko" ? Promise.reject(new Error("offline")) : load(language, page),
  )).rejects.toThrow("offline");
});
