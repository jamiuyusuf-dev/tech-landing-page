(() => {
  const set = (id, text) => document.getElementById(id).textContent = text;
  document.querySelectorAll("[data-event]").forEach(e => e.textContent = CONFIG.event[e.dataset.event]);
  const ex = CONFIG.fixtures.find(f => f.id === "ex");
  set("exA", ex.teams[0]); set("exB", ex.teams[1]);
  set("exInfo", `${ex.type} · ${ex.date} · ${ex.time || "Time to be announced"} · ${ex.venue || "Venue to be announced"}`);
  for (const [id, text] of [["announce", CONFIG.event.announcement], ["rewards", CONFIG.event.rewards]]) {
    set(id, text ? (id === "rewards" ? "🏆 " : "📣 ") + text : ""); document.getElementById(id).hidden = !text;
  }
})();
