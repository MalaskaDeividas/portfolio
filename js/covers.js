/* ==========================================================================
   Generative covers.
   Projects without a screenshot get an abstract purple illustration that
   hints at what the project does (a Pareto front, a Gantt chart, a circuit…).
   Deterministic: the same project always draws the same cover.
   ========================================================================== */
(function () {
  const W = 800, H = 500;

  function rng(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h += 0x6d2b79f5; let t = h;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const P = ["#c4b5fd", "#a78bfa", "#8b5cf6", "#7c3aed", "#6d28d9", "#e9d5ff"];
  const f = (n) => n.toFixed(1);

  const motifs = {
    orbit(r) {
      let s = "";
      for (let i = 0; i < 7; i++) s += `<ellipse cx="400" cy="250" rx="${80 + i * 38}" ry="${18 + i * 9}" fill="none" stroke="${P[i % 4]}" stroke-opacity="${0.75 - i * 0.09}" stroke-width="${2 - i * 0.2}"/>`;
      s += `<circle cx="400" cy="250" r="58" fill="#05030a" stroke="#e9d5ff" stroke-opacity=".7" stroke-width="2"/>`;
      return s;
    },
    pareto(r) {
      let s = "", d = "M";
      for (let i = 0; i <= 40; i++) { const x = 110 + i * 15, y = 90 + 300 * Math.pow(1 - i / 40, 2.2); d += `${f(x)},${f(y)} `; }
      s += `<path d="${d}" fill="none" stroke="#c4b5fd" stroke-width="2" stroke-dasharray="4 6"/>`;
      for (let i = 0; i < 90; i++) {
        const t = r(), x = 110 + t * 600, y = 90 + 300 * Math.pow(1 - t, 2.2) + r() * 140 * r() + 8;
        s += `<circle cx="${f(x)}" cy="${f(Math.min(y, 440))}" r="${f(3 + r() * 4)}" fill="${P[Math.floor(r() * 4)]}" fill-opacity="${f(0.35 + r() * 0.5)}"/>`;
      }
      for (let i = 0; i < 9; i++) { const t = i / 8; s += `<circle cx="${f(110 + t * 600)}" cy="${f(90 + 300 * Math.pow(1 - t, 2.2))}" r="7" fill="#e9d5ff"/>`; }
      s += `<path d="M90 70 V450 H730" fill="none" stroke="#a78bfa" stroke-opacity=".35"/>`;
      return s;
    },
    gantt(r) {
      let s = "";
      for (let row = 0; row < 8; row++) {
        let x = 90 + r() * 30;
        while (x < 690) {
          const w = 30 + r() * 110;
          s += `<rect x="${f(x)}" y="${85 + row * 44}" width="${f(Math.min(w, 710 - x))}" height="30" rx="6" fill="${P[Math.floor(r() * 5)]}" fill-opacity="${f(0.35 + r() * 0.6)}"/>`;
          x += w + 6 + r() * 30;
        }
      }
      return s;
    },
    lattice(r) {
      let s = "";
      for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) {
        const x = 140 + i * 65, y = 90 + j * 64, on = r() > 0.55;
        s += `<rect x="${x}" y="${y}" width="46" height="46" rx="10" fill="${on ? P[Math.floor(r() * 3)] : "none"}" fill-opacity="${on ? 0.8 : 0}" stroke="#a78bfa" stroke-opacity=".4"/>`;
      }
      return s;
    },
    circuit(r) {
      let s = `<rect x="320" y="170" width="160" height="160" rx="12" fill="#1a1029" stroke="#c4b5fd" stroke-width="2"/>`;
      for (let i = 0; i < 8; i++) {
        const o = 185 + i * 18;
        s += `<path d="M320 ${o} H${f(200 - r() * 100)} V${f(o + (r() - 0.5) * 120)}" fill="none" stroke="#a78bfa" stroke-opacity=".7" stroke-width="2"/>`;
        s += `<path d="M480 ${o} H${f(600 + r() * 100)} V${f(o + (r() - 0.5) * 120)}" fill="none" stroke="#8b5cf6" stroke-opacity=".7" stroke-width="2"/>`;
        s += `<path d="M${o + 0} 170 V${f(90 - r() * 40)}" fill="none" stroke="#c4b5fd" stroke-opacity=".5" stroke-width="2"/>`;
      }
      s += `<circle cx="400" cy="250" r="16" fill="#e9d5ff"><animate attributeName="fill-opacity" values="1;.2;1" dur="1.6s" repeatCount="indefinite"/></circle>`;
      return s;
    },
    graph(r) {
      const pts = Array.from({ length: 16 }, () => [110 + r() * 580, 80 + r() * 340]);
      let s = "";
      pts.forEach((p, i) => {
        const near = pts.map((q, j) => [Math.hypot(p[0] - q[0], p[1] - q[1]), j]).sort((a, b) => a[0] - b[0]).slice(1, 3);
        near.forEach(([, j]) => (s += `<line x1="${f(p[0])}" y1="${f(p[1])}" x2="${f(pts[j][0])}" y2="${f(pts[j][1])}" stroke="#a78bfa" stroke-opacity=".5" stroke-width="2"/>`));
      });
      pts.forEach((p, i) => (s += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${i === 0 ? 14 : 8}" fill="${i === 0 ? "#e9d5ff" : P[i % 4]}"/>`));
      return s;
    },
    flow(r) {
      let s = "";
      const xs = [110, 270, 430, 590];
      xs.forEach((x, i) => {
        s += `<rect x="${x}" y="215" width="110" height="70" rx="14" fill="#1a1029" stroke="${P[i]}" stroke-width="2"/>`;
        s += `<circle cx="${x + 55}" cy="250" r="12" fill="${P[i]}"/>`;
        if (i < 3) s += `<path d="M${x + 110} 250 H${x + 160}" stroke="#c4b5fd" stroke-width="2" marker-end="url(#arrow)"/>`;
      });
      return s;
    },
    wave(r) {
      let s = "";
      for (let k = 0; k < 9; k++) {
        let d = "M60," + (250 + k * 4);
        for (let x = 60; x <= 740; x += 10) d += ` L${x},${f(250 + Math.sin(x / (40 + k * 6) + k) * (30 + k * 12) * Math.sin(x / 230))}`;
        s += `<path d="${d}" fill="none" stroke="${P[k % 5]}" stroke-opacity="${f(0.9 - k * 0.08)}" stroke-width="2"/>`;
      }
      return s;
    },
    chat(r) {
      const b = (x, y, w, h, c, right) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="${c}" fill-opacity="${right ? 0.9 : 0.25}" stroke="#c4b5fd" stroke-opacity=".5"/>`;
      return b(110, 90, 360, 70, "#a78bfa") + b(330, 185, 360, 70, "#8b5cf6", 1) + b(110, 280, 300, 70, "#a78bfa") + b(400, 375, 290, 50, "#7c3aed", 1) +
        [0, 1, 2].map((i) => `<circle cx="${160 + i * 26}" cy="315" r="7" fill="#e9d5ff"><animate attributeName="opacity" values=".2;1;.2" dur="1.2s" begin="${i * 0.2}s" repeatCount="indefinite"/></circle>`).join("");
    },
    mail(r) {
      let s = "";
      [[120, 120, 1], [300, 190, 0.7], [480, 120, 0.5]].forEach(([x, y, o], i) => {
        s += `<rect x="${x}" y="${y}" width="200" height="130" rx="12" fill="#1a1029" stroke="${P[i]}" stroke-width="2" opacity="${o + 0.3}"/>`;
        s += `<path d="M${x} ${y} L${x + 100} ${y + 75} L${x + 200} ${y}" fill="none" stroke="${P[i]}" stroke-width="2"/>`;
      });
      ["#e9d5ff", "#a78bfa", "#7c3aed"].forEach((c, i) => (s += `<rect x="${200 + i * 150}" y="380" width="120" height="26" rx="13" fill="${c}" fill-opacity=".8"/>`));
      return s;
    },
    forecast(r) {
      let d = "M80,320", y = 320, s = "";
      const pts = [];
      for (let x = 80; x <= 460; x += 20) { y += (r() - 0.55) * 34; y = Math.max(120, Math.min(400, y)); d += ` L${x},${f(y)}`; pts.push([x, y]); }
      s += `<path d="${d}" fill="none" stroke="#c4b5fd" stroke-width="3"/>`;
      let up = `M460,${f(y)}`, lo = ``, mid = `M460,${f(y)}`, yy = y;
      const band = [];
      for (let x = 480; x <= 720; x += 20) { yy -= 6 + r() * 6; const w = (x - 460) * 0.35; band.push([x, yy, w]); mid += ` L${x},${f(yy)}`; }
      up += band.map(([x, v, w]) => ` L${x},${f(v - w)}`).join("");
      lo = band.reverse().map(([x, v, w]) => ` L${x},${f(v + w)}`).join("");
      s += `<path d="${up}${lo} Z" fill="#8b5cf6" fill-opacity=".25"/>`;
      s += `<path d="${mid}" fill="none" stroke="#e9d5ff" stroke-width="3" stroke-dasharray="8 8"/>`;
      s += `<line x1="460" y1="70" x2="460" y2="440" stroke="#a78bfa" stroke-opacity=".4" stroke-dasharray="3 6"/>`;
      return s;
    },
    candles(r) {
      let s = "", y = 260;
      for (let i = 0; i < 22; i++) {
        const x = 90 + i * 29, o = y; y += (r() - 0.45) * 40; y = Math.max(120, Math.min(380, y));
        const hi = Math.min(o, y) - r() * 30, lo = Math.max(o, y) + r() * 30, up = y < o;
        s += `<line x1="${x + 9}" y1="${f(hi)}" x2="${x + 9}" y2="${f(lo)}" stroke="#a78bfa" stroke-opacity=".6"/>`;
        s += `<rect x="${x}" y="${f(Math.min(o, y))}" width="18" height="${f(Math.max(4, Math.abs(o - y)))}" rx="3" fill="${up ? "#c4b5fd" : "#6d28d9"}"/>`;
      }
      return s;
    },
    swarm(r) {
      let s = "";
      for (let k = 0; k < 6; k++) {
        let d = `M${f(100 + r() * 60)},${f(100 + r() * 300)}`;
        for (let i = 1; i < 8; i++) d += ` Q${f(150 + i * 70 + r() * 40)},${f(80 + r() * 340)} ${f(170 + i * 75)},${f(230 + (r() - 0.5) * (300 - i * 34))}`;
        s += `<path d="${d}" fill="none" stroke="${P[k % 5]}" stroke-opacity=".55" stroke-width="2"/>`;
      }
      for (let i = 0; i < 60; i++) s += `<circle cx="${f(560 + (r() - 0.5) * 220 * r())}" cy="${f(250 + (r() - 0.5) * 220 * r())}" r="${f(2 + r() * 4)}" fill="#e9d5ff" fill-opacity="${f(0.4 + r() * 0.6)}"/>`;
      return s;
    },
    radio(r) {
      let s = "";
      for (let i = 0; i < 60; i++) {
        const h = 20 + Math.abs(Math.sin(i * 0.4) * 120 * r()) + r() * 40, ad = i > 22 && i < 36;
        s += `<rect x="${100 + i * 10}" y="${f(250 - h / 2)}" width="6" height="${f(h)}" rx="3" fill="${ad ? "#3b2a55" : P[i % 3]}"/>`;
      }
      s += `<rect x="318" y="90" width="144" height="320" rx="16" fill="none" stroke="#e9d5ff" stroke-dasharray="6 8" stroke-width="2"/>`;
      s += `<text x="390" y="440" text-anchor="middle" font-family="Inter Tight, sans-serif" font-size="18" letter-spacing="4" fill="#c4b5fd">SKIP</text>`;
      return s;
    },
    bolt(r) {
      let s = "";
      for (let i = 0; i < 24; i++) {
        const h = 60 + (Math.sin(i / 3.6) + 1) * 110 + r() * 30, cheap = h < 130;
        s += `<rect x="${100 + i * 25}" y="${f(430 - h)}" width="17" height="${f(h)}" rx="4" fill="${cheap ? "#e9d5ff" : "#6d28d9"}" fill-opacity="${cheap ? 0.95 : 0.6}"/>`;
      }
      s += `<path d="M420 70 L360 210 H410 L370 330 L470 170 H420 L460 70 Z" fill="#c4b5fd" stroke="#05030a" stroke-width="4"/>`;
      return s;
    },
    grid(r) {
      let s = "";
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
        const x = 110 + i * 150, y = 85 + j * 115, booked = r() > 0.6;
        s += `<rect x="${x}" y="${y}" width="130" height="95" rx="14" fill="${booked ? "#8b5cf6" : "#1a1029"}" fill-opacity="${booked ? 0.75 : 1}" stroke="#a78bfa" stroke-opacity=".45"/>`;
        s += `<rect x="${x + 18}" y="${y + 18}" width="${f(40 + r() * 50)}" height="10" rx="5" fill="#e9d5ff" fill-opacity=".7"/>`;
      }
      s += `<text x="680" y="460" text-anchor="end" font-family="Instrument Serif, serif" font-style="italic" font-size="56" fill="#e9d5ff" fill-opacity=".85">404</text>`;
      return s;
    },
    chip: null, collage: null, terrain: null, bars: null,
  };

  function nodes(r) {
    let s = "";
    for (let i = 0; i < 40; i++) s += `<circle cx="${f(80 + r() * 640)}" cy="${f(60 + r() * 380)}" r="${f(4 + r() * 30)}" fill="${P[Math.floor(r() * 5)]}" fill-opacity="${f(0.15 + r() * 0.5)}"/>`;
    return s;
  }

  window.coverSVG = function (project) {
    const r = rng(project.slug);
    const draw = motifs[project.motif] || nodes;
    const id = "g" + project.slug.replace(/[^a-z0-9]/gi, "");
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Abstract illustration for ${project.title}" preserveAspectRatio="xMidYMid slice">
<defs>
  <radialGradient id="${id}b" cx="${f(30 + r() * 40)}%" cy="${f(30 + r() * 30)}%" r="75%"><stop offset="0" stop-color="#3b1d6e"/><stop offset=".55" stop-color="#140c22"/><stop offset="1" stop-color="#07050c"/></radialGradient>
  <pattern id="${id}p" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#c4b5fd" stroke-opacity=".06"/></pattern>
  <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#c4b5fd"/></marker>
</defs>
<rect width="${W}" height="${H}" fill="url(#${id}b)"/>
<rect width="${W}" height="${H}" fill="url(#${id}p)"/>
${draw(r)}
</svg>`;
  };
})();
