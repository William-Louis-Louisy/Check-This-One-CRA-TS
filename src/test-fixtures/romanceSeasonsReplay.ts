// Public runtime arrays captured from TMDB by the user, 2026-12-17.
// These are test inputs, not production data. Reconstruct only fields used by the app.
const durations: Record<number, Record<number, number[]>> = {
  124834: {
    1:[27,33,30,29,27,29,26,33], 2:[33,35,32,37,35,36,34,41], 3:[33,39,37,34,34,36,35,36],
  },
  94796: { 1:[72,78,71,80,81,80,84,87,89,85,88,97,86,92,86,113] },
  240667: { 1:[39,27,22,28,33,27,31,29,24,32,19,27,26,36] },
  250670: { 1:[47,45,53,45,48,45], 2:[48,55,52,43,48,45], 3:[42,47,52,42] },
};
export const seasonNumbers = (id: number) =>
  Object.keys(durations[id] ?? {}).map(number => ({season_number: Number(number)}));
export const seasonReplay = (id: number, season_number: number) => {
  const values = durations[id]?.[season_number];
  if (!values) throw Error("Season missing from replay");
  return {season_number, episodes: values.map((runtime, index) =>
    ({runtime, season_number, episode_number: index + 1}))};
};
