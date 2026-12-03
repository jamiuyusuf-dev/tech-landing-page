const $ = s => document.querySelector(s);
const copy = v => JSON.parse(JSON.stringify(v));
let data = copy(CONFIG);
try { data = { ...data, ...clean(JSON.parse(localStorage.getItem(DRAFT_KEY)) || {}) }; } catch {}
const tabs = ["Dashboard", "Event", "Teams", "Matches", "Draw & results", "Schedule", "Footer", "Backup"];
let tab = "Dashboard";

function toast(msg) { const t = $("#toast"); t.textContent = msg; t.className = "on"; clearTimeout(t.timer); t.timer = setTimeout(() => t.className = "", 3500); }
function save() {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(data)); $("#status").textContent = "Draft saved at " + new Date().toLocaleTimeString(); }
  catch { toast("Could not save in this browser. Download a backup now."); }
}
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const box = (title, ...kids) => el("div", { className: "box" }, el("h3", { textContent: title }), ...kids);
const grid = (...kids) => el("div", { className: "grid" }, ...kids);
const button = (text, onclick, cls = "") => el("button", { className: "btn " + cls, textContent: text, onclick, type: "button" });
function field(label, obj, key, type = "text") {
  const i = el(type === "area" ? "textarea" : "input"); if (type !== "area") i.type = type;
  i.value = obj[key] ?? ""; i.oninput = () => { i.value !== clean(i.value) && (i.value = clean(i.value)); obj[key] = i.value; save(); };
  return el("label", {}, label, i);
}
const team = tag => data.teams.find(t => t.tag === tag);
const level = r => r.score[0] === r.score[1];
function winner(pair, r) { if (!pair[0] || !pair[1] || !r) return null; const s = level(r) ? r.pens : r.score; return !s || s[0] === s[1] ? null : pair[s[0] > s[1] ? 0 : 1]; }
function pairs() {
  const t = data.tournament, d = t.draw || [], m = { sf1: [d[0], d[1]], sf2: [d[2], d[3]] };
  m.final = [winner(m.sf1, t.sf1), winner(m.sf2, t.sf2)]; return m;
}
const titles = { sf1: "Semi-Final 1", sf2: "Semi-Final 2", final: "Grand Final" };
const newTournament = draw => ({ draw, sf1: null, sf2: null, final: null });
const redraw = d => { if ((data.tournament.sf1 || data.tournament.sf2) && !confirm("Changing the draw clears all results. Continue?")) return render(); data.tournament = newTournament(d); save(); render(); };

function resultBox(id) {
  const [a, b] = pairs()[id].map(team), r = data.tournament[id];
  if (!a || !b) return box(titles[id], el("p", { textContent: "Waiting for teams." }));
  const num = (label, v) => { const i = el("input", { type: "number", min: 0, max: 99, value: v ?? "" }); return [el("label", {}, label, i), i]; };
  const [la, ia] = num(a.name, r?.score[0]), [lb, ib] = num(b.name, r?.score[1]), [pa, ja] = num("Pens: " + a.tag, r?.pens?.[0]), [pb, jb] = num("Pens: " + b.tag, r?.pens?.[1]);
  const apply = result => {
    const before = winner(pairs()[id], data.tournament[id]);
    data.tournament[id] = result;
    if (id !== "final" && before !== winner(pairs()[id], result)) data.tournament.final = null;
    save(); render();
  };
  const submit = () => {
    const read = i => i.value === "" ? -1 : Number(i.value), ok = v => Number.isInteger(v) && v >= 0;
    const score = [read(ia), read(ib)], pens = [read(ja), read(jb)];
    if (!score.every(ok)) return toast("Enter both scores.");
    const tied = score[0] === score[1];
    if (tied && (!pens.every(ok) || pens[0] === pens[1])) return toast("Scores are level: enter penalties with a winner.");
    apply({ score, pens: tied ? pens : null }); toast("Result saved to draft.");
  };
  const w = team(winner(pairs()[id], r));
  return box(titles[id], el("div", { className: "row" }, la, lb), el("p", { textContent: "Penalties (only if scores are level)" }), el("div", { className: "row" }, pa, pb),
    el("p", { textContent: w ? "Winner: " + w.name : "No result yet" }), button("Save result", submit), button("Clear", () => apply(null), "ghost"));
}

function download(name, text) {
  const a = el("a", { href: URL.createObjectURL(new Blob([text], { type: "text/plain" })), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function uploadLogo(t, file) {
  const img = new Image();
  img.onload = () => {
    const c = el("canvas", { width: 520, height: 377 }), x = c.getContext("2d"), k = Math.min(520 / img.width, 377 / img.height);
    x.fillStyle = "#0b1030"; x.fillRect(0, 0, 520, 377);
    x.drawImage(img, (520 - img.width * k) / 2, (377 - img.height * k) / 2, img.width * k, img.height * k);
    t.logo = c.toDataURL("image/jpeg", .85); URL.revokeObjectURL(img.src); save(); render();
  };
  img.onerror = () => toast("That file isn't a readable image.");
  img.src = URL.createObjectURL(file);
}

const views = {
  Dashboard() {
    const m = pairs(), t = data.tournament, champ = team(winner(m.final, t.final));
    const days = Math.max(0, Math.ceil((new Date(data.kickoff) - Date.now()) / 864e5)) || 0;
    const stat = (n, label) => el("div", { className: "box stat" }, el("b", { textContent: n }), el("span", { textContent: label }));
    const played = ["sf1", "sf2", "final"].filter(id => winner(m[id], t[id])).length;
    const checks = [["Google Form link added", data.googleForm], ["Kick-off times and venues filled", data.fixtures.every(f => f.time && f.venue)], ["Draw completed", t.draw], ["Contact details added", data.footer.contact], ["Competition rules linked", data.footer.rules], ["Privacy notice linked", data.footer.privacy]];
    return [grid(stat(days, "Days to kick-off"), stat(data.teams.length, "Teams"), stat(played + "/3", "Knockout results"), stat(champ ? champ.tag : "—", champ ? champ.name : "Champion")),
      grid(box("Launch checklist", el("ul", {}, ...checks.map(([text, done]) => el("li", { textContent: (done ? "✅ " : "⬜ ") + text })))),
        box("How publishing works", el("p", { textContent: "Changes save as a draft in this browser. Use Preview to check them. Publish downloads a new config.js: replace the old file in your project and upload the site again." })))];
  },
  Event() {
    const e = data.event;
    return [grid(box("Hero", field("Small heading", e, "eyebrow"), field("Title line 1", e, "title1"), field("Title line 2", e, "title2"), field("Year", e, "year"), field("Tagline", e, "tagline", "area")),
      box("Registration & countdown", field("Google Form link", data, "googleForm", "url"), field("Kick-off (e.g. 2026-12-15T10:00:00+01:00)", data, "kickoff")),
      box("Messages", field("Announcement bar (empty = hidden)", e, "announcement"), field("Championship rewards note (empty = hidden)", e, "rewards", "area")))];
  },
  Teams() {
    return [grid(...data.teams.map(t => {
      const file = el("input", { type: "file", accept: "image/*" }); file.onchange = () => file.files[0] && uploadLogo(t, file.files[0]);
      const b = box(t.tag, el("img", { className: "logo", src: t.logo, alt: t.name }), field("Team name", t, "name"), field("Department", t, "field"), field("Motto", t, "line"), field("Colour", t, "color", "color"), el("label", {}, "Replace logo", file));
      b.style.setProperty("--c", t.color); return b;
    }))];
  },
  Matches() {
    return [grid(...data.fixtures.map(f => box(f.title, field("Match title", f, "title"), el("div", { className: "row" }, field("Date", f, "date", "date"), field("Time", f, "time", "time")), field("Venue", f, "venue"),
      ...(f.teams ? [field("Side A", f.teams, 0), field("Side B", f.teams, 1)] : []))))];
  },
  "Draw & results"() {
    const d = data.tournament.draw || data.teams.map(t => t.tag);
    const slots = [0, 1, 2, 3].map(i => {
      const s = el("select", {}, ...data.teams.map(t => el("option", { value: t.tag, textContent: t.name })));
      s.value = d[i];
      s.onchange = () => { const n = [...d], j = n.indexOf(s.value); [n[i], n[j]] = [n[j], n[i]]; redraw(n); };
      return el("label", {}, `${i < 2 ? "Semi-Final 1" : "Semi-Final 2"} · Team ${i % 2 + 1}`, s);
    });
    const random = () => { const n = data.teams.map(t => t.tag); for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [n[i], n[j]] = [n[j], n[i]]; } redraw(n); };
    return [grid(box("The draw", el("p", { textContent: data.tournament.draw ? "Draw is set. Change a slot to swap teams." : "No draw yet. Run a random draw or pick a slot." }), ...slots,
      button("Run random draw", random), button("Use this order", () => redraw(d), "ghost"), button("Clear draw", () => redraw(null), "danger"))),
      grid(...Object.keys(titles).map(resultBox))];
  },
  Schedule() {
    return [grid(...data.days.map(day => {
      const proxy = { name: day[0], items: day[1].join("\n") };
      const name = field("Day heading", proxy, "name"), items = field("Events (one per line)", proxy, "items", "area");
      const sync = () => { day[0] = proxy.name; day[1] = proxy.items.split("\n").filter(x => x.trim()); save(); };
      name.addEventListener("input", sync); items.addEventListener("input", sync);
      return box(day[0], name, items, button("Remove day", () => { if (confirm("Remove this day?")) { data.days.splice(data.days.indexOf(day), 1); save(); render(); } }, "danger"));
    })), button("Add day", () => { data.days.push(["New day", []]); save(); render(); })];
  },
  Footer() {
    const f = data.footer;
    return [grid(box("Footer links", field("Official website", f, "website", "url"), field("Contact information", f, "contact"), field("Competition rules link", f, "rules", "url"), field("Privacy notice link", f, "privacy", "url")))];
  },
  Backup() {
    const file = el("input", { type: "file", accept: ".json" });
    file.onchange = async () => {
      try {
        const next = clean(JSON.parse(await file.files[0].text()));
        if (next.teams?.length !== 4 || !next.fixtures || !next.event || !next.footer || !next.tournament || !next.days) throw 0;
        data = next; save(); render(); toast("Backup restored.");
      } catch { toast("That isn't a valid backup file."); }
    };
    return [grid(box("Download backup", el("p", { textContent: "Keep a copy before big changes." }), button("Download backup", () => download("faceoff-backup.json", JSON.stringify(data, null, 2)))),
      box("Restore backup", el("label", {}, "Backup file", file)),
      box("Discard draft", el("p", { textContent: "Go back to what is in config.js." }), button("Discard draft", () => { if (confirm("Discard all unpublished changes?")) { localStorage.removeItem(DRAFT_KEY); data = copy(CONFIG); render(); } }, "danger")))];
  }
};
function render() {
  $("#tabs").replaceChildren(...tabs.map(name => el("button", { textContent: name, className: name === tab ? "on" : "", onclick: () => { tab = name; render(); } })));
  $("#heading").textContent = tab; $("#view").replaceChildren(...views[tab]());
}
$("#publish").onclick = () => {
  download("config.js", "// Published from admin.html\nconst CONFIG = " + JSON.stringify(data, null, 2) + ";\n");
  toast("config.js downloaded. Replace the old one in your project, then upload the site again.");
};
render();
