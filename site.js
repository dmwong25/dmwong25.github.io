const yearNode = document.querySelector("[data-year]");
if (yearNode) yearNode.textContent = new Date().getFullYear();

const clock = document.querySelector("[data-local-clock]");
if (clock) {
  const pacific = new Intl.DateTimeFormat("en-US", {
    hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles",
  });
  const hour = new Intl.DateTimeFormat("en-US", {
    hour: "numeric", hourCycle: "h23", timeZone: "America/Los_Angeles",
  });
  const horizon = createHorizon(clock.closest("footer"));
  const showTime = () => {
    const now = new Date();
    clock.textContent = " · " + pacific.format(now);
    const localHour = Number(hour.format(now));
    horizon.dataset.light = localHour < 6 || localHour >= 19 ? "night" :
      localHour < 9 || localHour >= 16 ? "gold" : "day";
  };
  showTime();
  setInterval(showTime, 30000);
}

// A small Pacific horizon, drawn once at rest. A passing hand sends a single
// ripple out from the point of contact. There is no idle animation loop.
function createHorizon(footer) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "horizon");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  footer.prepend(svg);
  const element = tag => svg.appendChild(document.createElementNS(ns, tag));
  const light = element("circle");
  const ridges = Array.from({ length: 12 }, () => element("path"));
  const sheen = element("path");
  sheen.setAttribute("class", "glint");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let width, height, lines, animation, origin, start;
  function paint(elapsed) {
    const t = Math.min(1, elapsed / 1450);
    const energy = 11 * Math.min(1, t * 10) * (1 - t) ** 2;
    ridges.forEach((path, i) => {
      const points = lines[i].map(([x, y]) => {
        if (!energy) return x + "," + y;
        const distance = Math.abs(x - origin) - t * 225;
        const swell = Math.exp(-((distance / 100) ** 2)) * Math.cos(distance / 19 - i * .22);
        return x + "," + (y + energy * swell).toFixed(1);
      });
      path.setAttribute("d", "M" + points.join("L"));
    });
    animation = t < 1 ? requestAnimationFrame(tick) : null;
  }
  function tick(now) { paint(Math.max(0, now - start)); }
  function draw() {
    cancelAnimationFrame(animation);
    width = svg.clientWidth;
    height = svg.clientHeight;
    if (!width || !height) { animation = null; return; }
    const center = Math.round(width * .73);
    const radius = Math.round(height * .128);
    light.setAttribute("cx", center);
    light.setAttribute("cy", height * .26);
    light.setAttribute("r", radius);
    const steps = Math.ceil(width / 7);
    lines = ridges.map((_, i) => Array.from({ length: steps + 1 }, (__, j) => {
      const x = Math.round(j * width / steps);
      const u = x / width;
      const swell = .052 * Math.sin(10 * u - i * .28) + .037 * Math.cos(17 * u + i * .14);
      return [x, +(height * (.48 + .036 * i + swell)).toFixed(1)];
    }));
    sheen.setAttribute("d", [1.25, .64, .9, .46, .23].map((length, i) =>
      "M" + (center - radius * length) + " " + (height * (.46 + i * .053)) + "h" + radius * length * 2
    ).join(""));
    paint(1450);
  }
  function ripple(event) {
    if (reduced.matches || !width || document.hidden) return;
    const now = performance.now();
    if (animation && now - start < 180) return;
    origin = event.clientX - svg.getBoundingClientRect().left;
    start = now;
    if (!animation) animation = requestAnimationFrame(tick);
  }
  svg.addEventListener("pointermove", ripple, { passive: true });
  svg.addEventListener("pointerdown", ripple, { passive: true });
  reduced.addEventListener("change", draw);
  if ("ResizeObserver" in window) new ResizeObserver(draw).observe(svg);
  else { draw(); window.addEventListener("resize", draw); }
  return svg;
}

// Follow the reading position without rewriting a visitor's bookmarked URL.
const projectIndex = document.querySelector("[data-project-index]");
if (projectIndex) {
  const links = [...projectIndex.querySelectorAll("a")];
  const projects = links.map(link => document.querySelector(link.hash));
  const showProgress = matchMedia("(min-width: 801px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)");
  let starts;
  let end;
  let current = -1;
  let queued = false;
  function followProject() {
    queued = false;
    const marker = scrollY + innerHeight * .33;
    const index = Math.max(0, starts.findLastIndex(top => top <= marker));
    if (current !== index) {
      links[current]?.removeAttribute("aria-current");
      links[index].setAttribute("aria-current", "location");
      current = index;
    }
    if (showProgress.matches) {
      const length = (starts[index + 1] ?? end) - starts[index];
      const progress = (marker - starts[index]) / length;
      projectIndex.style.setProperty("--read", Math.min(1, Math.max(0, progress)));
    }
  }
  function queueUpdate() {
    if (!queued) requestAnimationFrame(followProject);
    queued = true;
  }
  // Recalculate only after layout changes. Scrolling just moves the marker.
  function measureProjects() {
    starts = projects.map(project => project.getBoundingClientRect().top + scrollY);
    end = projects.at(-1).getBoundingClientRect().bottom + scrollY;
    queueUpdate();
  }
  addEventListener("scroll", queueUpdate, { passive: true });
  addEventListener("resize", measureProjects);
  addEventListener("pageshow", measureProjects);
  showProgress.addEventListener("change", queueUpdate);
  const layout = new ResizeObserver(measureProjects);
  layout.observe(projectIndex);
  projects.forEach(project => layout.observe(project));
  measureProjects();
}

const album = document.querySelector("[data-album]");
if (album) {
  const photos = [...album.querySelectorAll("img")];
  const buttons = [...album.querySelectorAll("button")];
  const caption = album.querySelector("[aria-live]");
  let selected = 0;
  let requested = 0;
  async function showPrint(index) {
    requested = index;
    if (index === selected) return;
    const next = photos[index];
    next.loading = "eager";
    // Keep the previous print in place as the next one loads, even on a fast run of keys.
    try { await next.decode(); } catch { /* Retain the image's alt text on failure. */ }
    if (index !== requested || index === selected) return;
    album.classList.add("turned");
    photos[selected].hidden = true;
    buttons[selected].setAttribute("aria-pressed", "false");
    next.hidden = false;
    buttons[index].setAttribute("aria-pressed", "true");
    caption.textContent = next.dataset.date;
    selected = index;
  }
  buttons.forEach((button, index) => {
    button.addEventListener("click", () => showPrint(index));
    button.addEventListener("keydown", event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      let next;
      if (event.key === "ArrowRight") next = (index + 1) % buttons.length;
      else if (event.key === "ArrowLeft") next = (index + buttons.length - 1) % buttons.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = buttons.length - 1;
      else return;
      event.preventDefault();
      buttons[next].focus();
      showPrint(next);
    });
  });
  album.querySelector('[role="group"]').hidden = false;
}

const tones = document.querySelector("[data-tones]");
if (tones) {
  const print = tones.querySelector(".tone-print");
  const range = print.querySelector("input");
  const options = tones.querySelector(".tone-options");
  const buttons = options.querySelectorAll("button");
  const mono = print.querySelector("img").cloneNode();
  mono.alt = "";
  mono.className = "tone-mono";
  range.before(mono);
  function compare(preset = false) {
    const value = range.valueAsNumber;
    print.classList.toggle("tone-preset", preset);
    print.style.setProperty("--mono", value + "%");
    range.setAttribute("aria-valuetext", value === 0 ? "Color" : value === 100 ? "Black and white" :
      value + "% black and white, " + (100 - value) + "% color");
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button.value === range.value)));
  }
  range.addEventListener("input", () => compare());
  buttons.forEach(button => button.addEventListener("click", () => {
    range.value = button.value;
    compare(true);
  }));
  compare();
  range.hidden = options.hidden = false;
}

for (const sample of document.querySelectorAll("[data-card-sample]")) {
  const button = sample.querySelector("button");
  button.hidden = false;
  button.addEventListener("click", () => {
    const changed = sample.classList.toggle("changed");
    sample.querySelector(".paper-sample > img").setAttribute("aria-hidden", String(changed));
    sample.querySelector(".paper-back").setAttribute("aria-hidden", String(!changed));
    button.textContent = changed ? "Show photo" : "Flip postcard";
  });
}

const masthead = document.querySelector("[data-nav]");
if (masthead) {
  const menu = masthead.querySelector(".site-menu");
  const toggle = menu.querySelector(".menu-toggle");
  const links = menu.querySelector("#main-nav");
  const contact = links.querySelector('[href="#contact"]');
  const atlas = document.querySelector(".atlas-head");
  const narrow = matchMedia("(max-width: 760px)");
  function setMenu(open = false) {
    const compact = narrow.matches || document.body.classList.contains("atlas-open");
    toggle.hidden = !compact;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.firstChild.nodeValue = open ? "Close " : "Menu ";
    links.hidden = compact && !open;
    menu.classList.toggle("expanded", open);
    masthead.classList.toggle("expanded", open && menu.parentElement === masthead);
  }
  function syncNavigation() {
    const onMap = atlas && document.body.classList.contains("atlas-open");
    const parent = onMap ? atlas : masthead;
    if (menu.parentElement !== parent) parent.append(menu);
    contact.setAttribute("href", onMap ? "./index.html#contact" : "#contact");
    setMenu();
  }
  syncNavigation();
  document.addEventListener("atlas:modechange", syncNavigation);
  window.addEventListener("pageshow", syncNavigation);
  narrow.addEventListener("change", () => setMenu());
  toggle.addEventListener("click", () => setMenu(links.hidden));
  links.addEventListener("click", () => setMenu());
  document.addEventListener("click", event => {
    if (menu.classList.contains("expanded") && !menu.contains(event.target)) setMenu();
  });
  menu.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.classList.contains("expanded")) {
      event.preventDefault();
      event.stopPropagation();
      setMenu();
      toggle.focus();
    }
  });
  document.addEventListener("focusin", event => {
    if (menu.classList.contains("expanded") && !menu.contains(event.target)) setMenu();
  });
  if (document.body.classList.contains("home")) {
    const updateBar = () => masthead.classList.toggle("is-scrolled", window.scrollY > 48);
    window.addEventListener("scroll", updateBar, { passive: true });
    window.addEventListener("pageshow", updateBar);
    updateBar();
  }
  addSiteSearch(links, toggle, setMenu);
}

function addSiteSearch(links, toggle, setMenu) {
  const open = document.createElement("button");
  open.type = "button";
  open.className = "open-search";
  open.setAttribute("aria-label", "Search site");
  open.setAttribute("aria-haspopup", "dialog");
  open.setAttribute("aria-keyshortcuts", "Control+K Meta+K");
  open.title = "Search the site (Ctrl or Command + K)";
  open.innerHTML = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><span>Search</span>`;
  links.append(open);

  const dialog = document.createElement("dialog");
  dialog.className = "site-search";
  dialog.setAttribute("aria-label", "Search David’s site");
  dialog.innerHTML = `
    <div class="search-bar">
      <input type="search" aria-label="Search site" placeholder="Search the site" autocomplete="off" enterkeyhint="go" autofocus />
      <button type="button">Close</button>
    </div>
    <p role="status"></p>
    <nav aria-label="Search results"></nav>`;
  document.body.append(dialog);
  const input = dialog.querySelector("input");
  const results = dialog.querySelector("nav");
  const status = dialog.querySelector("[role=status]");
  const projectMarks = new Map([
    ["./work.html#pwc", "pwc-logo.svg"],
    ["./work.html#jimoa", "jimoa-logo.svg"],
    ["./work.html#musicmap", "musicmap-logo.png"],
  ]);
  let find;
  let pending;
  let returnFocus;

  function showResults() {
    if (!find) return;
    const matches = find(input.value);
    results.replaceChildren();
    status.textContent = !matches.length ? "No matches. Try a project, place or artist." :
      input.value.trim() ? (matches.length === 1 ? "1 result" : matches.length + " results") : "Quick links";
    for (const { title, group, href, photo } of matches) {
      const link = document.createElement("a");
      link.href = href;
      if (link.pathname === location.pathname && link.hash) link.search = location.search;
      const detail = document.createElement("small");
      detail.textContent = group;
      const mark = projectMarks.get(href);
      if (photo || mark) {
        const image = new Image(45, 36);
        image.alt = "";
        if (mark) {
          image.className = "project-mark";
          image.src = "./assets/projects/" + mark;
        } else image.src = "./assets/photos/small/frame-" + photo + ".webp";
        image.addEventListener("error", () => image.remove(), { once: true });
        link.append(image);
      }
      const label = document.createElement("span");
      label.textContent = title;
      link.append(label, detail);
      results.append(link);
    }
    results.scrollTop = 0;
  }

  function openSearch() {
    if (document.querySelector("dialog[open]")) return;
    returnFocus = !toggle.hidden && links.contains(document.activeElement) ? toggle : document.activeElement;
    setMenu();
    input.value = "";
    dialog.showModal();
    input.focus();
    if (find) return showResults();
    status.textContent = "Loading…";
    const read = path => fetch(path, { signal: AbortSignal.timeout(5000) }).then(response => {
      if (!response.ok) throw new Error("Catalog unavailable");
      return response.json();
    }).catch(() => undefined);
    pending ??= Promise.all([
      import("./site-search.js"),
      read("./content/recommendations.json"),
      read("./content/photo-index.json"),
    ]).then(([{ createSearch }, picks, photos]) => {
      find = createSearch(picks, photos);
      showResults();
    }).catch(() => {
      pending = null;
      status.textContent = "Search is unavailable. Use the main menu to browse.";
    });
  }
  function closeSearch() {
    dialog.close();
    returnFocus?.focus({ preventScroll: true });
  }
  open.addEventListener("click", openSearch);
  input.addEventListener("input", showResults);
  dialog.querySelector("button").addEventListener("click", closeSearch);
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    closeSearch();
  });
  dialog.addEventListener("click", event => {
    if (event.target === dialog) closeSearch();
    else if (event.target.closest("a") && !event.metaKey && !event.ctrlKey && !event.shiftKey) dialog.close();
  });
  dialog.addEventListener("keydown", event => {
    if (event.isComposing || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeSearch();
    } else if (event.key === "Enter" && event.target === input) {
      event.preventDefault();
      results.firstElementChild?.click();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const down = event.key === "ArrowDown";
      const target = event.target.closest("a");
      const next = target ? (down ? target.nextElementSibling : target.previousElementSibling) :
        (down ? results.firstElementChild : results.lastElementChild);
      (next || input).focus();
    }
  });
  document.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey) return;
    const shortcut = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k";
    if (!shortcut || document.querySelector("dialog[open]")) return;
    event.preventDefault();
    openSearch();
  });
}

const copyEmailButtons = document.querySelectorAll("[data-copy-email]");
copyEmailButtons.forEach((button) => {
  button.hidden = false;
  button.addEventListener("click", async () => {
    const status = button
      .closest(".footer-contact")
      .querySelector("[data-copy-email-status]");
    try {
      await navigator.clipboard.writeText("davidmwong2021@gmail.com");
      status.textContent = "Email address copied.";
    } catch {
      status.textContent =
        "Select and copy the address, or tap it to open your email app.";
    }
  });
});
