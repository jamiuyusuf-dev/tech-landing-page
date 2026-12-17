// Move either the local trophy image or the 3D model through the same scroll anchors.
(() => {
  const canvas = document.getElementById("cup");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const heroTitle = document.querySelector(".hero h1");
  const winnerSection = document.getElementById("teams");
  const ease = t => t * t * (3 - 2 * t);
  const clamp = t => Math.min(1, Math.max(0, t));

  let renderCup;
  if (location.protocol !== "file:") {
    import("./trophy.js").then(module => {
      renderCup = module.renderCup;
    }).catch(error => console.warn("Using the trophy image because 3D is unavailable.", error));
  }

  function anchors(width) {
    const widthSpan = .70 * width; // model and fallback fill 70% of the canvas height
    const mobile = innerWidth <= 800;
    const section = (id, x, y, height) => {
      const element = document.getElementById(id);
      return {
        x: x * innerWidth,
        y: element.offsetTop + y * Math.min(element.offsetHeight, innerHeight),
        scale: height * innerHeight / widthSpan
      };
    };
    const slot = (id, fallback) => {
      const element = document.getElementById(id);
      if (!element) return fallback;
      const rect = element.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2,
        y: scrollY + rect.top + rect.height / 2,
        scale: Math.min(1.5, rect.height / widthSpan)
      };
    };

    const hero = section("home", mobile ? .78 : .76, .5, mobile ? .3 : .66);
    if (mobile) {
      const title = heroTitle.getBoundingClientRect();
      hero.y = scrollY + title.top + title.height / 2;
    }
    return [
      hero,
      slot("vsSlot", section("match", .5, .5, .4)),
      section("teams", .5, .5, .5),
      mobile ? section("fixtures", .88, .12, .2) : section("fixtures", .92, .5, .3),
      mobile ? section("register", .86, .72, .25) : section("register", .84, .55, .55)
    ];
  }

  let x, scale, introStart;
  function frame(ms) {
    requestAnimationFrame(frame);
    const width = canvas.clientWidth;
    if (!width || window.holdCup) { canvas.style.opacity = 0; return; }

    const height = innerHeight, scroll = scrollY;
    const winnerRect = winnerSection.getBoundingClientRect();
    if (winnerRect.top < height && winnerRect.bottom > 0) {
      canvas.style.opacity = 0;
      return;
    }
    const stops = anchors(width);
    // Short sections at the top and bottom may never reach the viewport center.
    const maxScroll = document.documentElement.scrollHeight - height;
    const scrollStops = stops.map(stop => Math.min(maxScroll, Math.max(0, stop.y - height / 2)));
    let i = 0;
    while (i < stops.length - 2 && scroll >= scrollStops[i + 1]) i++;
    const from = stops[i], to = stops[i + 1];
    const distance = scrollStops[i + 1] - scrollStops[i];
    const progress = distance > 0 ? clamp((scroll - scrollStops[i]) / distance) : 0;
    const blend = ease(clamp((progress - .12) / .6));
    const targetX = from.x + (to.x - from.x) * blend;
    const targetScale = from.scale + (to.scale - from.scale) * blend;
    const y = from.y + (to.y - from.y) * blend - scroll;
    x = x === undefined || calm ? targetX : x + (targetX - x) * .12;
    scale = scale === undefined || calm ? targetScale : scale + (targetScale - scale) * .12;

    if (introStart === undefined) introStart = ms;
    const intro = calm ? 1 : clamp((ms - introStart) / 1500);
    const drop = (1 - ease(intro)) * -(height * .9);
    const bob = calm ? 0 : Math.sin(ms / 700) * 8;
    const centerY = y + drop + bob;
    canvas.style.opacity = 1;
    canvas.style.transform = `translate(${x - width / 2}px,${centerY - width / 2}px) scale(${scale})`;

    const hasModel = renderCup?.(ms, x, centerY, width, calm) ?? false;
    canvas.classList.toggle("has-model", hasModel);
  }
  requestAnimationFrame(frame);
})();
