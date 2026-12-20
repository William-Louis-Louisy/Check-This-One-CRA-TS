export function providerSearchUrl(
  endpoint: string | undefined,
  host: "api.themoviedb.org" | "www.googleapis.com",
  key: string | undefined,
  keyParameter: "api_key" | "key",
  params: Record<string, string>,
): string {
  if (!endpoint || !key?.trim()) throw new Error("Missing provider configuration");
  const url = new URL(endpoint);
  if (url.protocol !== "https:" || url.host !== host || url.username || url.password) {
    throw new Error("Invalid provider endpoint");
  }
  url.searchParams.set(keyParameter, key.trim());
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  return url.toString();
}

export function providerItems(data: unknown, field: "items" | "results"): unknown[] {
  const values = data && typeof data === "object" ? (data as Record<string, unknown>)[field] : null;
  if (!Array.isArray(values)) throw new Error("Invalid provider response");
  return values;
}
