// TMDB's keyword export (2026-12-18), matched by exact English names:
// https://developer.themoviedb.org/docs/daily-id-exports
// These are TV discovery keywords, not movie genre IDs. Keep this explicit
// and avoid generic tags such as "love", "friendship" or "relationship".
export const TV_ROMANCE_KEYWORDS = [
  9840,   // romance
  215295, // love story
  389245, // romantic comedy
  9799,   // romcom
  304976, // romantic drama
  157303, // first love
  182325, // office romance
  248451, // historical romance
  269719, // high school romance
  282984, // slow burn romance
  323305, // romantic fantasy
  368947, // teen romance
  240305, // gay romance
  319872, // lesbian romance
  353629, // lgbt romance
].join("|");
