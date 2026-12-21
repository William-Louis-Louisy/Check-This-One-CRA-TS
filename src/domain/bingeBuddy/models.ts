/** Platform-independent BingeBuddy filter model. Empty type is the first step. */
export type MediaKind = "movie" | "tv";
export type PeriodMode = "all" | "current" | "custom";
export type CatalogueLocale = "fr-FR" | "en-US";
export type BuddyForm = {
  type: MediaKind | "";
  watchProvider: number[];
  confirmProviders?: boolean;
  languages: string[];
  genre: number[];
  romanceSelection?: boolean;
  period: { start: string; end: string };
  periodMode?: PeriodMode;
  runtime: { start: number | null; end: number | null };
  binge: boolean;
  userLocation: string;
};

export function createDefaultBuddyForm(country = "FR"): BuddyForm {
  return {
    type: "",
    watchProvider: [],
    languages: [],
    genre: [],
    period: { start: "", end: "" },
    runtime: { start: null, end: null },
    binge: false,
    userLocation: country,
  };
}

export const defaultBuddyForm = createDefaultBuddyForm();

export function isMediaKind(value: unknown): value is MediaKind {
  return value === "movie" || value === "tv";
}

export function catalogueLocale(language: string): CatalogueLocale {
  return language === "fr" ? "fr-FR" : "en-US";
}

export type BuddyAnswer =
  | { formKey: "type"; propertyId: MediaKind }
  | { formKey: "watchProvider" | "genre"; propertyId: number }
  | { formKey: "languages"; propertyId: string }
  | { formKey: "romanceSelection"; propertyId: "romanceSelection" };

const toggle = <T>(values: readonly T[], item: T): T[] =>
  values.includes(item) ? values.filter(value => value !== item) : [...values, item];

/** Same transitions as the web cards; no UI or browser dependency. */
export function applyBuddyAnswer(form: BuddyForm, answer: BuddyAnswer): BuddyForm {
  switch (answer.formKey) {
    case "watchProvider":
      return { ...form, watchProvider: toggle(form.watchProvider, answer.propertyId), confirmProviders: false };
    case "genre":
      return { ...form, genre: toggle(form.genre, answer.propertyId) };
    case "languages":
      return { ...form, languages: toggle(form.languages, answer.propertyId) };
    case "romanceSelection":
      return { ...form, romanceSelection: !form.romanceSelection };
    case "type":
      if (form.type === answer.propertyId) return form;
      return {
        ...form, type: answer.propertyId, genre: [], romanceSelection: false,
        runtime: { start: null, end: null }, watchProvider: [],
        confirmProviders: form.confirmProviders || form.watchProvider.length > 0,
      };
  }
}
