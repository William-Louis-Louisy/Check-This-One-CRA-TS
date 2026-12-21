import { isRecord } from "../bingeBuddy/discovery";
/** YouTube videos.list uses a string id; search.list uses id.videoId. */
export function youtubeVideoId(value: unknown): string | undefined {
  const id = typeof value === "string" ? value
    : isRecord(value) && value.kind === "youtube#video" ? value.videoId : undefined;
  return typeof id === "string" && /^[A-Za-z0-9_-]+$/.test(id) ? id : undefined;
}
