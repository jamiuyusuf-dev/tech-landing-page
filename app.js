const $ = s => document.querySelector(s);
// the 3D trophy (trophy.js) reads this colour for its rim light
const setCupColor = hex => window.cupRim = hex;
const make = (parent, tag, html, cls) => { const e = document.createElement(tag); e.innerHTML = html; if (cls) e.className = cls; parent.append(e); return e; };

CONFIG.teams.forEach((t, i) => {
  const b = make($("#picker"), "a", `<img class="logo" src="${t.logo}" alt="">${t.name}`);
  b.href = registerUrl(t); b.style.setProperty("--c", t.color);
  b.onpointerenter = b.onfocus = () => setCupColor(t.color);
});

function resultWinner(pair, result) {
  if (!pair?.[0] || !pair?.[1] || !result) return null;
  const score = result.score?.[0] === result.score?.[1] ? result.pens : result.score;
  return !score || score[0] === score[1] ? null : pair[score[0] > score[1] ? 0 : 1];
}

function champion() {
  const tournament = CONFIG.tournament || {}, draw = tournament.draw;
  if (!draw || !tournament.final) return null;
  const semi1 = resultWinner([draw[0], draw[1]], tournament.sf1);
  const semi2 = resultWinner([draw[2], draw[3]], tournament.sf2);
  return CONFIG.teams.find(t => t.tag === resultWinner([semi1, semi2], tournament.final));
}

const championTeam = champion(), final = CONFIG.tournament?.final;
if (championTeam) {
  const logo = $("#winner-logo"), name = $("#winner-title"), result = $("#winner-result");
  logo.src = championTeam.logo; logo.alt = `${championTeam.name} crest`;
  name.textContent = championTeam.name; name.style.color = championTeam.color;
  result.textContent = `Grand Final · ${final.score[0]}–${final.score[1]}${final.pens ? ` (${final.pens[0]}–${final.pens[1]} pens)` : ""}`;
  $("#teams").style.setProperty("--c", championTeam.color);
}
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
