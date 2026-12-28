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

    // filters
    const counts = Object.fromEntries(FOLDERS.map((f) => [f.id, PROJECTS.filter((p) => p.folder === f.id).length]));
    $("#filters").innerHTML =
      `<button class="chip is-on" data-f="all" aria-pressed="true">All <sup>${PROJECTS.length}</sup></button>` +
      FOLDERS.map((f) => `<button class="chip" data-f="${f.id}" aria-pressed="false">${f.name} <sup>${counts[f.id]}</sup></button>`).join("");
    $("#filters").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn) return;
      document.querySelectorAll("#filters .chip").forEach((c) => { c.classList.toggle("is-on", c === btn); c.setAttribute("aria-pressed", c === btn); });
      renderTiles(btn.dataset.f);
    });
    renderTiles("all");

    // intro
    $("#intro-lede").textContent = P.profile;
    $("#intro-meta").innerHTML = ['<span class="dot-live"></span>Open to opportunities', esc(P.location), `M.Sc. in AI, graduating ${esc(P.graduating)}`]
      .map((t) => `<span>${t}</span>`)
      .join("");
    $("#intro-links").innerHTML = ["github", "cv", "linkedin", "email"].map((k) => contactLink(k)).join("");
    $("#contact-links").innerHTML = ["email", "phone", "linkedin", "github", "cv"].map((k) => contactLink(k, true)).join("");

    // experience, education, research
    $("#experience-list").innerHTML = P.experience
      .map((x) => {
        const org = x.link ? `<a href="${x.link}" target="_blank" rel="noopener">${esc(x.org)}</a>` : esc(x.org);
        return `<li><span class="when">${esc(x.period)}</span><div><strong>${esc(x.role)}</strong>, ${org}<br />${esc(x.text)}</div></li>`;
      })
      .join("");
    $("#education-list").innerHTML = `<li><div><strong>${esc(P.education.degree)}</strong><br />${esc(P.education.school)}<br />${esc(P.education.spec)}<br /><span class="when">${esc(P.education.period)}</span></div></li>`;
    $("#research-list").innerHTML =
      `<li><div>${esc(P.research.text)}<br /><em>${esc(P.research.title)}</em></div></li>` +
      P.leadership.map((l) => `<li><div>${esc(l)}</div></li>`).join("");

    // skills
    $("#skills-list").innerHTML = [
      ...P.skills.map((s) => [s.group, s.items.join(", ")]),
      ["Spoken languages", P.languages.map((l) => `${l.name} (${l.level.toLowerCase()})`).join(", ")],
    ]
      .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
      .join("");
  }

  // icon paths, 24 × 24
  const ICONS = {
    github: '<path fill="currentColor" d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z"/>',
    linkedin: '<path fill="currentColor" d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05a3.74 3.74 0 0 1 3.37-1.85c3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45z"/>',
    email: '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M3 5.5h18v13H3zM3 6l9 7 9-7"/>',
    phone: '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M5 3h4l2 5-2.5 1.8a12 12 0 0 0 5.7 5.7L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
    cv: '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M6 2.5h8l4.5 4.5v14.5H6zM14 2.5V7h4.5M9 12h6.5M9 15h6.5M9 18h4"/>',
  };

  // `full` shows the address or handle instead of just the name of the service
  function contactLink(kind, full = false) {
    const [label, value, href] = {
      github: ["GitHub", P.github.split("/").pop(), P.github],
      linkedin: ["LinkedIn", "deividas-malaska", P.linkedin],
      email: ["Email", P.email, `mailto:${P.email}`],
      phone: ["Phone", P.phone, `tel:${P.phone.replace(/\s/g, "")}`],
      cv: ["CV", "CV (PDF)", P.cv],
    }[kind];
    const newTab = /^(mailto|tel):/.test(href) ? "" : 'target="_blank" rel="noopener"';
    return `<a class="link" href="${href}" ${newTab}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[kind]}</svg>${esc(full ? value : label)}</a>`;
  }

  // Every project as a picture. Sizes (`tile` in data.js) only apply when all
  // projects are shown: together they fill the grid without gaps.
  function renderTiles(filter) {
    const order = window.TILE_ORDER || [];
    const rank = (p) => (order.includes(p.slug) ? order.indexOf(p.slug) : order.length);
    const list = PROJECTS.filter((p) => filter === "all" || p.folder === filter).sort((a, b) => rank(a) - rank(b));
    $("#bento").innerHTML = list
      .map((p) => {
        const size = filter === "all" && p.tile ? p.tile : "";
        const ext = p.links[0];
        return `
      <article class="tile ${size && `tile-${size}`}">
        ${cover(p, { still: size !== "big", cls: "tile-media" })}
        <h3 class="tile-front">${esc(p.title)}</h3>
        <a class="tile-link" href="#/work/${p.slug}" aria-label="${esc(p.title)}"></a>
        <div class="tile-hover">
          <strong>${esc(p.title)}</strong>
          <p>${esc(p.summary)}</p>
          <div class="tile-actions">
            <span class="tile-btn tile-btn-accent" aria-hidden="true">Read more</span>
            ${ext ? `<a class="tile-btn" href="${ext.url}" target="_blank" rel="noopener" aria-label="${esc(`${p.title}: ${ext.label}`)}">${ext.url.includes("github.com") ? "Code" : "Website"} ↗</a>` : ""}
          </div>
        </div>
      </article>`;
      })
      .join("");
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
})();
