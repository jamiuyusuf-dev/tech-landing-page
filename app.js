const $ = s => document.querySelector(s);
// the 3D trophy (trophy.js) reads this colour for its rim light
const setCupColor = hex => window.cupRim = hex;
const make = (parent, tag, html, cls) => { const e = document.createElement(tag); e.innerHTML = html; if (cls) e.className = cls; parent.append(e); return e; };

CONFIG.teams.forEach((t, i) => {
  if (i === 2) make($("#cards"), "div", "", "cup-slot").id = "cupSlot";
  const card = make($("#cards"), "article", `<img class="logo" src="${t.logo}" alt="${t.name} logo"><h3>${t.name}</h3><small>${t.field}</small><p>${t.line}</p><a class="join" href="${registerUrl(t)}" aria-label="Join ${t.name}">Join team</a>`, "card " + (i < 2 ? "l" : "r"));
  card.style.setProperty("--c", t.color);
  const base = () => !$("#cards").classList.contains("faced") || matchMedia("(max-width:800px)").matches ? 0 : (i < 2 ? 14 : -14);
  card.onpointermove = e => {
    if (e.pointerType !== "mouse") return;
    const r = card.getBoundingClientRect();
    card.style.transform = `perspective(900px) rotateY(${base() + ((e.clientX - r.left) / r.width - .5) * 16}deg) rotateX(${-((e.clientY - r.top) / r.height - .5) * 16}deg)`;
  };
  card.onpointerleave = () => card.style.transform = "";
  card.onclick = e => { if (!e.target.closest("a")) location.href = registerUrl(t); };

  const b = make($("#picker"), "a", `<img class="logo" src="${t.logo}" alt="">${t.name}`);
  b.href = registerUrl(t); b.style.setProperty("--c", t.color);
  b.onpointerenter = b.onfocus = () => setCupColor(t.color);
});
CONFIG.days.forEach(([day, items]) => make($("#days"), "div", `<h3>${day}</h3>${items.map((i, n) => `<p><b>0${n + 1}</b>${i}</p>`).join("")}`));

function burst(color, from) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const r = from.getBoundingClientRect();
  for (let i = 0; i < 60; i++) {
    const p = make(document.body, "i", "", "confetti");
    p.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top}px;background:${i % 3 ? color : "#fff"}`;
    p.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${(Math.random() - .5) * 500}px,${Math.random() * 400 - 220}px) rotate(${Math.random() * 900}deg)`, opacity: 0 }],
      { duration: 1100 + Math.random() * 600, easing: "cubic-bezier(.1,.8,.4,1)" }).onfinish = () => p.remove();
  }
}
const labels = ["Days", "Hours", "Mins", "Secs"];
labels.forEach(l => make($("#countdown"), "div", `<b></b>${l}`));
function tick() {
  const s = Math.max(0, Math.floor((new Date(CONFIG.kickoff) - Date.now()) / 1000));
  [s / 86400, s % 86400 / 3600, s % 3600 / 60, s % 60].forEach((v, i) => {
    const el = $("#countdown").children[i].firstChild, text = String(Math.floor(v)).padStart(2, "0");
    if (el.textContent !== text) { el.textContent = text; el.classList.remove("flip"); void el.offsetWidth; el.classList.add("flip"); }
  });
}
tick(); setInterval(tick, 1000);
const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("show", e.isIntersecting)), { threshold: .15 });
document.querySelectorAll(".watch").forEach(e => io.observe(e));
