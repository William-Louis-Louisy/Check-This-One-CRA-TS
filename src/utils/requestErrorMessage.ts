// Never display untrusted server text or Axios config (which can include credentials).
export function requestErrorMessage(error: unknown, lang: string, fallback: string): string {
  const response = (error as { response?: { status?: unknown; headers?: Record<string, unknown> } } | null)?.response;
  if (response?.status !== 429) return fallback;
  const raw = response.headers?.["retry-after"];
  const seconds = typeof raw === "string" && /^[0-9]{1,6}$/.test(raw) ? Number(raw) : 0;
  if (seconds > 0) {
    const minutes = Math.ceil(seconds / 60);
    return lang === "fr"
      ? `Trop de tentatives. Réessaie dans environ ${minutes} min.`
      : `Too many attempts. Try again in about ${minutes} min.`;
  }
  return lang === "fr" ? "Trop de tentatives. Réessaie plus tard." : "Too many attempts. Try again later.";
}
