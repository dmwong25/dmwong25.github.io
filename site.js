const yearNode = document.querySelector("[data-year]");
if (yearNode) yearNode.textContent = new Date().getFullYear();

const clock = document.querySelector("[data-local-clock]");
if (clock) {
  const pacific = new Intl.DateTimeFormat("en-US", {
    hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles",
  });
  const showTime = () => { clock.textContent = " · " + pacific.format(new Date()); };
  showTime();
  setInterval(showTime, 30000);
}

// Follow the reading position without rewriting a visitor's bookmarked URL.
const projectIndex = document.querySelector("[data-project-index]");
if (projectIndex) {
  const links = [...projectIndex.querySelectorAll("a")];
  const projects = links.map(link => document.querySelector(link.hash));
  let current = -1;
  let queued = false;
  function followProject() {
    queued = false;
    const marker = innerHeight * .33;
    const index = Math.max(0, projects.findLastIndex(project =>
      project.getBoundingClientRect().top <= marker));
    if (current === index) return;
    links[current]?.removeAttribute("aria-current");
    links[index].setAttribute("aria-current", "location");
    current = index;
  }
  function queueUpdate() {
    if (!queued) requestAnimationFrame(followProject);
    queued = true;
  }
  addEventListener("scroll", queueUpdate, { passive: true });
  addEventListener("resize", queueUpdate);
  followProject();
}

const album = document.querySelector("[data-album]");
if (album) {
  const photos = [...album.querySelectorAll("img")];
  const buttons = [...album.querySelectorAll("button")];
  const caption = album.querySelector("[aria-live]");
  buttons.forEach((button, index) => button.addEventListener("click", () => {
    photos.forEach((photo, i) => {
      photo.hidden = i !== index;
      buttons[i].setAttribute("aria-pressed", String(i === index));
    });
    caption.textContent = photos[index].dataset.date;
  }));
  album.querySelector('[role="group"]').hidden = false;
}

for (const sample of document.querySelectorAll("[data-tones], [data-card-sample]")) {
  const button = sample.querySelector("button");
  button.hidden = false;
  button.addEventListener("click", () => {
    const changed = sample.classList.toggle("changed");
    if (sample.hasAttribute("data-tones")) {
      button.setAttribute("aria-pressed", String(changed));
    } else {
      sample.querySelector(".paper-sample > img").setAttribute("aria-hidden", String(changed));
      sample.querySelector(".paper-back").setAttribute("aria-hidden", String(!changed));
      button.textContent = changed ? "Show photo" : "Flip postcard";
    }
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
      if (photo) {
        const image = new Image(45, 36);
        image.alt = "";
        image.src = "./assets/photos/small/frame-" + photo + ".webp";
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
