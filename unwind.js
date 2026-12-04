if ("IntersectionObserver" in window) {
  document.documentElement.classList.add("js-rise");
  const io = new IntersectionObserver(list => list.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.1 });
  document.querySelectorAll(".tu .rise").forEach(e => io.observe(e));
}

// Flyer viewer: whole flyer on screen, closed by the Back button, the phone's back key or Esc
if (window.HTMLDialogElement) {
  const box = document.createElement("dialog");
  box.className = "viewer";
  box.innerHTML = '<button type="button">← Back</button><img alt="">';
  document.body.append(box);
  const img = box.querySelector("img");
  document.querySelectorAll(".tu figure a").forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    img.src = a.href; img.alt = a.querySelector("img").alt;
    box.showModal();
    history.pushState({ viewer: true }, "");
  }));
  const close = () => history.state && history.state.viewer ? history.back() : box.close();
  box.querySelector("button").onclick = close;
  box.onclick = e => { if (e.target === box) close(); };
  box.addEventListener("cancel", e => { e.preventDefault(); close(); });
  addEventListener("popstate", () => box.close());
}
