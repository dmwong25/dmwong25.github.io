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
      button.textContent = changed ? "Show photo ↻" : "Flip postcard ↻";
    }
  });
}

const nav = document.querySelector("[data-nav]");
if (nav) {
  const toggle = nav.querySelector(".menu-toggle");
  const links = nav.querySelector("nav");
  const narrow = matchMedia("(max-width: 760px)");
  function setMenu(open) {
    toggle.hidden = !narrow.matches;
    toggle.setAttribute("aria-expanded", String(open));
    links.hidden = narrow.matches && !open;
    nav.classList.toggle("expanded", open);
  }
  setMenu(false);
  narrow.addEventListener("change", () => setMenu(false));
  toggle.addEventListener("click", () => setMenu(links.hidden));
  links.addEventListener("click", () => setMenu(false));
  document.addEventListener("click", event => {
    if (nav.classList.contains("expanded") && !nav.contains(event.target)) setMenu(false);
  });
  nav.addEventListener("keydown", event => {
    if (event.key === "Escape" && nav.classList.contains("expanded")) {
      setMenu(false);
      toggle.focus();
    }
  });
  nav.addEventListener("focusout", event => {
    if (!nav.contains(event.relatedTarget) && nav.classList.contains("expanded")) setMenu(false);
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
