import trad from "./traduction";

function leafKeys(value: unknown, path = ""): string[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return [path];
  return Object.entries(value).flatMap(([key, child]) => leafKeys(child, path ? path+"."+key : key));
}
test("FR and EN contain the same translation keys, including private lists and contact feedback", () => {
  expect(leafKeys(trad.fr).sort()).toEqual(leafKeys(trad.en).sort());
  expect(trad.en.listEdition.private).toBe("Private");
  expect(trad.en.toasts.success.messageSent).toBe("Message sent!");
  expect(trad.en.toasts.error.messageSentError).toContain("sending your message");
});
