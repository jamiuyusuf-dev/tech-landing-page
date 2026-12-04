// Match-day effects. Delete the script tag in index.html to switch them all off.
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = s => document.querySelector(s);
  const el = (parent, cls, html = "", tag = "div") => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; parent.append(e); return e; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const rand = (a, b) => a + Math.random() * (b - a);
  const team = tag => CONFIG.teams.find(t => t.tag === tag);
  const seen = k => { try { const v = sessionStorage.getItem(k); sessionStorage.setItem(k, "1"); return v; } catch { return null; } };

  /* 1. Stadium intro (once per visit) */
  if (!calm && !location.hash && !seen("tfo-intro")) {
    window.holdCup = true;
    const o = el(document.body, "intro", '<i class="flood a"></i><i class="flood b"></i><i class="flood c"></i><i class="flood d"></i><p>TTA presents</p><button type="button">Skip</button>');
    const drop = () => { if (!window.holdCup) return; window.holdCup = false; el(document.body, "goldflash"); document.body.classList.add("slam"); setTimeout(() => $(".goldflash")?.remove(), 1400); };
    const end = () => { drop(); o.classList.add("out"); setTimeout(() => o.remove(), 600); };
    o.querySelector("button").onclick = end;
    setTimeout(() => { o.classList.add("open"); drop(); }, 1500);
    setTimeout(end, 2300);
  }

  /* 2 + 4. Gold dust on the trophy, camera flashes in the crowd, drifting smoke */
  if (!calm) {
    ["#home", "#match"].forEach(s => el($(s), "smoke", "<i></i><i></i>"));
    const c = el(document.body, "sky", "", "canvas"), x = c.getContext("2d"), parts = [];
    const size = () => { c.width = innerWidth; c.height = innerHeight; };
    size(); addEventListener("resize", size);
    const star = (px, py, r, alpha, color) => {
      x.globalAlpha = alpha; x.fillStyle = color; x.beginPath();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = i % 2 ? r * .22 : r; x.lineTo(px + Math.cos(a) * d, py + Math.sin(a) * d); }
      x.fill();
    };
    (function loop() {
      requestAnimationFrame(loop);
      x.clearRect(0, 0, c.width, c.height);
      const cup = $("#cup").getBoundingClientRect();
      if (!window.holdCup && cup.bottom > 0 && cup.top < innerHeight) {
        const at = (kind, life, r) => parts.push({ kind, life, max: life, r, x: cup.left + cup.width * rand(.22, .78), y: cup.top + scrollY + cup.height * rand(.18, .84), vx: rand(-.25, .25), vy: kind === "dust" ? rand(-.7, -.15) : 0 });
        if (Math.random() < .25) at("dust", 130, rand(1, 2.6));
        if (Math.random() < .04) at("glint", 40, rand(6, 13));
      }
      for (const id of ["#home", "#match"]) {
        const r = $(id).getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight && Math.random() < .09)
          parts.push({ kind: "flash", life: 14, max: 14, r: rand(3, 9), x: rand(0, c.width), y: r.top + scrollY + r.height * rand(.28, .56), vx: 0, vy: 0 });
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.x += p.vx; p.y += p.vy;
        if (--p.life <= 0) { parts.splice(i, 1); continue; }
        const a = Math.sin(Math.PI * p.life / p.max), y = p.y - scrollY;
        if (p.kind === "dust") { x.globalAlpha = a * .8; x.fillStyle = "#ffd45e"; x.beginPath(); x.arc(p.x, y, p.r, 0, 7); x.fill(); }
        else star(p.x, y, p.r, a, p.kind === "glint" ? "#fff3c4" : "#fff");
      }
      x.globalAlpha = 1;
    })();
  }

  /* 6. Team takeover */
  const section = $("#teams"), wash = el(section, "takeover", '<img alt="">');
  document.querySelectorAll("#cards .card").forEach((card, i) => {
    const t = CONFIG.teams[i];
    const on = () => { wash.style.setProperty("--c", t.color); wash.firstChild.src = t.logo; wash.classList.add("on"); card.classList.add("hero-card"); window.cupRim = t.color; };
    const off = () => { wash.classList.remove("on"); card.classList.remove("hero-card"); };
    card.addEventListener("pointerenter", on); card.addEventListener("pointerleave", off);
    card.addEventListener("focusin", on); card.addEventListener("focusout", off);
  });

  function overlay(cls, html) {
    const o = el(document.body, "show-layer " + cls, html + '<button type="button" class="close">Close</button>');
    o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true");
    const key = e => e.key === "Escape" && o.close();
    o.close = () => { o.remove(); removeEventListener("keydown", key); };
    o.querySelector(".close").onclick = o.close; addEventListener("keydown", key);
    o.querySelector(".close").focus();
    return o;
  }

  /* 7. Live draw show */
  const official = CONFIG.tournament.draw;
  const start = document.createElement("button");
  start.type = "button"; start.className = "btn"; start.textContent = "▶ Watch the draw";
  $("#fixtures h2").after(start);
  start.onclick = async () => {
    let order = official;
    if (!order) { order = CONFIG.teams.map(t => t.tag); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } }
    const o = overlay("draw", `<h2>${official ? "The official draw" : "Practice draw · not official"}</h2><div class="deck"></div>
      <div class="ties">${[1, 2].map(n => `<div><h3>Semi-Final ${n}</h3><p><span></span><em>VS</em><span></span></p></div>`).join("")}</div>`);
    const deck = o.querySelector(".deck"), cards = CONFIG.teams.map(t => el(deck, "pick", `<img src="${t.logo}" alt="${t.name}">`));
    const slots = o.querySelectorAll(".ties span");
    for (let n = 0; n < 10 && !calm; n++) { cards.forEach(c => c.style.order = Math.floor(rand(0, 20))); await wait(180); if (!o.isConnected) return; }
    for (let i = 0; i < 4; i++) {
      const t = team(order[i]), card = cards[CONFIG.teams.indexOf(t)];
      card.classList.add("chosen-card"); await wait(700); if (!o.isConnected) return;
      const from = card.getBoundingClientRect();
      slots[i].innerHTML = `<img src="${t.logo}" alt=""><b>${t.name}</b>`; card.style.visibility = "hidden";
      const to = slots[i].getBoundingClientRect();
      if (!calm) slots[i].animate([{ transform: `translate(${from.x - to.x}px,${from.y - to.y}px) scale(1.2)` }, { transform: "none" }], { duration: 750, easing: "cubic-bezier(.2,.8,.2,1)" });
      await wait(900);
    }
  };

  /* 8. Champion celebration. Test it with index.html?champion=FE */
  function champion() {
    const test = team(new URLSearchParams(location.search).get("champion"));
    if (test) return { t: test, test: true };
    const s = CONFIG.tournament, d = s.draw;
    const win = (pair, r) => { if (!pair[0] || !pair[1] || !r) return null; const v = r.score[0] === r.score[1] ? r.pens : r.score; return !v || v[0] === v[1] ? null : pair[v[0] > v[1] ? 0 : 1]; };
    const t = d && team(win([win([d[0], d[1]], s.sf1), win([d[2], d[3]], s.sf2)], s.final));
    return t ? { t } : null;
  }
  function celebrate({ t, test }) {
    const o = overlay("champ", `<canvas></canvas><p>${test ? "Test celebration" : "Champions"}</p><span class="cup-emoji">🏆</span><img src="${t.logo}" alt=""><h2>${t.name}</h2>`);
    o.style.setProperty("--c", t.color);
    if (calm) return;
    const c = o.querySelector("canvas"), x = c.getContext("2d"); let sparks = [], n = 0;
    c.width = innerWidth; c.height = innerHeight;
    (function fire() {
      if (!o.isConnected) return; requestAnimationFrame(fire);
      if (n++ % 35 === 0) { const px = rand(.1, .9) * c.width, py = rand(.1, .55) * c.height, col = [t.color, "#ffd45e", "#fff"][Math.floor(rand(0, 3))];
        for (let i = 0; i < 70; i++) { const a = rand(0, 7), v = rand(1, 5); sparks.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 70, col }); } }
      x.clearRect(0, 0, c.width, c.height);
      sparks = sparks.filter(s => --s.l > 0);
      for (const s of sparks) { s.x += s.vx; s.y += s.vy; s.vy += .05; s.vx *= .98; x.globalAlpha = s.l / 70; x.fillStyle = s.col; x.fillRect(s.x, s.y, 3, 3); }
    })();
  }
  const winner = champion();
  if (winner) {
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); if (winner.test || !seen("tfo-champ-" + winner.t.tag)) celebrate(winner); } }, { threshold: .4 });
    io.observe($("#bracket"));
    $("#bracket").addEventListener("click", e => e.target.closest(".trophy") && celebrate(winner));
  }

  /* 9. Goal kick before the registration page */
  let kicking;
  document.addEventListener("click", e => {
    const a = e.target.closest('a.btn[href^="register.html"], a.join');
    if (!a || calm || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); if (kicking) return;
    kicking = el(document.body, "kick", '<div class="goal"><span class="ball">⚽</span><strong>GOAL!</strong></div>');
    setTimeout(() => location.href = a.href, 1300);
  });
  addEventListener("pageshow", () => { kicking?.remove(); kicking = null; });
})();
