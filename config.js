// Edit in admin.html, or here by hand
const CONFIG = {
  event: { eyebrow: "TTA presents · 15–16 December 2026", title1: "Tech", title2: "Unwind", year: "2026", tagline: "Beyond the screen, onto the pitch. Four tech teams. Two days. One champion.", announcement: "", rewards: "" },
  footer: { website: "https://tta.ng", contact: "", rules: "", privacy: "" },
  kickoff: "2026-12-15T00:00:00+01:00", // add the real kick-off time when confirmed
  formEntries: null, // after the Google Form is ready, map fields: { name:"entry.111", phone:"entry.222", email:"entry.333", role:"entry.444", team:"entry.555", position:"entry.666", note:"entry.777" }
  googleForm: "https://docs.google.com/forms/d/e/1FAIpQLSeQ930vvpyw-g8-WkIxQo2n9pCWVaQ5iFvPHxAggMoaXCi3gQ/viewform?usp=publish-editor", // paste the published Google Form link here
  teams: [
    { name: "Frontend FC", tag: "FE", logo: "assets/fe.png", field: "Frontend & Web Development", color: "#3b82f6", line: "Built to innovate. Ready to dominate." },
    { name: "Design City FC", tag: "DC", logo: "assets/dc.jpg", field: "UI/UX & Graphic Design", color: "#facc15", line: "Creativity meets competition." },
    { name: "Data Titans FC", tag: "DT", logo: "assets/dt.jpg", field: "Data Science, Analytics & AI", color: "#22c55e", line: "Intelligence, precision and strategy." },
    { name: "Backend FC", tag: "BE", logo: "assets/be.png", field: "Backend, Cloud & Cybersecurity", color: "#a855f7", line: "Defend with discipline. Attack with precision." }
  ],
  // Official draw: Semi-Final 1 = FE v BE, Semi-Final 2 = DT v DC.
  // Run them in index.html?admin, then paste the copied line over this one.
  tournament: { draw: ["FE", "BE", "DT", "DC"], sf1: null, sf2: null, final: null },
  // Fixture cards. Fill in time and venue when confirmed.
  fixtures: [
    { id: "sf1", type: "Semi-Final", title: "Semi-Final 1", date: "2026-12-15", time: "", venue: "" },
    { id: "sf2", type: "Semi-Final", title: "Semi-Final 2", date: "2026-12-15", time: "", venue: "" },
    { id: "ex", type: "Exhibition Match", title: "TTA Students vs TTA Staff", teams: ["TTA Students", "TTA Staff"], date: "2026-12-16", time: "", venue: "" },
    { id: "final", type: "Championship Final", title: "Grand Finale", date: "2026-12-16", time: "", venue: "" }
  ],
  days: [
    ["December 15, 2026", ["Opening Ceremony", "Semi-Final 1", "Semi-Final 2"]],
    ["December 16, 2026", ["TTA Students vs TTA Staff", "Grand Finale", "Awards Ceremony"]]
  ]
};

