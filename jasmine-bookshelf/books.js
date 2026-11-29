/*
 * Jasmine's Bookshelf — edit this file to change this shelf.
 * The page uses the shared shelf code in ../bookshelf/ (styles.css, app.js).
 * See ../bookshelf/books.js for a description of every field.
 */

const SITE = {
  name: "Jasmine's Bookshelf",
  tagline: "Books that shaped how I think",
  mark: "✦",
};

const BOOKS = [
  {
    title: "Stoner",
    shortTitle: "Stoner",
    author: "John Williams",
    spineAuthor: "John Williams",
    year: 1965,
    publisher: "Viking Press",
    pages: 288,
    thickness: 0.12,
    spine: { bg: "#6e2a24", ink: "#efe2c8", accent: "#d9b871", font: "serif" },
    blurb:
      "William Stoner, a farmer's son, enrolls at the University of Missouri to study agriculture, falls in love with literature instead, and spends the rest of his life there as an unremarkable professor. A quiet novel about work, love, disappointment, and the dignity of an ordinary life.",
    note: "",
    link: "",
    cover: `
      <rect width="330" height="500" fill="#6e2a24"/>
      <!-- plowed field converging to a low horizon -->
      <g stroke="#efe2c8" stroke-width="1" fill="none" opacity=".55">
        ${Array.from({ length: 17 }, (_, i) => {
          const x = -120 + i * 35;
          return `<path d="M165 330 L${x} 500"/>`;
        }).join("")}
      </g>
      <path d="M0 330 H330" stroke="#efe2c8" stroke-width="1.2"/>
      <!-- university hall on the horizon -->
      <g fill="none" stroke="#d9b871" stroke-width="1.1">
        <path d="M128 330 V300 H202 V330"/>
        <path d="M122 300 L165 280 L208 300 Z"/>
        ${Array.from({ length: 6 }, (_, i) => `<path d="M${138 + i * 11} 304 v24"/>`).join("")}
        <path d="M165 280 v-14"/>
        <rect x="160" y="258" width="10" height="8"/>
      </g>
      <text x="165" y="150" text-anchor="middle" font-family="Instrument Serif, serif" font-size="88" fill="#efe2c8">Stoner</text>
      <path d="M135 178 H195" stroke="#d9b871" stroke-width="1"/>
      <text x="165" y="206" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10" letter-spacing="3" fill="#d9b871">JOHN WILLIAMS</text>
      <text x="165" y="66" text-anchor="middle" font-family="Instrument Serif, serif" font-style="italic" font-size="15" fill="#efe2c8" opacity=".8">a novel</text>
    `,
  },
];
