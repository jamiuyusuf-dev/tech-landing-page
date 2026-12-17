// Draw, results and bracket. Teams always come from CONFIG.teams.
(() => {
  const state = { draw: null, sf1: null, sf2: null, final: null, ...CONFIG.tournament };

  const team = tag => CONFIG.teams.find(t => t.tag === tag);
  const validDraw = d => Array.isArray(d) && d.length === 4 && new Set(d).size === 4 && d.every(team);
  const level = r => r.score[0] === r.score[1];
  // A result is { score: [a, b], pens: [a, b] or null }
  function winner(pair, r) {
    if (!pair[0] || !pair[1] || !r) return null;
    const s = level(r) ? r.pens : r.score;
    return !s || s[0] === s[1] ? null : pair[s[0] > s[1] ? 0 : 1];
  }
  function matches() {
    const d = validDraw(state.draw) ? state.draw : [];
    const m = { sf1: [d[0], d[1]], sf2: [d[2], d[3]] };
    m.final = [winner(m.sf1, state.sf1), winner(m.sf2, state.sf2)];
    return m;
  }
  const titles = { sf1: "Semi-Final 1", sf2: "Semi-Final 2", final: "Grand Final" };
  const waiting = { sf1: ["Awaiting Draw", "Awaiting Draw"], sf2: ["Awaiting Draw", "Awaiting Draw"], final: ["Winner of Semi-Final 1", "Winner of Semi-Final 2"] };

  function card(id, pair) {
    const r = state[id], win = winner(pair, r);
    const rows = pair.map((tag, i) => {
      const t = team(tag);
      if (!t) return `<li class="tbd"><i></i><span>${waiting[id][i]}</span><b>–</b></li>`;
      const score = r ? r.score[i] + (level(r) && r.pens ? ` <small>(${r.pens[i]})</small>` : "") : "–";
      return `<li class="${win ? (win === tag ? "won" : "lost") : ""}" style="--c:${t.color}"><a href="${registerUrl(t)}"><img src="${t.logo}" alt=""><span>${t.name}</span></a><b>${score}</b></li>`;
    }).join("");
    return `<article class="match ${id}"><h3>${titles[id]}</h3><ul>${rows}</ul></article>`;
  }

  function renderFixtures(m) {
    $("#matches").innerHTML = CONFIG.fixtures.filter(f => f.id !== "ex").map(f => {
      const tags = f.teams ? null : m[f.id], pair = f.teams || tags;
      const r = f.teams ? null : state[f.id], win = r && winner(m[f.id], r);
      const status = win ? "Completed" : pair[0] && pair[1] ? "Scheduled" : state.draw ? "Awaiting winners" : "Awaiting draw";
      const side = (tag, i) => {
        const t = team(tag);
        if (!t) return `<div class="team-side"><span>TBD</span></div>`;
        const link = `<a class="team-link" href="${registerUrl(t)}"><img src="${t.logo}" alt="${t.name} logo"><span>${t.name}</span></a>`;
        return `<div class="team-side" style="--c:${t.color}">${link}${win ? `<b class="team-score" aria-label="${t.name} score">${r.score[i]}</b>` : ""}</div>`;
      };
      const pairing = f.teams ? `${pair[0]} <i>vs</i> ${pair[1]}` : `${side(pair[0], 0)}<i>vs</i>${side(pair[1], 1)}`;
      const score = win && r.pens && r.score[0] === r.score[1] ? `<p class="result">${r.pens[0]} – ${r.pens[1]} pens</p>` : "";
      const info = [["Date", isNaN(Date.parse(f.date)) ? f.date : new Date(f.date + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })], ["Time", f.time], ["Venue", f.venue]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v || "To Be Announced"}</dd></div>`).join("");
      return `<article class="fixture"><header><small>${f.type}</small><em class="${status === "Scheduled" ? "live" : ""}">${status}</em></header>
        <h3>${f.title}</h3><div class="${f.teams ? "" : "pairing"}">${pairing}</div>${score}<dl>${info}</dl></article>`;
    }).join("");
  }

  function render() {
    const m = matches(), champ = team(winner(m.final, state.final));
    const phone = matchMedia("(max-width:700px)").matches;
    const line = (d, on) => `<path pathLength="1" class="${on ? "on" : ""}" d="${d}"/>`;
    $("#bracket").innerHTML = `<div class="semis">${card("sf1", m.sf1)}${card("sf2", m.sf2)}</div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${line(phone ? "M25 0V50H50V100" : "M0 25H50V50H100", m.final[0])}${line(phone ? "M75 0V50H50V100" : "M0 75H50V50H100", m.final[1])}</svg>
      <div class="decider">${card("final", m.final)}
      <div class="trophy ${champ ? "crowned" : ""}" style="--c:${champ ? champ.color : "#4d7cff"}"><span>🏆</span>${champ ? `<img src="${champ.logo}" alt=""><small>Champions</small><strong>${champ.name}</strong>` : "<small>Champion to be crowned</small>"}</div></div>`;
    $("#champion").textContent = champ ? `${champ.name} are the Tech Unwind 2026 champions!` : "";
    renderFixtures(m);
  }

  render();
  matchMedia("(max-width:700px)").addEventListener("change", render);
})();
