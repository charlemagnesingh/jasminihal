# Jasmine & Nihal

Plain HTML/CSS/JS with no build step, hosted on GitHub Pages.

| Tab | Folder | Edit |
|---|---|---|
| Nihal's Bookshelf | `bookshelf/` | `bookshelf/books.js` |
| Jasmine's Bookshelf | `jasmine-bookshelf/` | `jasmine-bookshelf/books.js` |
| Travel | `travel/` | add `<li>` items in `travel/index.html` |
| Art | `art/` | add `<li>` items in `art/index.html` |
| Entertainment | `entertainment/` | add `<li>` items in `entertainment/index.html` |
| Skills to Be Acquired | `skills/` | add `<li>` items in `skills/index.html` |

Both bookshelves share the same code (`bookshelf/styles.css` and `bookshelf/app.js`); each has its own `books.js`.
The homepage, Travel and Art share `site.css`. To add a tab, add a link in the `<nav class="tabs">` of `index.html`, `travel/index.html`, `art/index.html`, `entertainment/index.html` and `skills/index.html`.

Run locally: `python3 -m http.server 8000` and visit http://localhost:8000.
