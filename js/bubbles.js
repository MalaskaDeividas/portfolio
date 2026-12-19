/* ==========================================================================
   Fun view: project bubbles with simple 2D physics.
   - bubbles drift, bounce off walls and off each other (elastic collisions)
   - drag & throw with mouse or touch; a short click/tap opens the project
   - the cursor gently pushes bubbles away
   ========================================================================== */
(function () {
  const RESTITUTION = 0.92;
  const WALL_RESTITUTION = 0.86;
  const MAX_SPEED = 900;       // px / s
  const CLICK_MOVE = 7;        // px moved before a press counts as a drag
  const CLICK_TIME = 380;      // ms

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  class Bubbles {
    constructor(arena, projects, onOpen) {
      this.arena = arena;
      this.projects = projects;
      this.onOpen = onOpen;
      this.items = [];
      this.running = false;
      this.pointer = { x: -9999, y: -9999, inside: false };
      this.drag = null;
      this.last = 0;
      this.w = 0;
      this.h = 0;
      this._tick = this.tick.bind(this);
      this.build();
      this.bindPointer();
      this.ro = new ResizeObserver(() => this.layout());
      this.ro.observe(arena);
    }

    build() {
      const frag = document.createDocumentFragment();
      this.projects.forEach((p, i) => {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "bubble";
        el.setAttribute("aria-label", `${p.title}: open project`);
        // a spread of purples, from blue-violet to orchid
        const hue = 252 + ((i * 37) % 44);
        const light = 52 + ((i * 13) % 16);
        el.style.setProperty("--h", hue);
        el.style.setProperty("--l", light + "%");
        el.innerHTML = `<span class="bubble-skin"><span class="bubble-title">${p.title}</span></span>`;
        el.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); this.onOpen(p); }
        });
        frag.appendChild(el);
        this.items.push({ p, el, x: 0, y: 0, vx: 0, vy: 0, r: 40, m: 1, wander: Math.random() * Math.PI * 2, pulse: 0, placed: false });
      });
      this.arena.appendChild(frag);
    }

    layout() {
      const rect = this.arena.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const oldW = this.w, oldH = this.h;
      this.w = rect.width;
      this.h = rect.height;

      // Size bubbles so together they fill ~44% of the arena (less on phones)
      const fill = this.w < 640 ? 0.5 : 0.44;
      const sumW2 = this.items.reduce((s, b) => s + b.p.weight * b.p.weight, 0);
      const base = Math.sqrt((this.w * this.h * fill) / (Math.PI * sumW2));
      const minR = this.w < 640 ? 38 : 52;
      const maxR = Math.min(this.w, this.h) * 0.24;

      this.items.forEach((b) => {
        b.r = Math.max(minR, Math.min(maxR, base * b.p.weight));
        b.m = b.r * b.r;
        const size = b.r * 2;
        b.el.style.width = size + "px";
        b.el.style.height = size + "px";
        const fs = Math.max(11.5, Math.min(26, b.r * 0.2 * (b.p.title.length > 18 ? 0.86 : 1)));
        b.el.style.setProperty("--fs", fs + "px");
      });

      if (!this.items[0].placed) this.scatter();
      else if (oldW && oldH) {
        this.items.forEach((b) => {
          b.x = (b.x / oldW) * this.w;
          b.y = (b.y / oldH) * this.h;
          this.clamp(b);
        });
      }
      this.render();
    }

    scatter() {
      // Place largest first, try to avoid overlaps
      const order = [...this.items].sort((a, b) => b.r - a.r);
      order.forEach((b) => {
        let best = null, bestScore = -Infinity;
        for (let t = 0; t < 60; t++) {
          const x = b.r + Math.random() * (this.w - 2 * b.r);
          const y = b.r + Math.random() * (this.h - 2 * b.r);
          let score = Infinity;
          for (const o of this.items) {
            if (!o.placed || o === b) continue;
            score = Math.min(score, Math.hypot(o.x - x, o.y - y) - o.r - b.r);
          }
          if (score > bestScore) { bestScore = score; best = { x, y }; }
          if (score > 12) break;
        }
        b.x = best.x; b.y = best.y; b.placed = true;
        const a = Math.random() * Math.PI * 2, s = reduceMotion ? 8 : 40 + Math.random() * 60;
        b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s;
      });
    }

    clamp(b) {
      b.x = Math.max(b.r, Math.min(this.w - b.r, b.x));
      b.y = Math.max(b.r, Math.min(this.h - b.r, b.y));
    }

    bindPointer() {
      const local = (e) => {
        const r = this.arena.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };

      this.arena.addEventListener("pointerdown", (e) => {
        const el = e.target.closest(".bubble");
        if (!el || (e.pointerType === "mouse" && e.button !== 0)) return;
        const b = this.items.find((i) => i.el === el);
        const pt = local(e);
        el.setPointerCapture(e.pointerId);
        el.classList.add("is-dragging");
        this.drag = { b, id: e.pointerId, ox: b.x - pt.x, oy: b.y - pt.y, sx: pt.x, sy: pt.y, t0: performance.now(), moved: 0, hist: [{ x: pt.x, y: pt.y, t: performance.now() }] };
        b.vx = b.vy = 0;
      });

      this.arena.addEventListener("pointermove", (e) => {
        const pt = local(e);
        this.pointer.x = pt.x; this.pointer.y = pt.y; this.pointer.inside = true;
        const d = this.drag;
        if (!d || d.id !== e.pointerId) return;
        d.moved = Math.max(d.moved, Math.hypot(pt.x - d.sx, pt.y - d.sy));
        d.b.x = pt.x + d.ox;
        d.b.y = pt.y + d.oy;
        this.clamp(d.b);
        const now = performance.now();
        d.hist.push({ x: pt.x, y: pt.y, t: now });
        while (d.hist.length > 2 && now - d.hist[0].t > 90) d.hist.shift();
      });

      const end = (e) => {
        const d = this.drag;
        if (!d || d.id !== e.pointerId) return;
        d.b.el.classList.remove("is-dragging");
        const dt = performance.now() - d.t0;
        if (e.type === "pointerup" && d.moved < CLICK_MOVE && dt < CLICK_TIME) {
          this.drag = null;
          this.onOpen(d.b.p);
          return;
        }
        // throw velocity from recent pointer history
        const h = d.hist, a = h[0], z = h[h.length - 1], span = (z.t - a.t) / 1000;
        if (span > 0.004) {
          d.b.vx = (z.x - a.x) / span;
          d.b.vy = (z.y - a.y) / span;
          this.limit(d.b);
        }
        d.b.pulse = 1;
        this.drag = null;
      };
      this.arena.addEventListener("pointerup", end);
      this.arena.addEventListener("pointercancel", end);
      this.arena.addEventListener("pointerleave", () => (this.pointer.inside = false));
    }

    limit(b) {
      const s = Math.hypot(b.vx, b.vy);
      if (s > MAX_SPEED) { b.vx *= MAX_SPEED / s; b.vy *= MAX_SPEED / s; }
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.layout();
      this.last = performance.now();
      requestAnimationFrame(this._tick);
    }

    stop() { this.running = false; }

    tick(now) {
      if (!this.running) return;
      let dt = Math.min(0.033, (now - this.last) / 1000);
      this.last = now;
      if (document.hidden) dt = 0;
      const steps = 2;
      for (let s = 0; s < steps; s++) this.step(dt / steps);
      this.render();
      requestAnimationFrame(this._tick);
    }

    step(dt) {
      if (!dt) return;
      const items = this.items, drag = this.drag && this.drag.b;
      const drift = reduceMotion ? 4 : 26;
      const cruise = reduceMotion ? 10 : 55;

      for (const b of items) {
        if (b === drag) continue;
        // slow wandering force keeps things alive
        b.wander += (Math.random() - 0.5) * 1.6 * dt;
        b.vx += Math.cos(b.wander) * drift * dt;
        b.vy += Math.sin(b.wander) * drift * dt;

        // cursor gently pushes bubbles away
        if (this.pointer.inside && !this.drag) {
          const dx = b.x - this.pointer.x, dy = b.y - this.pointer.y;
          const dist = Math.hypot(dx, dy), reach = b.r + 70;
          if (dist < reach && dist > 0.01) {
            const f = (1 - dist / reach) * 900 * dt;
            b.vx += (dx / dist) * f;
            b.vy += (dy / dist) * f;
          }
        }

        // ease toward a cruising speed: fast bubbles slow down, still ones wake up
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > cruise) { const k = Math.pow(0.55, dt); b.vx *= k; b.vy *= k; }
        else if (sp < cruise * 0.35) { b.vx += Math.cos(b.wander) * cruise * dt; b.vy += Math.sin(b.wander) * cruise * dt; }

        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // walls
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * WALL_RESTITUTION; b.pulse = Math.max(b.pulse, Math.min(1, Math.abs(b.vx) / 400)); }
        else if (b.x > this.w - b.r) { b.x = this.w - b.r; b.vx = -Math.abs(b.vx) * WALL_RESTITUTION; b.pulse = Math.max(b.pulse, Math.min(1, Math.abs(b.vx) / 400)); }
        if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy) * WALL_RESTITUTION; b.pulse = Math.max(b.pulse, Math.min(1, Math.abs(b.vy) / 400)); }
        else if (b.y > this.h - b.r) { b.y = this.h - b.r; b.vy = -Math.abs(b.vy) * WALL_RESTITUTION; b.pulse = Math.max(b.pulse, Math.min(1, Math.abs(b.vy) / 400)); }

        b.pulse = Math.max(0, b.pulse - dt * 3);
      }

      // bubble-bubble collisions
      for (let i = 0; i < items.length; i++) {
        const a = items[i];
        for (let j = i + 1; j < items.length; j++) {
          const b = items[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const min = a.r + b.r;
          const d2 = dx * dx + dy * dy;
          if (d2 >= min * min) continue;
          const d = Math.sqrt(d2) || 0.01;
          const nx = dx / d, ny = dy / d;
          const overlap = min - d;

          // the dragged bubble behaves like an immovable object
          const ima = a === drag ? 0 : 1 / a.m;
          const imb = b === drag ? 0 : 1 / b.m;
          const isum = ima + imb;
          if (!isum) continue;

          a.x -= nx * overlap * (ima / isum);
          a.y -= ny * overlap * (ima / isum);
          b.x += nx * overlap * (imb / isum);
          b.y += ny * overlap * (imb / isum);

          // relative velocity along the normal (dragged bubble moves with the pointer)
          const avx = a === drag ? 0 : a.vx, avy = a === drag ? 0 : a.vy;
          const bvx = b === drag ? 0 : b.vx, bvy = b === drag ? 0 : b.vy;
          const rel = (bvx - avx) * nx + (bvy - avy) * ny;
          if (rel < 0) {
            const jimp = (-(1 + RESTITUTION) * rel) / isum;
            if (a !== drag) { a.vx -= jimp * ima * nx; a.vy -= jimp * ima * ny; }
            if (b !== drag) { b.vx += jimp * imb * nx; b.vy += jimp * imb * ny; }
            const hit = Math.min(1, -rel / 350);
            a.pulse = Math.max(a.pulse, hit);
            b.pulse = Math.max(b.pulse, hit);
          }
          if (a === drag) { b.vx += nx * 120 * dt * 60 * 0.02; b.vy += ny * 120 * dt * 60 * 0.02; }
          if (b === drag) { a.vx -= nx * 120 * dt * 60 * 0.02; a.vy -= ny * 120 * dt * 60 * 0.02; }
        }
      }
      for (const b of items) { if (b !== drag) { this.limit(b); this.clamp(b); } }
    }

    render() {
      for (const b of this.items) {
        b.el.style.transform = `translate3d(${(b.x - b.r).toFixed(2)}px, ${(b.y - b.r).toFixed(2)}px, 0)`;
        b.el.style.setProperty("--pulse", b.pulse.toFixed(3));
      }
    }
  }

  window.Bubbles = Bubbles;
})();
