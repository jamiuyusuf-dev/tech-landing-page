(() => {
  const set = (id, text) => document.getElementById(id).textContent = text;
  document.querySelectorAll("[data-event]").forEach(e => e.textContent = CONFIG.event[e.dataset.event]);
  const ex = CONFIG.fixtures.find(f => f.id === "ex");
  set("exA", ex.teams[0]); set("exB", ex.teams[1]);
  set("exInfo", `${ex.type} · ${ex.date} · ${ex.time || "Time to be announced"} · ${ex.venue || "Venue to be announced"}`);
  for (const [id, text] of [["announce", CONFIG.event.announcement], ["rewards", CONFIG.event.rewards]]) {
    set(id, text ? (id === "rewards" ? "🏆 " : "📣 ") + text : ""); document.getElementById(id).hidden = !text;
  }
  const f = CONFIG.footer;
  document.getElementById("site").href = safeUrl(f.website) || "https://tta.ng";
  set("contact", f.contact || "Contact information to be confirmed by organizers.");
  for (const [id, label] of [["rules", "Competition Rules"], ["privacy", "Privacy Notice"]]) {
    const el = document.getElementById(id), url = safeUrl(f[id]);
    el.innerHTML = url ? "" : `${label} — Pending`;
    if (url) { const a = document.createElement("a"); a.href = url; a.textContent = label; a.target = "_blank"; a.rel = "noopener"; el.append(a); }
  }
})();
