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

function buildDropdown(anchor, name, options, selectedValue) {
  const chevron = `<svg class="csel-chevron" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 6l4 4 4-4" stroke="#7da2ff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const wrap = document.createElement("div");
  wrap.className = "csel";
  const hidden = document.createElement("input");
  hidden.type = "hidden"; hidden.name = name; hidden.value = selectedValue;
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "csel-btn"; btn.setAttribute("aria-haspopup", "listbox");
  const ul = document.createElement("ul");
  ul.className = "csel-list"; ul.setAttribute("role", "listbox");

  function renderVal(opt) {
    let inner = "";
    if (opt.logo) inner += `<img class="csel-logo" src="${opt.logo}" alt="">`;
    if (opt.color && !opt.logo) inner += `<span class="csel-dot" style="background:${opt.color}"></span>`;
    inner += `<span class="csel-name">${opt.label}</span>`;
    btn.innerHTML = `<span class="csel-val">${inner}</span>${chevron}`;
  }

  options.forEach(opt => {
    const li = document.createElement("li");
    li.setAttribute("role", "option");
    li.style.setProperty("--li-c", opt.color || "#2563eb");
    if (opt.logo) li.innerHTML = `<img class="csel-logo" src="${opt.logo}" alt="">`;
    else if (opt.color) li.innerHTML = `<span class="csel-dot" style="background:${opt.color}"></span>`;
    li.innerHTML += `<span class="csel-name">${opt.label}</span>`;
    if (opt.label === selectedValue || opt.value === selectedValue) {
      li.setAttribute("aria-selected", "true");
      renderVal(opt);
      hidden.value = opt.value || opt.label;
    }
    li.onclick = () => {
      ul.querySelectorAll("li").forEach(l => l.removeAttribute("aria-selected"));
      li.setAttribute("aria-selected", "true");
      hidden.value = opt.value || opt.label;
      renderVal(opt);
      wrap.removeAttribute("data-open");
      btn.setAttribute("aria-expanded", "false");
    };
    ul.append(li);
  });

  btn.onclick = () => {
    const open = wrap.hasAttribute("data-open");
    document.querySelectorAll(".csel[data-open]").forEach(c => { c.removeAttribute("data-open"); c.querySelector(".csel-btn").setAttribute("aria-expanded", "false"); });
    if (!open) { wrap.setAttribute("data-open", ""); btn.setAttribute("aria-expanded", "true"); }
  };
  btn.onkeydown = e => {
    if (e.key === "Escape") { wrap.removeAttribute("data-open"); btn.setAttribute("aria-expanded", "false"); }
  };

  wrap.append(btn, ul, hidden);
  anchor.replaceWith(wrap);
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
    <div class="f"><label>Your team</label><span id="csel-team"></span></div>
    <div class="f"><label>Preferred position</label><span id="csel-pos"></span></div>
    <div class="f full"><label for="x">Anything we should know? <small>(optional)</small></label><textarea id="x" name="note" rows="3" placeholder="Jersey size, injuries, questions…"></textarea></div>
    <button class="go" type="submit">Register for the championship ⚽</button>
  </form>`;

  buildDropdown(
    $("#csel-team"),
    "team",
    CONFIG.teams.map(t => ({ label: t.name, value: t.name, color: t.color, logo: t.logo })),
    team.name
  );
  buildDropdown(
    $("#csel-pos"),
    "position",
    ["Striker", "Midfielder", "Defender", "Goalkeeper", "Any / Substitute"].map(p => ({ label: p, value: p })),
    "Midfielder"
  );

  document.addEventListener("click", e => {
    if (!e.target.closest(".csel")) {
      document.querySelectorAll(".csel[data-open]").forEach(c => { c.removeAttribute("data-open"); c.querySelector(".csel-btn").setAttribute("aria-expanded", "false"); });
    }
  }, { capture: true });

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
