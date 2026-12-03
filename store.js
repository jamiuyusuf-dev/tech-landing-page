// Shared helpers. In preview mode the site shows the unpublished draft from admin.html.
const DRAFT_KEY = "tfo-draft";
const registerUrl = t => "register.html" + (t ? "?team=" + t.name.toLowerCase().replace(/ fc$/, "").replace(/[^a-z0-9]+/g, "-") : "");
// Removes characters that could break the page's HTML
const clean = v => typeof v === "string" ? v.replace(/[<>"`]/g, "") : Array.isArray(v) ? v.map(clean)
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) : v;
const safeUrl = u => /^https?:\/\//i.test(u || "") ? u : "";
(() => {
  if (/admin\.html$/.test(location.pathname)) return;
  try {
    const q = new URLSearchParams(location.search);
    if (q.has("preview")) sessionStorage.setItem("tfo-preview", "1");
    if (!sessionStorage.getItem("tfo-preview")) return;
    Object.assign(CONFIG, clean(JSON.parse(localStorage.getItem(DRAFT_KEY)) || {}));
    addEventListener("DOMContentLoaded", () => {
      const b = document.createElement("button");
      b.className = "preview-flag"; b.textContent = "Previewing draft · Exit";
      b.onclick = () => { sessionStorage.removeItem("tfo-preview"); location.href = "index.html"; };
      document.body.append(b);
    });
  } catch {}
})();
