/*
 * Sections open inside the room: a panel slides up over the 3D scene (which stays
 * visible, blurred, behind it) and shows the section's page in a frame.
 * The address bar follows along (#nihal, #travel, …), so links and the back button work.
 * This is a plain script, so the sections still open if the 3D scene can't start.
 */
(function () {
  const SECTIONS = {
    nihal: { title: "Nihal's Bookshelf", src: "bookshelf/" },
    jasmine: { title: "Jasmine's Bookshelf", src: "jasmine-bookshelf/" },
    travel: { title: "Travel", src: "travel/" },
    art: { title: "Art", src: "art/" },
    skills: { title: "Skills to Be Acquired", src: "skills/" },
    music: { title: "Music", src: "entertainment/#music" },
    movies: { title: "Movies", src: "entertainment/#movies" },
    tv: { title: "TV Shows", src: "entertainment/#tv" },
  };
  const panel = document.getElementById("panel");
  const frames = document.getElementById("panelFrames");
  const loaded = {}; // one frame per page, kept so a section reopens instantly
  let current = null, pushed = false;

  const keyFromHash = () => { const k = location.hash.slice(1); return SECTIONS[k] ? k : null; };

  function show(key) {
    const s = SECTIONS[key];
    const page = s.src.split("#")[0], anchor = s.src.split("#")[1];
    let f = loaded[page];
    if (!f) {
      f = document.createElement("iframe");
      f.title = s.title; f.src = s.src;
      frames.appendChild(f); loaded[page] = f;
    } else if (anchor) {
      try { f.contentWindow.location.replace(page + "#" + anchor); } catch (e) { f.src = s.src; }
    }
    for (const other of frames.children) other.hidden = other !== f;
    panel.setAttribute("aria-label", s.title);
    current = key;
    panel.hidden = false;
    requestAnimationFrame(() => panel.classList.add("open"));
    setTimeout(() => { try { f.contentWindow.focus(); } catch (e) {} }, 350);
    if (Panel.onopen) Panel.onopen(key);
  }

  function hide() {
    if (!current) return;
    current = null;
    panel.classList.remove("open");
    setTimeout(() => { if (!current) panel.hidden = true; }, 450);
    if (Panel.onclose) Panel.onclose();
  }

  const Panel = {
    SECTIONS,
    get current() { return current; },
    /** Open a section from inside the room (adds a history entry, so Back closes it). */
    open(key) { if (!SECTIONS[key] || key === current) return; pushed = true; location.hash = key; },
    /** Back to the room. */
    close() {
      if (!current) return;
      if (pushed) { pushed = false; history.back(); }
      else { history.replaceState(null, "", "#inside"); hide(); }
    },
    onopen: null,
    onclose: null,
  };
  window.Panel = Panel;

  addEventListener("hashchange", () => {
    const k = keyFromHash();
    if (k) show(k);
    else { pushed = false; hide(); }
  });
  document.getElementById("panelClose").addEventListener("click", () => Panel.close());
  addEventListener("keydown", (e) => { if (e.key === "Escape") Panel.close(); });
  // Escape pressed while the page inside the frame has focus
  addEventListener("message", (e) => { if (e.origin === location.origin && e.data === "close-panel") Panel.close(); });

  // opened straight from a link such as …/#travel
  const first = keyFromHash();
  if (first) show(first);
})();
