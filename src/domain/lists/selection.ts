import { isRecord } from "../bingeBuddy/discovery";
import { ListMediaType, listMediaScope } from "../../utils/listMediaIdentity";

export type ListOption = { id: number; title: string };
export type ListSelectionContent = { id: number | string; poster_path: string | null };
export type ListTag = { name: string; name_fr: string };

export function readOwnListOptions(data: unknown): ListOption[] {
  if (!isRecord(data) || !Array.isArray(data.results)) throw new Error("Unexpected lists response");
  return data.results.flatMap((row: unknown) =>
    isRecord(row) && typeof row.id === "number" && Number.isSafeInteger(row.id) && row.id > 0 &&
    typeof row.title === "string" ? [{ id: row.id, title: row.title }] : []
  );
}
export function toggleListSelection(ids: readonly number[], id: number, checked: boolean): number[] {
  if (!checked) return ids.filter(value => value !== id);
  return ids.includes(id) ? [...ids] : [...ids,id];
}
export function contentForList(type: ListMediaType, content: ListSelectionContent, title: string) {
  const id = content.id;
  const valid = type === "movie" || type === "show"
    ? typeof id === "number" && Number.isSafeInteger(id) && id > 0
    : typeof id === "string" && (type === "youtube" ? /^[A-Za-z0-9_-]+$/.test(id) : /^[1-9][0-9]*$/.test(id));
  if (!valid || !title.trim() || !content.poster_path) throw new Error("Incomplete media");
  return {provider_id:id,title,poster_path:content.poster_path,...listMediaScope(type)};
}
export function appendTag(tags: readonly ListTag[], candidate: ListTag | undefined): ListTag[] {
  return !candidate || tags.some(tag=>tag.name===candidate.name) ? [...tags] : [...tags,candidate];
}
