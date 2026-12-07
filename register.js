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
  $("#change").hidden = step !== 2;
  $("#stepText").textContent = `STEP ${step} OF 2`; $("#bar").style.width = step * 50 + "%";
  history.replaceState(null, "", registerUrl(team));
  if (step === 2) renderForm();
}

function renderForm() {
  $("#title").textContent = `Register for ${team.name}`;
  $("#form").innerHTML = `<form class="rf" novalidate>
    <div class="f full"><label for="n">Full name</label><input id="n" name="name" autocomplete="name" placeholder="e.g. Ada Okafor" required><span class="err"></span></div>
    <div class="f"><label for="p">WhatsApp number</label><input id="p" name="phone" type="tel" autocomplete="tel" placeholder="0801 234 5678" required><span class="err"></span></div>
    <div class="f"><label for="m">Email</label><input id="m" name="email" type="email" autocomplete="email" placeholder="you@email.com" required><span class="err"></span></div>
    <fieldset class="full"><legend>I am a</legend><div class="seg">
      <label><input type="radio" name="role" value="Student" checked><span>🎓 Student</span></label>
      <label><input type="radio" name="role" value="Staff"><span>💼 Staff</span></label></div></fieldset>
    <div class="f"><label for="t">Your team</label><select id="t" name="team">${CONFIG.teams.map(t => `<option ${t.tag === team.tag ? "selected" : ""}>${t.name}</option>`).join("")}</select></div>
    <div class="f"><label for="pos">Preferred position</label><select id="pos" name="position"><option>Striker</option><option>Midfielder</option><option>Defender</option><option>Goalkeeper</option><option>Any / Substitute</option></select></div>
    <div class="f full"><label for="x">Anything we should know? <small>(optional)</small></label><textarea id="x" name="note" rows="3" placeholder="Jersey size, injuries, questions…"></textarea></div>
    <button class="go" type="submit">Register for the championship ⚽</button>
  </form>`;
  const f = $("#form form");
  f.onsubmit = async ev => {
    ev.preventDefault();
    let ok = true;
    [["n", v => v.trim().length > 1, "Enter your full name"], ["p", v => v.replace(/\D/g, "").length >= 10, "Enter a valid phone number"], ["m", v => /^\S+@\S+\.\S+$/.test(v), "Enter a valid email"]].forEach(([id, test, msg]) => {
      const el = f.querySelector("#" + id), good = test(el.value);
      el.parentNode.classList.toggle("bad", !good); el.parentNode.querySelector(".err").textContent = good ? "" : msg; if (!good) ok = false;
    });
    if (!ok) return f.querySelector(".bad input").focus();
    const data = Object.fromEntries(new FormData(f));
    const btn = f.querySelector(".go"); btn.disabled = true; btn.textContent = "Sending…";
    await submit(data);
    $("#form").innerHTML = `<div class="sent"><div class="tick">✓</div><h3>You're in, ${data.name.split(" ")[0]}!</h3><p>You're registered for <b>${data.team}</b>. We'll contact you on WhatsApp with match details.</p><a class="go" href="index.html">Back to the event</a></div>`;
  };
}
// Sends the answers to the Google Form behind the scenes (no Google look).
// Fill CONFIG.formEntries in config.js, e.g. { name:"entry.123", phone:"entry.456", ... }
async function submit(d) {
  const map = CONFIG.formEntries, url = CONFIG.googleForm;
  const saved = JSON.parse(localStorage.getItem("tu-registrations") || "[]"); saved.push({ ...d, at: new Date().toISOString() });
  try { localStorage.setItem("tu-registrations", JSON.stringify(saved)); } catch (e) {}
  if (!map || !url) return;
  const body = new FormData();
  for (const [k, id] of Object.entries(map)) if (d[k] !== undefined) body.append(id, d[k]);
  try { await fetch(url.replace(/\/viewform.*$/, "/formResponse"), { method: "POST", mode: "no-cors", body }); } catch (e) {}
}
$("#next").onclick = () => { step = 2; show(); $("#title").focus(); };
$("#change").onclick = () => { step = 1; show(); };
show();
