import { catalogueLocale } from "../domain/bingeBuddy/models";

// LANGUAGE HANDLER
export const handleLang = catalogueLocale;

// ISO 3166-1 HANDLER
export const handleCountry = (lang: string) => {
  switch (lang) {
    case "fr":
      return "FR";
    case "en":
      return "US";
    default:
      return "US";
  }
};
