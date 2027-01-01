/*
 * ENTERTAINMENT: three shelves in the 3D room and three sections on /entertainment/.
 *   MUSIC  → records by the record player   { title, artist, note }
 *   MOVIES → DVD cases                       { title, note }
 *   TV     → DVD cases                       { title, note }
 *
 * Covers are drawn automatically from the title. To use a real cover image instead,
 * put the image in the repo (e.g. entertainment/covers/dune-2.jpg) and add
 *   cover: "entertainment/covers/dune-2.jpg"      (path from the top of the site)
 */
export const MUSIC = [];

export const MOVIES = [
  { title: "Dune: Part Three", note: "To watch" },
  { title: "Dune: Part Two", note: "To finish" },
];

export const TV = [];
