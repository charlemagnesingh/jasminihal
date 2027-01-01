# Jasmine & Nihal

Plain HTML/CSS/JS with no build step, hosted on GitHub Pages.

The front page (`index.html` + `cottage.js`) is a 3D scene: a little house in a hill at night.
Click the round door to go inside a cozy round room (`room.js`, plants in `plants.js`, shared helpers in `lib.js`).
Everything in the room is clickable and leads to its page:

- the two bookshelves → Nihal's and Jasmine's shelves
- the vintage map on the wall and the globe → Travel
- the craftsman's workbench (one object per skill: a model plane, a brush and ink set, …) → Skills
- the record player and the shelf of records → Music
- the DVD cabinet (Movies on the top ledge, TV shows below) → Movies / TV

Three.js is included in `vendor/` (MIT license), so nothing loads from a CDN.
The tabbed page with every section lives at `home/` ("Other rooms").

## Editing the lists

The room and the pages read from the same files in `data/`, so you only edit one place.

| What | Edit |
|---|---|
| Nihal's books | `bookshelf/books.js` |
| Jasmine's books | `jasmine-bookshelf/books.js` |
| Travel pins | `data/travel.js`: `{ title, where, lat, lon, status: "been" \| "want" }` ("been" is a red pin, "want" is blue) |
| Skills | `data/skills.js`: `{ title, object }`. `object` is the thing on the workbench: `"plane"`, `"brush"`, or anything else for a labelled jar |
| Music, Movies, TV | `data/entertainment.js`: `{ title, artist?, note?, cover? }` |
| Art | add `<li>` items in `art/index.html` |

Covers are drawn automatically. To use a real poster or album cover, put the image in the repo (for example `covers/dune-2.jpg`) and add `cover: "covers/dune-2.jpg"` to that item.
To find a pin's position, look up the place's latitude and longitude (positive for north and east).

Shelf names, links and book colors for the room are in `SHELVES` at the top of `room.js`.
The bookshelves share `bookshelf/styles.css` and `bookshelf/app.js`; the other pages share `site.css`.
To add a tab, add a link in the `<nav class="tabs">` of `home/index.html` and each section's `index.html`.

Run locally: `python3 -m http.server 8000` and visit http://localhost:8000.
