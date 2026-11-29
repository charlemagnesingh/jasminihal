/*
 * ─────────────────────────────────────────────────────────────
 *  YOUR LIBRARY — edit this file to change the site.
 * ─────────────────────────────────────────────────────────────
 *
 *  SITE.name     → shown top-left in the header
 *  SITE.mark     → small monogram printed at the foot of every spine
 *
 *  Each book:
 *    title, author, year, publisher, pages
 *    thickness   → spine width as a fraction of book height (≈ pages / 2400)
 *    spine       → { bg, ink, accent, font }   colors + typeface of the spine
 *    cover       → SVG markup (viewBox 0 0 330 500) for the front cover,
 *                  OR set coverImage: "covers/my-book.jpg" to use a photo
 *    blurb       → one-paragraph description
 *    note        → why it stayed with you (leave "" to show a placeholder)
 *    link        → optional URL
 */

const SITE = {
  name: "Nihal's Bookshelf",
  tagline: "Books that shaped how I think",
  mark: "✦",
};

const BOOKS = [
  {
    title: "The Technological Republic",
    shortTitle: "The Technological Republic",
    author: "Alexander C. Karp & Nicholas W. Zamiska",
    spineAuthor: "Karp · Zamiska",
    year: 2025,
    publisher: "Crown Currency",
    pages: 320,
    thickness: 0.135,
    spine: { bg: "#1d2a44", ink: "#d9b871", accent: "#d9b871", font: "condensed" },
    blurb:
      "An argument that Silicon Valley drifted from its founding partnership with the state toward consumer apps and advertising — and a call for engineers to recommit to building technology in service of national purpose, defense, and the shared project of the West.",
    note: "",
    link: "",
    cover: `
      <rect width="330" height="500" fill="#1d2a44"/>
      <g fill="none" stroke="#d9b871" stroke-width="1.1" opacity=".95">
        <!-- dome + colonnade, engraved line style -->
        <path d="M95 250 A70 70 0 0 1 235 250"/>
        <path d="M105 250 A60 60 0 0 1 225 250"/>
        <path d="M165 180 v-18 M158 162 h14 M165 162 v-10"/>
        <circle cx="165" cy="149" r="3"/>
        <path d="M80 250 h170 M76 258 h178 M72 266 h186"/>
        ${Array.from({ length: 9 }, (_, i) => {
          const x = 86 + i * 19.75;
          return `<path d="M${x} 270 v62 M${x + 7} 270 v62"/>`;
        }).join("")}
        <path d="M72 336 h186 M66 344 h198 M60 352 h210"/>
        ${Array.from({ length: 14 }, (_, i) => `<path d="M${60 + i * 15} 360 l6 8"/>`).join("")}
        <!-- circuit traces rising from the base -->
        <path d="M60 372 h40 l12 12 h30" opacity=".6"/>
        <path d="M270 372 h-40 l-12 12 h-30" opacity=".6"/>
        <circle cx="142" cy="384" r="2.4" fill="#d9b871"/>
        <circle cx="188" cy="384" r="2.4" fill="#d9b871"/>
      </g>
      <text x="165" y="70" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="9.5" letter-spacing="3" fill="#d9b871">ALEXANDER C. KARP</text>
      <text x="165" y="84" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="9.5" letter-spacing="3" fill="#d9b871">NICHOLAS W. ZAMISKA</text>
      <text x="165" y="430" text-anchor="middle" font-family="Instrument Serif, serif" font-size="22" fill="#efe4c6">The Technological</text>
      <text x="165" y="462" text-anchor="middle" font-family="Instrument Serif, serif" font-size="40" font-style="italic" fill="#efe4c6">Republic</text>
    `,
  },
  {
    title: "Zero to One",
    shortTitle: "Zero to One",
    author: "Peter Thiel with Blake Masters",
    spineAuthor: "Peter Thiel",
    year: 2014,
    publisher: "Crown Business",
    pages: 224,
    thickness: 0.1,
    spine: { bg: "#ece6d6", ink: "#1f3fd1", accent: "#1f3fd1", font: "mono" },
    blurb:
      "Notes on startups, or how to build the future. Doing what we already know takes the world from 1 to n; creating something new takes it from 0 to 1. On secrets, monopolies, definite optimism, and why every great company is built around a truth few people agree with.",
    note: "",
    link: "",
    cover: `
      <rect width="330" height="500" fill="#ece6d6"/>
      <g stroke="#1b1b1b" stroke-width=".6" opacity=".25">
        ${Array.from({ length: 11 }, (_, i) => `<path d="M40 ${120 + i * 26} h250"/>`).join("")}
      </g>
      <text x="40" y="118" font-family="IBM Plex Mono, monospace" font-size="11" fill="#1b1b1b">1</text>
      <text x="40" y="402" font-family="IBM Plex Mono, monospace" font-size="11" fill="#1b1b1b">0</text>
      <!-- a flat line that suddenly breaks upward -->
      <path d="M52 392 C140 392 196 390 214 360 S 250 150 290 118" fill="none" stroke="#1f3fd1" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="290" cy="118" r="6" fill="#1f3fd1"/>
      <text x="40" y="70" font-family="Barlow Condensed, sans-serif" font-weight="600" font-size="46" letter-spacing="1" fill="#1b1b1b">ZERO TO ONE</text>
      <text x="40" y="452" font-family="Instrument Serif, serif" font-style="italic" font-size="19" fill="#1b1b1b">Notes on startups, or how</text>
      <text x="40" y="474" font-family="Instrument Serif, serif" font-style="italic" font-size="19" fill="#1b1b1b">to build the future</text>
      <text x="290" y="474" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="9.5" letter-spacing="2" fill="#1f3fd1">PETER THIEL</text>
    `,
  },
  {
    title: "The Stranger in the Woods",
    shortTitle: "The Stranger in the Woods",
    author: "Michael Finkel",
    spineAuthor: "Michael Finkel",
    year: 2017,
    publisher: "Alfred A. Knopf",
    pages: 224,
    thickness: 0.105,
    spine: { bg: "#2e3b2a", ink: "#e8dfc8", accent: "#b9c98f", font: "serif" },
    blurb:
      "The true story of Christopher Knight, who walked into the Maine woods at twenty and stayed for twenty-seven years without speaking to another person — and what his radical solitude reveals about society, silence, and what it means to live a good life.",
    note: "",
    link: "",
    cover: `
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#c9cfb4"/>
          <stop offset="1" stop-color="#8c9a77"/>
        </linearGradient>
      </defs>
      <rect width="330" height="500" fill="url(#sky)"/>
      ${(() => {
        // three layers of pines, back to front, getting darker
        const layers = [
          { y: 300, h: 110, c: "#6f7f5e", n: 13, s: 3 },
          { y: 360, h: 150, c: "#4a5a40", n: 9, s: 7 },
          { y: 430, h: 210, c: "#2e3b2a", n: 6, s: 11 },
        ];
        let out = "";
        for (const L of layers) {
          let seed = L.s;
          const r = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
          for (let i = 0; i < L.n; i++) {
            const x = (i / (L.n - 1)) * 360 - 15 + (r() - 0.5) * 20;
            const h = L.h * (0.7 + r() * 0.5);
            const w = h * 0.32;
            out += `<path d="M${x} ${L.y - h} L${x + w / 2} ${L.y} L${x - w / 2} ${L.y} Z" fill="${L.c}"/>`;
          }
          out += `<rect x="0" y="${L.y - 2}" width="330" height="${520 - L.y}" fill="${L.c}"/>`;
        }
        return out;
      })()}
      <!-- a single small figure among the trees -->
      <g fill="#e8dfc8">
        <circle cx="210" cy="402" r="2.6"/>
        <rect x="208.4" y="405" width="3.2" height="11" rx="1.2"/>
      </g>
      <text x="165" y="70" text-anchor="middle" font-family="Instrument Serif, serif" font-size="34" fill="#1f281c">The Stranger</text>
      <text x="165" y="104" text-anchor="middle" font-family="Instrument Serif, serif" font-style="italic" font-size="34" fill="#1f281c">in the Woods</text>
      <text x="165" y="134" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="8" letter-spacing="1.6" fill="#1f281c">THE EXTRAORDINARY STORY OF THE LAST TRUE HERMIT</text>
      <text x="165" y="470" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10" letter-spacing="3" fill="#e8dfc8">MICHAEL FINKEL</text>
    `,
  },
];
