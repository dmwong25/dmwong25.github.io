import { places } from "./photo-stories.js";
import { covers } from "./atlas-covers.js";

const photoFigures = [...document.querySelectorAll("[data-photo-year]")];
const galleryItems = [...document.querySelectorAll("[data-gallery-item]")];
const filters = [...document.querySelectorAll("[data-filter]")];
const galleryCount = document.querySelector("[data-gallery-count]");
const gallery = document.querySelector("[data-gallery]");
const toolbar = document.querySelector("[data-gallery-toolbar]");
const openFilters = document.querySelector("[data-open-filters]");
const filterPanel = document.getElementById("photo-tools");
const shortcuts = document.querySelector("[data-gallery-shortcuts]");
const jumpFilters = shortcuts.querySelector("[data-jump-filters]");
const quickCount = shortcuts.querySelector("[data-quick-count]");
let returnPhoto;
const randomFrame = document.querySelector("[data-random-frame]");
const layouts = document.querySelectorAll("[data-layout]");
openFilters?.addEventListener("click", () => {
  filterPanel.hidden = !filterPanel.hidden;
  openFilters.setAttribute("aria-expanded", String(!filterPanel.hidden));
  if (!filterPanel.hidden || !returnPhoto) return;
  const target = visibleItems.includes(returnPhoto) ? returnPhoto : visibleItems[0];
  returnPhoto = null;
  if (target) {
    target.scrollIntoView({ block: "center", behavior: "instant" });
    target.focus({ preventScroll: true });
  }
});
layouts.forEach(button => button.addEventListener("click", () => {
  gallery.classList.toggle("as-index", button.dataset.layout === "index");
  gallery.classList.toggle("as-sheet", button.dataset.layout === "sheet");
  layouts.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
}));
const lightbox = document.querySelector("[data-lightbox]");
let visibleItems = galleryItems;
let activeYear = "all";
const subjectFilter = document.querySelector("[data-subject-filter]");
const emptyGallery = document.querySelector("[data-gallery-empty]");
const resetGalleryButtons = document.querySelectorAll("[data-gallery-reset]");
const clearFilters = document.querySelector("[data-clear-filters]");
const appliedFilters = document.querySelector("[data-applied-filters]");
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

const placeByFrame = new Map();
for (const place of places) {
  for (const id of place.frames) placeByFrame.set(id, place);
  const cover = covers[place.id]?.frame;
  if (cover) placeByFrame.set(cover, place);
}
const fold = text => text.normalize("NFD").replace(/[\u0300-\u036fʻ’'.,]/g, "").toLowerCase().trim();
const searchable = photoFigures.map(figure => {
  const place = placeByFrame.get(figure.id.slice("frame-".length));
  return fold([
    figure.querySelector("img").alt,
    figure.querySelector("figcaption span").textContent,
    figure.querySelector("time").textContent,
    figure.dataset.photoSubject,
    figure.dataset.photoYear,
    place?.name,
    place?.region,
  ].join(" "));
});

const filterPhotos = (year) => {
  activeYear = year;
  const subject = subjectFilter?.value || "all";
  const terms = fold(photoSearch.value).split(/\s+/).filter(Boolean);
  photoFigures.forEach((figure, index) => {
    figure.hidden =
      (year !== "all" && figure.dataset.photoYear !== year) ||
      (subject === "selected"
        ? !figure.hasAttribute("data-photo-selected")
        : subject !== "all" && figure.dataset.photoSubject !== subject) ||
      (savedOnly && !savedPhotos.has(figure.id)) ||
      !terms.every((term) => searchable[index].includes(term));
  });
  filters.forEach((button) =>
    button.setAttribute("aria-pressed", String(button.dataset.filter === year)),
  );
  visibleItems = galleryItems.filter((item) => !item.closest("figure").hidden);
  if (randomFrame) randomFrame.disabled = !visibleItems.length;
  if (openFilters) {
    const total = Number(year !== "all") + Number(subject !== "all") + Number(terms.length > 0);
    openFilters.textContent = total ? `Filters (${total})` : "Filters";
    jumpFilters.textContent = openFilters.textContent;
  }
  quickCount.textContent = visibleItems.length + (visibleItems.length === 1 ? " photo" : " photos");
  if (galleryCount)
    galleryCount.textContent = `${visibleItems.length} ${visibleItems.length === 1 ? "photograph" : "photographs"}`;
  if (emptyGallery) emptyGallery.hidden = visibleItems.length !== 0;
  const criteria = [
    year !== "all" && year,
    subject !== "all" && subjectFilter.selectedOptions[0].textContent,
    savedOnly && "Saved photos",
    photoSearch.value.trim(),
  ].filter(Boolean);
  appliedFilters.hidden = !criteria.length;
  appliedFilters.querySelector("span").textContent = criteria.join(" · ");
  updateSavedControls();
};
function toggleSave(figure) {
  if (savedPhotos.has(figure.id)) savedPhotos.delete(figure.id);
  else savedPhotos.add(figure.id);
  try {
    localStorage.setItem(savedKey, JSON.stringify([...savedPhotos]));
  } catch {
    saveNote.textContent = "Browser storage is unavailable. Your picks will last for this visit only.";
  }
  filterPhotos(activeYear);
}
photoFigures.forEach((figure) => {
  const description = document.createElement("span");
  description.className = "index-description";
  description.setAttribute("aria-hidden", "true");
  description.textContent = figure.querySelector("img").alt;
  figure.querySelector("[data-gallery-item]").append(description);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "photo-save";
  button.setAttribute(
    "aria-label",
    `Save ${figure.querySelector("figcaption span").textContent}`,
  );
  button.innerHTML =
    '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg>';
  button.addEventListener("click", () => {
    toggleSave(figure);
    if (figure.hidden) clearFilters.focus();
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
  (filterPanel.hidden ? openFilters : filters[0])?.focus();
}));
filters.forEach((button) =>
  button.addEventListener("click", () => filterPhotos(button.dataset.filter)),
);
if (toolbar) toolbar.hidden = false;
if ("IntersectionObserver" in window) {
  quickCount.textContent = visibleItems.length + " photos";
  let toolsInView = true;
  let galleryInView = false;
  const observeToolbar = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === toolbar) toolsInView = entry.isIntersecting;
      if (entry.target === gallery) galleryInView = entry.isIntersecting;
    }
    shortcuts.hidden = toolsInView || !galleryInView;
  });
  observeToolbar.observe(toolbar);
  observeToolbar.observe(gallery);
}
jumpFilters.addEventListener("click", () => {
  const middle = innerHeight / 2;
  returnPhoto = visibleItems.find(item => item.getBoundingClientRect().bottom > middle) || visibleItems.at(-1);
  if (filterPanel.hidden) openFilters.click();
  toolbar.scrollIntoView({ block: "start", behavior: "instant" });
  openFilters.focus({ preventScroll: true });
});
toolbar.addEventListener("keydown", event => {
  if (event.key === "Escape" && !filterPanel.hidden && !(event.target === photoSearch && photoSearch.value)) {
    event.preventDefault();
    openFilters.click();
    if (toolbar.contains(document.activeElement) || document.activeElement === document.body) openFilters.focus();
  }
});
subjectFilter?.addEventListener("change", () => filterPhotos(activeYear));
photoSearch?.addEventListener("input", () => filterPhotos(activeYear));

// A shared photo link must stay reachable even after a year filter was selected.
const revealLinkedPhoto = () => {
  const target = photoFigures.find(
    (figure) => `#${figure.id}` === location.hash,
  );
  if (!target) return;
  if (target.hidden) {
    savedOnly = false;
    if (subjectFilter) subjectFilter.value = "all";
    if (photoSearch) photoSearch.value = "";
    filterPhotos("all");
  }
  target.scrollIntoView({ block: "start", behavior: "instant" });
  const link = target.querySelector("[data-gallery-item]");
  if (!lightbox.open) link.click();
};
window.addEventListener("hashchange", revealLinkedPhoto);
if (location.hash) requestAnimationFrame(revealLinkedPhoto);

const exhibition = document.querySelector("[data-exhibition]");
const featureLink = exhibition.querySelector("[data-feature-open]");
const filmstrip = exhibition.querySelector(".filmstrip");
const slides = [...filmstrip.querySelectorAll("[data-feature]")];
const featuredItems = slides.map(slide =>
  document.getElementById(slide.dataset.feature).querySelector("[data-gallery-item]"));
const play = exhibition.querySelector("[data-slideshow]");
const featureCaption = exhibition.querySelector("[data-feature-caption]");
const featureError = exhibition.querySelector(".feature-error");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const number = value => String(value).padStart(2, "0");
const wrap = (index, length) => (index + length) % length;
let selection = 0;
let requested = 0;
let generation = 0;
let timer;
let playing = false;

// Swipes leave vertical scrolling and browser pinch zoom available. When zoomed,
// the same pointer movement pans the photo instead of turning the page.
function gestures(surface, step, pan) {
  let drag;
  let suppressClick = false;
  surface.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || event.target.closest("button")) return;
    suppressClick = false;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0 };
    surface.setPointerCapture(event.pointerId);
  });
  surface.addEventListener("pointermove", event => {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) > 7) suppressClick = true;
    if (suppressClick && pan) pan(dx - drag.dx, dy - drag.dy);
    drag.dx = dx;
    drag.dy = dy;
  });
  surface.addEventListener("pointerup", event => {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag = null;
    if (Math.abs(dx) > 38 && Math.abs(dx) > 1.3 * Math.abs(dy)) {
      suppressClick = true;
      step(dx < 0 ? 1 : -1);
    }
  });
  surface.addEventListener("pointercancel", () => { drag = null; });
  surface.addEventListener("click", event => {
    if (!suppressClick || !event.detail) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    suppressClick = false;
  }, true);
}

function stopShow() {
  clearTimeout(timer);
  if (playing) {
    // A late image decode must not move the show after a pause.
    generation++;
    requested = selection;
  }
  playing = false;
  play.classList.remove("playing");
  play.querySelector("span").textContent = "Slideshow";
  play.setAttribute("aria-label", "Play slideshow");
  featureCaption.setAttribute("aria-live", "polite");
}
function schedule() {
  clearTimeout(timer);
  if (playing) timer = setTimeout(() => selectFeature(requested + 1, true), 6000);
}
function alignStrip(button) {
  const offset = button.getBoundingClientRect().left - filmstrip.getBoundingClientRect().left;
  if (offset < 7 || offset + button.offsetWidth > filmstrip.clientWidth - 7) {
    filmstrip.scrollBy({
      left: offset + (button.offsetWidth - filmstrip.clientWidth) / 2,
      behavior: motion.matches ? "instant" : "smooth",
    });
  }
}
async function selectFeature(index, automatic = false) {
  if (!automatic) stopShow();
  const request = ++generation;
  requested = wrap(index, slides.length);
  featureError.textContent = "";
  if (requested === selection) {
    alignStrip(slides[selection]);
    schedule();
    return;
  }
  const item = featuredItems[requested];
  const slide = slides[requested];
  const source = item.querySelector("img");
  const next = new Image();
  next.alt = source.alt;
  next.draggable = false;
  next.style.objectPosition = slide.dataset.x + "% 50%";
  next.sizes = "(max-width: 800px) 100vw, 91vw";
  next.srcset = source.srcset;
  next.src = item.href;
  try {
    await next.decode();
  } catch {
    if (generation !== request) return;
    stopShow();
    featureError.textContent = "Couldn’t load that photo. Choose another or try again.";
    return;
  }
  if (request !== generation) return;
  const previous = featureLink.querySelector("img");
  const title = slide.getAttribute("aria-label");
  selection = requested;
  featureLink.href = item.href;
  featureLink.setAttribute("aria-label", "View " + title + " in full");
  featureCaption.querySelector("[data-feature-title]").textContent = title;
  featureCaption.querySelector("[data-position]").textContent = number(selection + 1) + " / " + number(slides.length);
  featureCaption.querySelector("[data-feature-date]").textContent = item.closest("figure").querySelector("time").textContent;
  slides.forEach(button => button.setAttribute("aria-pressed", String(button === slide)));
  alignStrip(slide);
  // Only the last completed pair of prints may be visible, even on rapid navigation.
  for (const old of featureLink.querySelectorAll("[aria-hidden].leaving")) old.remove();
  previous.setAttribute("aria-hidden", "true");
  previous.className = "leaving";
  featureLink.prepend(next);
  if (motion.matches || !next.animate) {
    previous.remove();
  } else {
    const fade = previous.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: "forwards" });
    fade.onfinish = () => previous.remove();
    next.animate([{ transform: "scale(1.025)" }, { transform: "none" }], { duration: 700, easing: "ease-out" });
    featureCaption.animate([{ opacity: 0, translate: "0 6px" }, { opacity: 1, translate: "0 0" }], { duration: 400 });
  }
  schedule();
}

filmstrip.hidden = false;
play.hidden = false;
exhibition.querySelector("[data-feature-controls]").hidden = false;
stopShow();
slides.forEach((slide, index) => slide.addEventListener("click", () => selectFeature(index)));
exhibition.querySelectorAll("[data-feature-step]").forEach(button => {
  button.addEventListener("click", () => selectFeature(requested + Number(button.dataset.featureStep)));
});
play.addEventListener("click", () => {
  if (playing) return stopShow();
  playing = true;
  play.classList.add("playing");
  play.querySelector("span").textContent = "Pause";
  play.setAttribute("aria-label", "Pause slideshow");
  featureCaption.setAttribute("aria-live", "off");
  schedule();
});
gestures(featureLink, step => selectFeature(requested + step));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopShow();
});
exhibition.addEventListener("focusout", event => {
  if (event.relatedTarget && !exhibition.contains(event.relatedTarget)) stopShow();
});
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < .25) stopShow();
  }, { threshold: .25 });
  observer.observe(featureLink);
}
document.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey || lightbox.open ||
      document.querySelector(".masthead.expanded") || event.defaultPrevented) return;
  if (event.target !== document.body && !exhibition.contains(event.target)) return;
  if (featureLink.getBoundingClientRect().bottom < 80) return;
  if (event.key === "Escape") stopShow();
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  selectFeature(requested + (event.key === "ArrowLeft" ? -1 : 1));
  if (filmstrip.contains(event.target)) slides[requested].focus({ preventScroll: true });
});

if (galleryItems.length && lightbox) {
  const image = lightbox.querySelector("[data-lightbox-image]");
  const caption = lightbox.querySelector("[data-lightbox-caption]");
  const count = lightbox.querySelector("[data-lightbox-count]");
  const close = lightbox.querySelector("[data-lightbox-close]");
  const previous = lightbox.querySelector("[data-lightbox-previous]");
  const next = lightbox.querySelector("[data-lightbox-next]");
  const copyPhoto = lightbox.querySelector("[data-photo-copy]");
  const makePostcard = lightbox.querySelector("[data-photo-postcard]");
  const askPhoto = lightbox.querySelector("[data-photo-question]");
  const shareStatus = lightbox.querySelector("[data-photo-share-status]");
  const linkFallback = lightbox.querySelector("[data-photo-link-fallback]");
  const linkInput = lightbox.querySelector("[data-photo-link-input]");
  const loadStatus = lightbox.querySelector("[data-photo-load-status]");
  const retryImage = lightbox.querySelector("[data-photo-retry]");
  const imageFrame = image.closest("figure");
  const viewport = lightbox.querySelector(".print-window");
  const zoom = lightbox.querySelector("[data-zoom]");
  const save = lightbox.querySelector("[data-viewer-save]");
  const setLabel = lightbox.querySelector("[data-lightbox-set]");
  let viewing = [];
  let offsetX = 0, offsetY = 0;
  let magnified = false;
  function shift(dx, dy) {
    if (!magnified || !image.naturalWidth) return;
    const width = viewport.clientWidth, height = viewport.clientHeight;
    const fit = Math.min(width / image.naturalWidth, height / image.naturalHeight);
    const bound = (offset, size, frame) => {
      const limit = Math.max(0, (size * fit * 2.5 - frame) / 2);
      return Math.min(limit, Math.max(-limit, offset));
    };
    offsetX = bound(offsetX + dx, image.naturalWidth, width);
    offsetY = bound(offsetY + dy, image.naturalHeight, height);
    image.style.transform = `translate(${offsetX}px,${offsetY}px) scale(2.5)`;
  }
  function magnify(enabled, event) {
    magnified = enabled;
    zoom.setAttribute("aria-pressed", String(enabled));
    zoom.querySelector("span").textContent = enabled ? "Fit" : "Zoom";
    zoom.setAttribute("aria-label", enabled ? "Fit photograph to screen" : "Zoom into photograph");
    viewport.classList.toggle("zoomed", enabled);
    offsetX = offsetY = 0;
    image.style.transform = "";
    if (!enabled) return;
    const rect = viewport.getBoundingClientRect();
    shift(event ? (rect.left + rect.width / 2 - event.clientX) * 1.5 : 0,
          event ? (rect.top + rect.height / 2 - event.clientY) * 1.5 : 0);
  }
  zoom.addEventListener("click", () => magnify(!magnified));
  gestures(viewport, direction => {
    if (!magnified) render(activeIndex + direction);
  }, shift);
  viewport.addEventListener("click", event => {
    if (!zoom.disabled && !event.target.closest("button")) magnify(!magnified, event);
  });
  window.addEventListener("resize", () => shift(0, 0));
  function updateViewerSave() {
    const saved = savedPhotos.has(viewing[activeIndex].closest("figure").id);
    save.setAttribute("aria-pressed", String(saved));
    save.querySelector("span").textContent = saved ? "Saved" : "Save";
  }
  save.addEventListener("click", () => {
    const figure = viewing[activeIndex].closest("figure");
    toggleSave(figure);
    if (savedOnly && viewing !== featuredItems) {
      viewing = visibleItems;
      if (!viewing.length) {
        lightbox.close();
        return;
      }
      render(activeIndex);
    } else updateViewerSave();
  });
  let imageRequest = 0;
  let activeIndex = 0;
  let photoUrl = "";
  let opener;
  const render = (index) => {
    activeIndex = wrap(index, viewing.length);
    const item = viewing[activeIndex];
    updateViewerSave();
    magnify(false);
    zoom.disabled = true;
    previous.disabled = next.disabled = viewing.length < 2;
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
      zoom.disabled = false;
      imageFrame.setAttribute("aria-busy", "false");
      loadStatus.textContent = "";
    };
    image.onerror = () => {
      if (request !== imageRequest) return;
      imageFrame.setAttribute("aria-busy", "false");
      loadStatus.textContent = "This photograph could not load. Try again or choose another.";
      retryImage.hidden = false;
    };
    image.src = item.href;
    image.alt = source.alt;
    caption.textContent = `${source.alt} · ${figureCaption.querySelector("span").textContent} · ${figureCaption.querySelector("time").textContent}`;
    const frame = item.closest("figure").id.slice("frame-".length);
    const place = placeByFrame.get(frame);
    if (place) {
      const map = document.createElement("a");
      map.href = "./stories.html#map/" + place.id + (place.frames.includes(frame) ? "/" + frame : "");
      map.textContent = place.name;
      map.setAttribute("aria-label", "See " + place.name + " on the travel map");
      caption.append(" · ", map);
    }
    photoUrl = new URL(
      `archive.html#${item.closest("figure").id}`,
      document.baseURI,
    ).href;
    askPhoto.href = `mailto:davidmwong2021@gmail.com?subject=${encodeURIComponent(`About your photograph: ${figureCaption.querySelector("span").textContent}`)}&body=${encodeURIComponent(`Hi David,\n\nI was looking at this photograph: ${source.alt}\n${photoUrl}\n\n`)}`;
    shareStatus.textContent = "";
    linkFallback.hidden = true;
    count.textContent = number(activeIndex + 1) + " / " + number(viewing.length);
  };
  function openViewer(trigger, index, items = visibleItems) {
    if (index < 0 || !items.length) return;
    stopShow();
    generation++;
    requested = selection;
    viewing = items;
    setLabel.textContent = items === featuredItems ? "Selected" : "Archive";
    opener = trigger;
    render(index);
    lightbox.showModal();
    document.body.classList.add("lightbox-open");
  }
  featureLink.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openViewer(featureLink, selection, featuredItems);
  });
  randomFrame?.addEventListener("click", () =>
    openViewer(randomFrame, Math.floor(Math.random() * visibleItems.length)));
  galleryItems.forEach((item) => {
    item.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
        return;
      event.preventDefault();
      openViewer(item, visibleItems.indexOf(item));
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
  makePostcard?.addEventListener("click", () => {
    const frame = viewing[activeIndex].closest("figure").id;
    lightbox.addEventListener("close", () => {
      document.dispatchEvent(new CustomEvent("postcard:select", { detail: frame }));
      const section = document.getElementById("postcard");
      if (location.hash === "#postcard") section.scrollIntoView({ behavior: "instant" });
      else location.hash = "postcard";
      document.getElementById("postcard-heading").focus({ preventScroll: true });
    }, { once: true });
    lightbox.close();
  });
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
    magnify(false);
    if (viewing === featuredItems && selection !== activeIndex) selectFeature(activeIndex);
    if (opener?.closest("figure")?.hidden || opener?.disabled) clearFilters.focus();
    else opener?.focus({ preventScroll: true });
  });
  lightbox.addEventListener("keydown", (event) => {
    if (event.target.matches("input, textarea")) return;
    if (magnified && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
      event.preventDefault();
      shift(event.key === "ArrowLeft" ? 84 : event.key === "ArrowRight" ? -84 : 0,
            event.key === "ArrowUp" ? 84 : event.key === "ArrowDown" ? -84 : 0);
      return;
    }
    if (!zoom.disabled && (event.key === "+" || event.key === "-" || event.key === "=")) {
      if (event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      magnify(event.key !== "-");
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      render(activeIndex + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });
}
