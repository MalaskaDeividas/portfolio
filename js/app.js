/* ==========================================================================
   App: renders the formal view, the project page and the routing between
   the two views.  Routes (hash based, so it works on any static host):
     #/             formal view
     #/fun          bubbles
     #/work/<slug>  project page (opened from either view)
   ========================================================================== */
(function () {
  const P = window.PROFILE;
  const PROJECTS = window.PROJECTS;
  const FOLDERS = window.FOLDERS;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const folderOf = (id) => FOLDERS.find((f) => f.id === id);

  // Order used for numbering + prev/next: grouped by folder, in data order
  const ORDERED = FOLDERS.flatMap((f) => PROJECTS.filter((p) => p.folder === f.id));
  const numberOf = (p) => ORDERED.indexOf(p) + 1;

  function cover(p, { still = false, cls = "" } = {}) {
    if (p.cover) {
      const src = still && p.coverStill ? p.coverStill : p.cover;
      return `<img class="${cls}" src="${src}" alt="${esc(p.title)}: ${esc(p.coverCaption || "screenshot")}" loading="lazy" decoding="async" />`;
    }
    return `<div class="gen-cover ${cls}">${window.coverSVG(p)}</div>`;
  }

  /* ------------------------------------------------------------------ */
  /* Formal view                                                         */
  /* ------------------------------------------------------------------ */
  function renderFormal() {
    const yr = new Date().getFullYear();
    $("#year").textContent = yr;
    document.querySelectorAll(".year").forEach((n) => (n.textContent = yr));

    // marquee
    const words = ["Machine learning", "LLM applications", "Full-stack", "Genetic algorithms", "Forecasting", "GPU rendering", "React · Next.js", "Python · C++ · Rust", "Optimization", "Embedded C"];
    const row = words.map((w) => `<span>${w}</span><span class="mini-orb" aria-hidden="true"></span>`).join("");
    $("#marquee").innerHTML = row + row;

    // featured
    const featured = (window.FEATURED || []).map((slug) => PROJECTS.find((p) => p.slug === slug)).filter(Boolean);
    $("#featured-grid").innerHTML = featured
      .map(
        (p, i) => `
      <a class="feature reveal" href="#/work/${p.slug}" style="--d:${i * 70}ms">
        <div class="feature-media">${cover(p, { cls: "feature-img" })}</div>
        <div class="feature-meta">
          <span class="feature-num">${pad(numberOf(p))}</span>
          <h3 class="feature-title">${esc(p.title)}<span class="ext">.${p.ext}</span></h3>
          <span class="feature-year">${esc(p.year)}</span>
        </div>
        <p class="feature-desc">${esc(p.summary)}</p>
        <span class="feature-cta">Open project <span aria-hidden="true">→</span></span>
      </a>`
      )
      .join("");

    // filters
    const counts = Object.fromEntries(FOLDERS.map((f) => [f.id, PROJECTS.filter((p) => p.folder === f.id).length]));
    $("#filters").innerHTML =
      `<button class="chip is-on" data-f="all" aria-pressed="true">All <sup>${PROJECTS.length}</sup></button>` +
      FOLDERS.map((f) => `<button class="chip" data-f="${f.id}" aria-pressed="false">${f.name} <sup>${counts[f.id]}</sup></button>`).join("");
    $("#filters").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn) return;
      document.querySelectorAll("#filters .chip").forEach((c) => { c.classList.toggle("is-on", c === btn); c.setAttribute("aria-pressed", c === btn); });
      renderIndex(btn.dataset.f);
    });
    renderIndex("all");
    $("#work-count").textContent = `${PROJECTS.length} projects · ${PROJECTS.filter((p) => p.source === "github").length} on GitHub`;

    // about
    $("#about-lede").innerHTML = esc(P.profile).replace("CTO at Auravid", "<em>CTO at Auravid</em>");
    $("#about-kv").innerHTML = [
      ["Studying", "M.Sc. Computer Engineering, AI"],
      ["Graduating", P.graduating],
      ["Based in", P.location],
      ["Languages", P.languages.map((l) => l.name).join(", ")],
    ].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");

    const stats = [
      [PROJECTS.length, "projects in this portfolio"],
      ["4", "ongoing research"],
      ["9", "programming languages"],
      ["5", "spoken languages"],
    ];
    $("#stats").innerHTML = stats.map(([n, l], i) => `<div class="stat reveal" style="--d:${i * 60}ms"><span class="stat-n">${n}</span><span class="stat-l">${l}</span></div>`).join("");

    // experience
    $("#timeline").innerHTML = P.experience
      .map(
        (x, i) => `
      <li class="tl reveal" style="--d:${i * 50}ms">
        <span class="tl-period">${esc(x.period)}</span>
        <div class="tl-main">
          <h3>${esc(x.role)}</h3>
          <span class="tl-org">${x.link ? `<a href="${x.link}" target="_blank" rel="noopener">${esc(x.org)} ↗</a>` : esc(x.org)}</span>
        </div>
        <p class="tl-text">${esc(x.text)}</p>
      </li>`
      )
      .join("");

    $("#edu-degree").textContent = P.education.degree;
    $("#edu-school").textContent = `${P.education.school} · ${P.education.spec}`;
    $("#edu-text").textContent = P.education.text;
    $("#edu-period").textContent = P.education.period;
    $("#research-title").textContent = `“${P.research.title}”`;
    $("#research-text").textContent = P.research.text;
    $("#leadership").innerHTML = P.leadership.map((l) => `<li>${esc(l)}</li>`).join("");

    // skills
    $("#skills-grid").innerHTML =
      P.skills
        .map(
          (s, i) => `
      <div class="skill reveal" style="--d:${i * 50}ms">
        <span class="panel-label">${esc(s.group)}</span>
        <ul class="pills">${s.items.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      </div>`
        )
        .join("") +
      `<div class="skill reveal" style="--d:${P.skills.length * 50}ms">
        <span class="panel-label">Spoken languages</span>
        <ul class="langs">${P.languages.map((l) => `<li><span>${l.name}</span><span class="lvl lvl-${l.level.toLowerCase()}">${l.level}</span></li>`).join("")}</ul>
      </div>`;

    // contact
    $("#contact-mail").href = `mailto:${P.email}`;
    $("#contact-links").innerHTML = [
      ["Email", P.email, `mailto:${P.email}`],
      ["Phone", P.phone, `tel:${P.phone.replace(/\s/g, "")}`],
      ["LinkedIn", "deividas-malaska", P.linkedin],
      ["GitHub", "MalaskaDeividas", P.github],
      ["CV", "Download PDF", P.cv],
    ]
      .map(([k, v, h]) => `<a class="clink" href="${h}" ${h.startsWith("http") ? 'target="_blank" rel="noopener"' : ""} ${k === "CV" ? "download" : ""}><span class="clink-k">${k}</span><span class="clink-v">${esc(v)}</span><span class="clink-a" aria-hidden="true">↗</span></a>`)
      .join("");

    bindHoverPreview();
  }

  function renderIndex(filter) {
    const folders = filter === "all" ? FOLDERS : FOLDERS.filter((f) => f.id === filter);
    $("#index-body").innerHTML = folders
      .map((f) => {
        const list = ORDERED.filter((p) => p.folder === f.id);
        return `
        <div class="index-folder" role="rowgroup">
          <div class="folder-row" role="row"><span class="folder-name">${esc(f.name)}</span><span class="folder-count">${pad(list.length)}</span></div>
          ${list
            .map(
              (p) => `
            <a class="row" role="row" href="#/work/${p.slug}" data-slug="${p.slug}">
              <span class="row-num" role="cell">${pad(numberOf(p))}</span>
              <span class="row-name" role="cell">${esc(p.title)}<span class="ext">.${p.ext}</span>${p.source === "cv" ? '<span class="badge" title="From the CV, code not public">CV</span>' : ""}</span>
              <span class="row-desc col-desc" role="cell">${esc(p.summary)}</span>
              <span class="row-stack col-stack" role="cell">${esc(p.stack.slice(0, 3).join(" · "))}</span>
              <span class="row-year col-year" role="cell">${esc(p.year)}</span>
            </a>`
            )
            .join("")}
        </div>`;
      })
      .join("");
  }

  // a floating thumbnail that follows the cursor over the index rows
  function bindHoverPreview() {
    const box = $("#hover-preview");
    const body = $("#index-body");
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let current = null, tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const loop = () => {
      x += (tx - x) * 0.18; y += (ty - y) * 0.18;
      box.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(loop) : 0;
    };
    body.addEventListener("mousemove", (e) => {
      const row = e.target.closest(".row");
      if (!row) { box.classList.remove("is-on"); current = null; return; }
      if (row.dataset.slug !== current) {
        current = row.dataset.slug;
        const p = PROJECTS.find((q) => q.slug === current);
        box.innerHTML = cover(p, { still: true });
      }
      box.classList.add("is-on");
      tx = e.clientX + 24; ty = e.clientY - 90;
      if (tx + 300 > window.innerWidth) tx = e.clientX - 324;
      if (!raf) raf = requestAnimationFrame(loop);
    });
    body.addEventListener("mouseleave", () => { box.classList.remove("is-on"); current = null; });
  }

  /* ------------------------------------------------------------------ */
  /* Project page                                                        */
  /* ------------------------------------------------------------------ */
  function renderProject(p) {
    const n = numberOf(p), total = ORDERED.length;
    const prev = ORDERED[(n - 2 + total) % total], next = ORDERED[n % total];
    const f = folderOf(p.folder);
    $("#project-crumb").innerHTML = `<span>/work/</span><span>${f.label}/</span><strong>${p.slug}</strong>`;
    $("#project-counter").textContent = `${pad(n)} / ${pad(total)}`;

    const links = p.links.length
      ? p.links.map((l) => `<a class="btn btn-primary btn-sm" href="${l.url}" target="_blank" rel="noopener">${esc(l.label)} <span aria-hidden="true">↗</span></a>`).join("")
      : `<span class="muted">Private / not published</span>`;

    const gallery = (p.gallery || [])
      .map((g) => `<figure class="figure ${g.light ? "figure-light" : ""}"><img src="${g.src}" alt="${esc(g.caption)}" loading="lazy" /><figcaption>${esc(g.caption)}</figcaption></figure>`)
      .join("");

    $("#project-inner").innerHTML = `
      <header class="p-head">
        <span class="p-folder"><span class="mini-orb" aria-hidden="true"></span>${esc(f.name)}</span>
        <h1 class="p-title">${esc(p.title)}<span class="ext">.${p.ext}</span></h1>
        <p class="p-summary">${esc(p.summary)}</p>
      </header>

      <dl class="p-meta">
        <div><dt>Year</dt><dd>${esc(p.year)}</dd></div>
        <div><dt>Context</dt><dd>${esc(p.context)}</dd></div>
        <div><dt>Status</dt><dd>${esc(p.status)}</dd></div>
        <div><dt>Source</dt><dd>${{ github: "Public on GitHub", team: "Team repository, private", private: "Private project, code not public" }[p.source] || "From CV · code not public"}</dd></div>
        <div class="p-meta-wide"><dt>Built with</dt><dd><ul class="pills">${p.stack.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></dd></div>
      </dl>

      <div class="p-links">${links}</div>

      <figure class="figure figure-hero">
        ${cover(p)}
        <figcaption>${esc(p.coverCaption || "Illustration")}</figcaption>
      </figure>

      <div class="p-body">
        <section class="p-sec">
          <h2>Overview</h2>
          <div class="p-text">${p.overview.map((t) => `<p>${esc(t)}</p>`).join("")}</div>
        </section>
        <section class="p-sec">
          <h2>Highlights</h2>
          <ol class="p-list">${p.highlights.map((h, i) => `<li><span>${pad(i + 1)}</span>${esc(h)}</li>`).join("")}</ol>
        </section>
        ${gallery ? `<section class="p-sec p-sec-wide"><h2>Gallery</h2><div class="gallery">${gallery}</div></section>` : ""}
      </div>

      <nav class="pager" aria-label="More projects">
        <a href="#/work/${prev.slug}" class="pager-link"><span class="pager-k">← Previous</span><span class="pager-t">${esc(prev.title)}</span></a>
        <a href="#/work/${next.slug}" class="pager-link pager-next"><span class="pager-k">Next →</span><span class="pager-t">${esc(next.title)}</span></a>
      </nav>`;
  }

  /* ------------------------------------------------------------------ */
  /* Router + view switching                                             */
  /* ------------------------------------------------------------------ */
  let bubbles = null;
  let baseView = "formal";      // the view a project page returns to
  let formalScroll = 0;
  let lastRoute = null;

  function setView(view) {
    document.body.dataset.view = view;
    const fun = view === "fun";
    $("#fun").hidden = !fun;
    $("#main").hidden = fun;
    $("#tab-formal").setAttribute("aria-selected", !fun);
    $("#tab-fun").setAttribute("aria-selected", fun);
    if (fun) {
      if (!bubbles) bubbles = new window.Bubbles($("#arena"), PROJECTS, (p) => (location.hash = `#/work/${p.slug}`));
      bubbles.start();
    } else if (bubbles) bubbles.stop();
  }

  function route() {
    const hash = location.hash || "#/";
    const m = hash.match(/^#\/work\/([\w-]+)/);
    const proj = $("#project");

    if (m) {
      const p = PROJECTS.find((x) => x.slug === m[1]);
      if (!p) { location.hash = "#/"; return; }
      if (lastRoute === "formal") formalScroll = window.scrollY;
      if (!document.body.classList.contains("has-project")) setView(baseView);
      if (bubbles) bubbles.stop();
      renderProject(p);
      $("#project-back").href = baseView === "fun" ? "#/fun" : "#/";
      $("#project-back").lastChild.textContent = baseView === "fun" ? " Back to bubbles" : " Back to work";
      proj.hidden = false;
      document.body.classList.add("has-project");
      requestAnimationFrame(() => proj.classList.add("is-open"));
      proj.scrollTop = 0;
      proj.focus({ preventScroll: true });
      document.title = `${p.title} · Deividas Malaska`;
      lastRoute = "project";
      return;
    }

    // leaving a project page
    if (!proj.hidden) {
      proj.classList.remove("is-open");
      document.body.classList.remove("has-project");
      setTimeout(() => { if (!proj.classList.contains("is-open")) proj.hidden = true; }, 420);
    }
    document.title = "Deividas Malaska · Portfolio";

    if (hash.startsWith("#/fun")) {
      if (lastRoute === "formal") formalScroll = window.scrollY;
      baseView = "fun";
      setView("fun");
      lastRoute = "fun";
    } else {
      baseView = "formal";
      setView("formal");
      if (lastRoute === "project" || lastRoute === "fun") requestAnimationFrame(() => window.scrollTo(0, formalScroll));
      lastRoute = "formal";
    }
    try { localStorage.setItem("pf-view", baseView); } catch (e) {}
  }

  /* ------------------------------------------------------------------ */
  /* Small things                                                        */
  /* ------------------------------------------------------------------ */
  function clock() {
    const el = $("#clock");
    const fmt = new Intl.DateTimeFormat("sv-SE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Stockholm" });
    const tick = () => (el.textContent = `JKPG ${fmt.format(new Date())}`);
    tick();
    setInterval(tick, 15000);
  }

  function reveals() {
    if (!("IntersectionObserver" in window)) { document.querySelectorAll(".reveal").forEach((n) => n.classList.add("is-in")); return; }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    document.querySelectorAll(".reveal").forEach((n) => io.observe(n));
  }

  function scrollLinks() {
    document.addEventListener("click", (e) => {
      const a = e.target.closest("[data-scroll]");
      if (!a) return;
      e.preventDefault();
      const go = () => document.getElementById(a.dataset.scroll).scrollIntoView({ behavior: "smooth", block: "start" });
      if ((location.hash || "#/") !== "#/") { location.hash = "#/"; setTimeout(go, 60); } else go();
    });
    // Esc closes a project page
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && document.body.classList.contains("has-project")) location.hash = baseView === "fun" ? "#/fun" : "#/";
    });
  }

  function topbarShadow() {
    const bar = $("#topbar");
    const on = () => bar.classList.toggle("is-scrolled", window.scrollY > 8);
    window.addEventListener("scroll", on, { passive: true });
    on();
  }

  // boot
  renderFormal();
  clock();
  scrollLinks();
  topbarShadow();
  if (!location.hash) {
    let saved = null;
    try { saved = localStorage.getItem("pf-view"); } catch (e) {}
    if (saved === "fun") history.replaceState(null, "", "#/fun");
  }
  window.addEventListener("hashchange", route);
  route();
  reveals();
})();
