const yearNode = document.querySelector("[data-year]");
if (yearNode) yearNode.textContent = new Date().getFullYear();

const photoFigures = [...document.querySelectorAll("[data-photo-year]")];
const galleryItems = [...document.querySelectorAll("[data-gallery-item]")];
const filters = [...document.querySelectorAll("[data-filter]")];
const galleryCount = document.querySelector("[data-gallery-count]");
const toolbar = document.querySelector("[data-gallery-toolbar]");
const lightbox = document.querySelector("[data-lightbox]");
let visibleItems = galleryItems;
let activeYear = "all";
const subjectFilter = document.querySelector("[data-subject-filter]");
const emptyGallery = document.querySelector("[data-gallery-empty]");
const resetGalleryButtons = document.querySelectorAll("[data-gallery-reset]");
const appliedFilters = document.querySelector("[data-applied-filters]");
const filterDescription = document.querySelector("[data-filter-description]");
const savedFilter = document.querySelector("[data-saved-filter]");
const savedCount = document.querySelector("[data-saved-count]");
const saveNote = document.querySelector("[data-save-note]");
const savedKey = "david-wong:photo-favorites:v1";
const photoSearch = document.querySelector("[data-photo-search]");
const validPhotoIds = new Set(photoFigures.map((figure) => figure.id));
let savedPhotos = new Set();
let savedOnly = false;
try {
  const stored = JSON.parse(localStorage.getItem(savedKey) || "[]");
  if (Array.isArray(stored))
    savedPhotos = new Set(stored.filter((id) => validPhotoIds.has(id)));
} catch {
  /* Favorites remain usable for this visit if storage is unavailable. */
}
const saveButtons = new Map();
const updateSavedControls = () => {
  if (savedCount) savedCount.textContent = savedPhotos.size;
  savedFilter?.setAttribute("aria-pressed", String(savedOnly));
  saveButtons.forEach((button, id) =>
    button.setAttribute("aria-pressed", String(savedPhotos.has(id))),
  );
};

const filterPhotos = (year) => {
  activeYear = year;
  const subject = subjectFilter?.value || "all";
  const query = photoSearch.value.trim();
  const terms = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  photoFigures.forEach((figure) => {
    const description =
      `${figure.querySelector("img")?.alt || ""} ${figure.querySelector("figcaption")?.textContent || ""} ${figure.dataset.photoSubject} ${figure.dataset.photoYear}`.toLocaleLowerCase();
    figure.hidden =
      (year !== "all" && figure.dataset.photoYear !== year) ||
      (subject === "selected"
        ? !figure.hasAttribute("data-photo-selected")
        : subject !== "all" && figure.dataset.photoSubject !== subject) ||
      (savedOnly && !savedPhotos.has(figure.id)) ||
      !terms.every((term) => description.includes(term));
  });
  filters.forEach((button) =>
    button.setAttribute("aria-pressed", String(button.dataset.filter === year)),
  );
  visibleItems = galleryItems.filter((item) => !item.closest("figure").hidden);
  const criteria = [];
  if (savedOnly) criteria.push("Saved photos");
  if (year !== "all") criteria.push(year);
  if (subject !== "all") criteria.push(subjectFilter.selectedOptions[0].textContent);
  if (query) criteria.push(`“${query}”`);
  appliedFilters.hidden = criteria.length === 0;
  filterDescription.textContent = criteria.join(" · ");
  galleryCount.textContent = criteria.length
    ? `${visibleItems.length} of ${galleryItems.length} photographs`
    : `${galleryItems.length} photographs`;
  if (emptyGallery) emptyGallery.hidden = visibleItems.length !== 0;
  updateSavedControls();
};
photoFigures.forEach((figure) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "photo-save";
  button.setAttribute(
    "aria-label",
    `Save ${figure.querySelector("figcaption span").textContent}`,
  );
  button.innerHTML =
    '<svg class="mark" aria-hidden="true" focusable="false" width="24" height="24"><use href="./assets/marks.svg#save"></use></svg>';
  button.addEventListener("click", () => {
    if (savedPhotos.has(figure.id)) savedPhotos.delete(figure.id);
    else savedPhotos.add(figure.id);
    try {
      localStorage.setItem(savedKey, JSON.stringify([...savedPhotos]));
    } catch {
      if (saveNote)
        saveNote.textContent =
          "Browser storage is unavailable. Your picks will last for this visit only.";
    }
    filterPhotos(activeYear);
    if (figure.hidden) {
      const focusTarget = toolbar.open ? savedFilter : appliedFilters.querySelector("button");
      focusTarget.focus();
    }
  });
  figure.append(button);
  saveButtons.set(figure.id, button);
});
savedFilter?.addEventListener("click", () => {
  savedOnly = !savedOnly;
  filterPhotos(activeYear);
});
updateSavedControls();
resetGalleryButtons.forEach((button) => button.addEventListener("click", () => {
  savedOnly = false;
  if (subjectFilter) subjectFilter.value = "all";
  if (photoSearch) photoSearch.value = "";
  filterPhotos("all");
  const focusTarget = toolbar?.open
    ? filters.find((button) => button.dataset.filter === "all")
    : toolbar?.querySelector("summary");
  focusTarget?.focus();
}));
filters.forEach((button) =>
  button.addEventListener("click", () => filterPhotos(button.dataset.filter)),
);
if (toolbar) toolbar.hidden = false;
subjectFilter?.addEventListener("change", () => filterPhotos(activeYear));
photoSearch?.addEventListener("input", () => filterPhotos(activeYear));

if (galleryItems.length && lightbox) {
  const image = lightbox.querySelector("[data-lightbox-image]");
  const caption = lightbox.querySelector("[data-lightbox-caption]");
  const count = lightbox.querySelector("[data-lightbox-count]");
  const close = lightbox.querySelector("[data-lightbox-close]");
  const previous = lightbox.querySelector("[data-lightbox-previous]");
  const next = lightbox.querySelector("[data-lightbox-next]");
  const copyPhoto = lightbox.querySelector("[data-photo-copy]");
  const askPhoto = lightbox.querySelector("[data-photo-question]");
  const shareStatus = lightbox.querySelector("[data-photo-share-status]");
  const linkFallback = lightbox.querySelector("[data-photo-link-fallback]");
  const linkInput = lightbox.querySelector("[data-photo-link-input]");
  const loadStatus = lightbox.querySelector("[data-photo-load-status]");
  const retryImage = lightbox.querySelector("[data-photo-retry]");
  const imageFrame = image.closest("figure");
  let imageRequest = 0;
  let activeIndex = 0;
  let photoUrl = "";
  let opener;
  const render = (index) => {
    activeIndex = (index + visibleItems.length) % visibleItems.length;
    const item = visibleItems[activeIndex];
    const source = item.querySelector("img");
    const figureCaption = item.closest("figure").querySelector("figcaption");
    // Keep the previous photograph hidden until the current request is decoded.
    // The request counter also prevents a slow earlier image from revealing itself.
    const request = ++imageRequest;
    imageFrame.setAttribute("aria-busy", "true");
    image.style.visibility = "hidden";
    loadStatus.textContent = "Loading photograph…";
    retryImage.hidden = true;
    image.onload = async () => {
      try { await image.decode(); } catch { /* A loaded image can still be shown. */ }
      if (request !== imageRequest || !image.naturalWidth) return;
      image.style.visibility = "visible";
      imageFrame.setAttribute("aria-busy", "false");
      loadStatus.textContent = "";
    };
    image.onerror = () => {
      if (request !== imageRequest) return;
      imageFrame.setAttribute("aria-busy", "false");
      loadStatus.textContent = "This photograph could not load. Try again or choose another.";
      retryImage.hidden = false;
    };
    image.src = source.src;
    image.alt = source.alt;
    caption.textContent = `${source.alt} · ${figureCaption.querySelector("span").textContent} · ${figureCaption.querySelector("time").textContent}`;
    photoUrl = new URL(
      `archive.html#${item.closest("figure").id}`,
      document.baseURI,
    ).href;
    askPhoto.href = `mailto:davidmwong2021@gmail.com?subject=${encodeURIComponent(`About your photograph: ${figureCaption.querySelector("span").textContent}`)}&body=${encodeURIComponent(`Hi David,\n\nI was looking at this photograph: ${source.alt}\n${photoUrl}\n\n`)}`;
    shareStatus.textContent = "";
    linkFallback.hidden = true;
    count.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(visibleItems.length).padStart(2, "0")}`;
    previous.disabled = visibleItems.length <= 1;
    next.disabled = visibleItems.length <= 1;
  };
  const openPhoto = (item) => {
    opener = item;
    render(visibleItems.indexOf(item));
    if (!lightbox.open) lightbox.showModal();
    document.body.classList.add("lightbox-open");
  };
  const openLinkedPhoto = () => {
    const figure = photoFigures.find((figure) => `#${figure.id}` === location.hash);
    if (!figure) return;
    if (figure.hidden) {
      savedOnly = false;
      subjectFilter.value = "all";
      photoSearch.value = "";
      filterPhotos("all");
    }
    figure.scrollIntoView({ block: "start", behavior: "instant" });
    openPhoto(figure.querySelector("[data-gallery-item]"));
  };
  window.addEventListener("hashchange", openLinkedPhoto);
  if (location.hash) requestAnimationFrame(openLinkedPhoto);
  galleryItems.forEach((item) => {
    item.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
        return;
      event.preventDefault();
      openPhoto(item);
    });
  });
  copyPhoto.addEventListener("click", async () => {
    const url = photoUrl;
    try {
      await navigator.clipboard.writeText(url);
      if (!lightbox.open || photoUrl !== url) return;
      shareStatus.textContent = "Photo link copied.";
    } catch {
      if (!lightbox.open || photoUrl !== url) return;
      linkInput.value = url;
      linkFallback.hidden = false;
      linkInput.focus();
      linkInput.select();
      shareStatus.textContent = "Copy the link below to share this photograph.";
    }
  });
  close.addEventListener("click", () => lightbox.close());
  retryImage.addEventListener("click", () => {
    image.removeAttribute("src");
    render(activeIndex);
  });
  previous.addEventListener("click", () => render(activeIndex - 1));
  next.addEventListener("click", () => render(activeIndex + 1));
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });
  lightbox.addEventListener("close", () => {
    imageRequest++;
    image.onload = null;
    image.onerror = null;
    document.body.classList.remove("lightbox-open");
    image.removeAttribute("src");
    opener?.focus({ preventScroll: true });
  });
  lightbox.addEventListener("keydown", (event) => {
    if (
      visibleItems.length > 1 && !event.target.matches("input, textarea") &&
      (event.key === "ArrowLeft" || event.key === "ArrowRight")
    ) {
      event.preventDefault();
      render(activeIndex + (event.key === "ArrowLeft" ? -1 : 1));
    }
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
        "Select and copy the email address above, or select the email link.";
    }
  });
});


const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const reel = document.querySelector("[data-reel]");
if (reel) {
  const frames = [...reel.querySelectorAll(".reel-frame")];
  const printLinks = frames.map((frame) => frame.querySelector("a"));
  const proofStrip = document.querySelector(".proof-strip");
  const proofLinks = [...(proofStrip?.querySelectorAll("a") || [])];
  const controls = document.querySelector("[data-reel-controls]");
  const position = controls.querySelector(".reel-position");
  let current = frames.findIndex((frame) => frame.hasAttribute("data-start"));
  let target = null;

  function distanceFromCenter(frame) {
    const box = frame.getBoundingClientRect();
    const viewport = reel.getBoundingClientRect();
    return box.left + box.width / 2 - viewport.left - viewport.width / 2;
  }

  function setCurrent(index) {
    current = index;
    printLinks.forEach((link, i) => { link.tabIndex = i === index ? 0 : -1; });
    for (const proof of proofLinks) {
      if (proof.hash === "#" + frames[index].id) proof.setAttribute("aria-current", "true");
      else proof.removeAttribute("aria-current");
    }
    const title = frames[index].querySelector("figcaption span").textContent;
    const count = String(index + 1).padStart(2, "0");
    position.textContent = count + " / " + String(frames.length).padStart(2, "0");
    position.setAttribute("aria-label", title + ", photograph " + (index + 1) + " of " + frames.length);
  }

  function select(index) {
    target = (index + frames.length) % frames.length;
    const distance = distanceFromCenter(frames[target]);
    // A subpixel correction can snap an already centered print to its neighbor.
    if (Math.abs(distance) > 1) {
      reel.scrollBy({
        left: distance,
        behavior: "instant",
      });
    }
    setCurrent(target);
  }

  function indexForHash(hash) {
    return frames.findIndex((frame) => "#" + frame.id === hash);
  }
  proofLinks.forEach((proof) => {
    proof.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const index = indexForHash(proof.hash);
      if (index < 0) return;
      event.preventDefault();
      select(index);
      if (event.detail === 0) printLinks[index].focus({ preventScroll: true });
    });
  });
  window.addEventListener("hashchange", () => {
    const index = indexForHash(location.hash);
    if (index >= 0) select(index);
  });

  function syncPosition() {
    const distances = frames.map((frame) => Math.abs(distanceFromCenter(frame)));
    const nearest = distances.indexOf(Math.min(...distances));
    if (target !== null) {
      if (nearest === target && distances[nearest] < 2) target = null;
      else return;
    }
    if (current !== nearest) {
      const hadFocus = reel.contains(document.activeElement);
      setCurrent(nearest);
      if (hadFocus) printLinks[nearest].focus({ preventScroll: true });
    }
  }
  // Give the selected print a matching snapshot on its way into the archive.
  reel.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    history.replaceState({ ...history.state, selectedPrint: link.hash }, "");
    for (const frame of frames) frame.classList.toggle("opening-print", frame.contains(link));
  });
  window.addEventListener("pageshow", (event) => {
    for (const frame of frames) frame.classList.remove("opening-print");
    if (!event.persisted && performance.getEntriesByType("navigation")[0]?.type !== "back_forward") return;
    const index = printLinks.findIndex((link) => link.hash === history.state?.selectedPrint);
    if (index >= 0) {
      // Browser history can restore nested scroll positions after pageshow.
      requestAnimationFrame(() => {
        select(index);
        printLinks[index].focus({ preventScroll: true });
      });
    }
  });
  controls.hidden = false;
  reel.tabIndex = -1;
  reel.dataset.enhanced = "";
  for (const link of [...printLinks, ...proofLinks]) {
    link.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight Home End");
  }
  const linkedIndex = indexForHash(location.hash);
  select(linkedIndex >= 0 ? linkedIndex : current);
  controls.querySelector("[data-reel-prev]").addEventListener("click", () => select((target ?? current) - 1));
  controls.querySelector("[data-reel-next]").addEventListener("click", () => select((target ?? current) + 1));
  reel.addEventListener("scroll", syncPosition, { passive: true });
  reel.addEventListener("scrollend", () => { target = null; syncPosition(); });
  for (const eventName of ["pointerdown", "wheel"]) {
    reel.addEventListener(eventName, () => { target = null; }, { passive: true });
  }
  function browseWithKeys(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "Enter" && event.target === reel) {
      event.preventDefault();
      printLinks[current].click();
      return;
    }
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const fromProof = event.target.closest(".proof-strip a");
    const from = fromProof ? indexForHash(fromProof.hash) : current;
    if (event.key === "Home") select(0);
    else if (event.key === "End") select(frames.length - 1);
    else select(from + (event.key === "ArrowLeft" ? -1 : 1));
    printLinks[current].focus({ preventScroll: true });
  }
  reel.addEventListener("keydown", browseWithKeys);
  proofStrip?.addEventListener("keydown", browseWithKeys);
}

const layouts = document.querySelector("[data-layout-switch]");
if (layouts) {
  const gallery = layouts.closest("[data-gallery]");
  const buttons = [...layouts.querySelectorAll("[data-layout]")];
  layouts.hidden = false;
  buttons.forEach((button) => button.addEventListener("click", () => {
    if (button.getAttribute("aria-pressed") === "true") return;
    const animated = [];
    if (!reducedMotion.matches) {
      for (const figure of photoFigures) {
        if (figure.hidden) continue;
        const before = figure.getBoundingClientRect();
        if (before.bottom > 0 && before.top < window.innerHeight) animated.push({ figure, before });
      }
    }
    gallery.dataset.density = button.dataset.layout;
    buttons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
    const shifts = animated.map(({ figure, before }) => {
      const after = figure.getBoundingClientRect();
      return { figure, x: before.left - after.left, y: before.top - after.top };
    });
    for (const { figure, x, y } of shifts) {
      figure.animate([
        { transform: 'translate(' + x + 'px, ' + y + 'px)', opacity: .65 },
        { transform: "none", opacity: 1 },
      ], { duration: 360, easing: "cubic-bezier(.22,.74,.24,1)" });
    }
  }));
}

const nextTrack = document.querySelector("[data-next-track]");
if (nextTrack) {
  const single = nextTrack.closest(".shelf-single");
  const tracks = [...single.querySelectorAll("[data-album-track]")];
  const jacket = single.querySelector("[data-sleeve-art]");
  let current = tracks.findIndex((track) => !track.hidden);
  nextTrack.hidden = tracks.length < 2;
  nextTrack.addEventListener("click", () => {
    tracks[current].hidden = true;
    current = (current + 1) % tracks.length;
    tracks[current].hidden = false;
    if (!reducedMotion.matches && jacket.animate) {
      jacket.getAnimations().forEach((animation) => animation.cancel());
      jacket.animate(
        [
          { transform: "rotate(-5deg) rotateY(0deg)" },
          { transform: "rotate(-2deg) rotateY(-82deg)", offset: 0.45 },
          { transform: "rotate(-5deg) rotateY(0deg)" },
        ],
        { duration: 350, easing: "ease-in-out" },
      );
    }
  });
}

if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.06 });
  const sections = document.querySelectorAll(
    ".shelf-index, .desk-record, .photo-item, .project-spread, .timeline-row, .note-photo, .recommendation-group",
  );
  sections.forEach((section) => observer.observe(section));
}
