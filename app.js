(() => {
  const $ = (s) => document.querySelector(s);
  const stage = $("#stage"), track = $("#track"), titlesEl = $("#titles"), details = $("#details");

  // ── header ───────────────────────────────────────────
  $("#brand").textContent = SITE.name.toUpperCase();
  $("#tagline").textContent = `[ ${SITE.tagline.toUpperCase()} ]`;
  $("#count").textContent = `[ ${BOOKS.length} ${BOOKS.length === 1 ? "BOOK" : "BOOKS"} ]`;
  document.title = `${SITE.name} — Library`;

  $("#themeToggle").addEventListener("click", () => {
    const root = document.documentElement;
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
  });

  // ── build shelf ──────────────────────────────────────
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const books = [], titles = [];

  BOOKS.forEach((b, i) => {
    const el = document.createElement("button");
    el.className = "book";
    el.setAttribute("aria-label", `${b.title} by ${b.author}`);
    el.style.setProperty("--t", b.thickness || 0.11);
    el.style.setProperty("--bg-spine", b.spine.bg);
    el.style.setProperty("--ink", b.spine.ink);
    el.style.setProperty("--accent", b.spine.accent || b.spine.ink);

    const cover = b.coverImage
      ? `<img src="${esc(b.coverImage)}" alt="" draggable="false">`
      : `<svg viewBox="0 0 330 500" preserveAspectRatio="xMidYMid slice">${b.cover}</svg>`;

    el.innerHTML = `
      <div class="book-3d">
        <div class="face spine f-${b.spine.font || "serif"}">
          <span class="s-author">${esc(b.spineAuthor || b.author)}</span>
          <span class="s-title">${esc(b.shortTitle || b.title)}</span>
          <span class="s-mark">${esc(SITE.mark)}</span>
        </div>
        <div class="face cover">${cover}</div>
        <div class="face back"></div>
        <div class="face fore"></div>
      </div>`;
    el.addEventListener("click", () => { if (!dragMoved) toggle(i); });
    el.addEventListener("mouseenter", () => titles[i].classList.add("is-hover"));
    el.addEventListener("mouseleave", () => titles[i].classList.remove("is-hover"));
    track.appendChild(el);
    books.push(el);

    const t = document.createElement("button");
    t.className = "t";
    t.innerHTML = `${esc(b.title)}<sup>(${esc(b.year)})</sup>`;
    t.addEventListener("click", () => open(i));
    titlesEl.appendChild(t);
    titles.push(t);
  });

  // ── open / close ─────────────────────────────────────
  let active = -1, followUntil = 0;

  function open(i) {
    if (i < 0 || i >= books.length) return;
    books.forEach((b, j) => b.classList.toggle("is-open", j === i));
    titles.forEach((t, j) => t.classList.toggle("is-active", j === i));
    active = i;
    followUntil = performance.now() + 1100;
    renderDetails(BOOKS[i], i);
  }
  function close() {
    books.forEach((b) => b.classList.remove("is-open"));
    titles.forEach((t) => t.classList.remove("is-active"));
    active = -1;
    details.innerHTML = "";
  }
  const toggle = (i) => (active === i ? close() : open(i));

  function renderDetails(b, i) {
    const n = String(i + 1).padStart(2, "0");
    details.innerHTML = `
      <div class="meta">
        <span class="no">No. ${n} / ${String(BOOKS.length).padStart(2, "0")}</span>
        <h2>${esc(b.title)}</h2>
        <b>${esc(b.author)}</b><br>
        ${esc(b.publisher)} · ${esc(b.year)} · ${esc(b.pages)} pp.
        ${b.link ? `<br><a class="link" href="${esc(b.link)}" target="_blank" rel="noopener">[ More ↗ ]</a>` : ""}
      </div>
      <div>
        <span class="k">About</span>
        <p>${esc(b.blurb)}</p>
        <span class="k">Why it stayed with me</span>
        <p class="note ${b.note ? "" : "empty"}">${b.note ? esc(b.note) : "A note on why this book shaped you goes here — edit it in books.js."}</p>
      </div>`;
  }

  // ── horizontal scrolling (wheel / drag / touch) ──────
  let target = 0, current = 0, max = 0, titleCur = 0;
  let dragging = false, dragMoved = false, startX = 0, startTarget = 0;

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  stage.addEventListener("wheel", (e) => {
    if (max <= 0) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const next = clamp(target + d, 0, max);
    if (next !== target) { e.preventDefault(); target = next; followUntil = 0; }
  }, { passive: false });

  stage.addEventListener("pointerdown", (e) => {
    dragging = true; dragMoved = false; startX = e.clientX; startTarget = target;
  });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 6) {
      dragMoved = true; stage.classList.add("dragging"); followUntil = 0;
    }
    if (dragMoved) target = clamp(startTarget - dx * 1.4, 0, max);
  });
  window.addEventListener("pointerup", () => {
    dragging = false; stage.classList.remove("dragging");
    setTimeout(() => (dragMoved = false), 0);
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") open(active < 0 ? 0 : Math.min(books.length - 1, active + 1));
    else if (e.key === "ArrowLeft") open(active < 0 ? 0 : Math.max(0, active - 1));
    else if (e.key === "Escape") close();
  });

  // ── animation loop ───────────────────────────────────
  function frame(now) {
    const stageW = stage.clientWidth;
    const trackW = track.scrollWidth;
    max = Math.max(0, trackW - stageW);

    if (active >= 0 && now < followUntil && max > 0) {
      const b = books[active];
      target = clamp(b.offsetLeft - 48, 0, max);
    }
    target = clamp(target, 0, max);
    current += (target - current) * 0.1;
    if (Math.abs(target - current) < 0.05) current = target;

    // center the shelf when it fits, otherwise scroll it
    const x = max > 0 ? -current : (stageW - trackW) / 2;
    track.style.transform = `translate3d(${x}px,0,0)`;

    // titles row follows the shelf (or the active title when the shelf fits)
    const tMax = Math.max(0, titlesEl.scrollWidth - titlesEl.parentElement.clientWidth);
    let tTarget;
    if (max > 0) tTarget = (current / max) * tMax;
    else if (active >= 0) tTarget = clamp(titles[active].offsetLeft - 16, 0, tMax);
    else tTarget = 0;
    titleCur += (tTarget - titleCur) * 0.1;
    titlesEl.style.transform = `translate3d(${-titleCur}px,0,0)`;

    requestAnimationFrame(frame);
  }

  open(0);
  requestAnimationFrame(frame);
})();
