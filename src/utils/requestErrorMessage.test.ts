import { requestErrorMessage } from "./requestErrorMessage";
describe("request error messages", () => {
  it("keeps the existing localized fallback for non-429 failures", () => {
    expect(requestErrorMessage({response:{status:401}}, "fr", "Connexion impossible")).toBe("Connexion impossible");
    expect(requestErrorMessage(null, "en", "Offline")).toBe("Offline");
  });
  it("handles absent or malformed retry headers safely", () => {
    for (const raw of [undefined, "invalid", "0", "999999999", "<script>"]) {
      expect(requestErrorMessage({response:{status:429,headers:{"retry-after":raw}}}, "fr", "fallback"))
        .toBe("Trop de tentatives. Réessaie plus tard.");
    }
  });
  it("rounds up the retry duration in both languages", () => {
    const error={response:{status:429,headers:{"retry-after":"61"}},config:{password:"synthetic-secret"}};
    expect(requestErrorMessage(error, "fr", "fallback")).toBe("Trop de tentatives. Réessaie dans environ 2 min.");
    expect(requestErrorMessage(error, "en", "fallback")).toBe("Too many attempts. Try again in about 2 min.");
  });
});
