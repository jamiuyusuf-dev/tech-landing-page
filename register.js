const $ = s => document.querySelector(s);
const slug = t => registerUrl(t).split("=")[1];
let team = CONFIG.teams.find(t => slug(t) === new URLSearchParams(location.search).get("team"));
let step = team ? 2 : 1;

CONFIG.teams.forEach(t => {
  const b = document.createElement("button");
  b.innerHTML = `<img class="logo" src="${t.logo}" alt=""><span>${t.name}</span>`;
  b.style.setProperty("--c", t.color); b.dataset.tag = t.tag;
  b.onclick = () => { team = t; show(); };
  $("#choices").append(b);
});

function show() {
  $("#badge").innerHTML = team ? `<img class="logo" src="${team.logo}" alt="${team.name} logo">` : '<span class="empty">?</span>';
  $("#teamName").textContent = team ? team.name : "No team selected";
  $("#teamField").textContent = team ? team.field : "Pick one to continue";
  document.querySelectorAll("#choices button").forEach(b => b.setAttribute("aria-pressed", b.dataset.tag === team?.tag));
  $("#next").disabled = !team;
  $("#step1").hidden = step !== 1; $("#step2").hidden = step !== 2;
  $("#stepText").textContent = `STEP ${step} OF 2`; $("#bar").style.width = step * 50 + "%";
  history.replaceState(null, "", registerUrl(team));
  if (step === 2) renderForm();
}

function renderForm() {
  $("#title").textContent = `Register for ${team.name}`;
  if (!CONFIG.googleForm) {
    $("#form").innerHTML = '<p class="notice">The registration form link hasn\'t been published yet. Check back soon, or contact Tech Talent Academy via <a href="https://tta.ng" target="_blank" rel="noopener">tta.ng</a>.</p>';
    return;
  }
  const url = new URL(CONFIG.googleForm);
  // In a Google "pre-filled link", any answer typed as TEAM becomes the chosen team
  for (const [key, value] of [...url.searchParams]) if (value === "TEAM") url.searchParams.set(key, team.name);
  const open = `<a class="go" href="${url.href}" target="_blank" rel="noopener">Open the form in a new tab</a>`;
  // Only full docs.google.com links can be embedded
  if (url.hostname !== "docs.google.com") { $("#form").innerHTML = open; return; }
  url.searchParams.set("embedded", "true");
  $("#form").innerHTML = `<iframe src="${url.href}" title="Registration form"></iframe>${open}`;
}
$("#next").onclick = () => { step = 2; show(); $("#title").focus(); };
$("#change").onclick = () => { step = 1; show(); };
show();
