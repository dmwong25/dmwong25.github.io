import { stories, places, visitedRegions, findFrame, postcardLink, trackLink, closestStories, regionsOf, coverage } from "./photo-stories.js";
import { createMap } from "./world.js";
import { coverFor } from "./atlas-covers.js";

const $ = query => document.querySelector(query);
const number = n => String(n).padStart(2, "0");
const reader = $("[data-reader]");
const atlas = $("[data-atlas]");
const shelf = $(".story-shelf");
const art = $("[data-print]");
let current;
let place;
let mapMode;
const storyHash = photo => "#stories/" + photo.id;
const mapHash = (location, id) => "#map/" + location.id + (id ? "/" + id : "") + (trip ? "/trip" : "");
const urlFor = photo => "./archive.html#frame-" + photo.id;
const smallPhoto = photo => "./assets/photos/small/frame-" + photo.id + ".webp";

function choose(hash, replace = false) {
  if (location.hash !== hash) history[replace ? "replaceState" : "pushState"](null, "", hash);
  render();
}

function updateImage(link, photo) {
  link.href = urlFor(photo);
  const image = link.querySelector("img");
  if (image.dataset.id === photo.id) return;
  image.dataset.id = photo.id;
  image.alt = photo.alt;
  image.removeAttribute("srcset");
  image.src = smallPhoto(photo);
  if (link === art) {
    image.srcset = smallPhoto(photo) + " 640w, ./assets/photos/frame-" + photo.id + ".webp " + photo.width + "w";
  }
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    image.animate([{ opacity: .48 }, { opacity: 1 }], { duration: 330, easing: "ease-out" });
  }
}

const chapters = $(".story-contents");
const years = $(".atlas-years");
const regions = $(".atlas-regions");
const search = $("#find-place");
const yearList = [...new Set(places.flatMap(item => item.years))].sort((a,b) => b-a);
let year = 0;
let trip;
const tripStrip = $(".trip-strip");
let matches = places;
let areaMatches = visitedRegions;
let photoSet = [];
let lastChapter;
let centerMap = false;
let chapterButtons = [];
const fold = text => text.normalize("NFD").replace(/[\u0300-\u036fʻ’'.,]/g, "").toLowerCase().trim();
const byYear = item => item.frames.filter(id => trip ? findFrame(id).story === trip
  : !year || findFrame(id).photo.date.endsWith(String(year)));
const dateLabel = item => item.years.filter(y => !year || y === year).join(" · ");
const map = createMap($("[data-world]"), selectPlace);
const frameLocation = photo => places.find(item => item.frames.includes(photo.id));
const badge = $(".place-reading");
const suggestions = $("#suggestions");
const reopen = $(".reopen-place");
const globe = $("[data-world]");
const viewer = $("#cover-viewer");
const placeImage = $("[data-place-open]");
const selectedCover = item => trip ? undefined : coverFor(item,year);
placeImage.addEventListener("click", event => {
  const cover = selectedCover(place);
  if (!cover || cover.frame || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const image = viewer.querySelector("img");
  image.src = placeImage.href;
  image.alt = placeImage.querySelector("img").alt;
  $("#cover-title").textContent = place.name + " · " + cover.year;
  viewer.showModal();
});
viewer.addEventListener("click", event => {
  if (event.target === viewer) viewer.close();
});
function setPanel(open, offer = true) {
  badge.hidden = !open;
  reopen.hidden = open || !offer;
  if (open) badge.scrollTop = 0;
}
function closePanel() {
  setPanel(false);
  globe.focus({ preventScroll:true });
}
$("[data-place-close]").onclick = closePanel;
reopen.onclick = () => {
  setPanel(true);
  map.focus(place);
  $("[data-place-close]").focus({ preventScroll:true });
};
function selectResult(item) {
  suggestions.hidden = true;
  if (item.bounds) {
    search.value = item.name;
    filterPlaces();
  } else selectPlace(item);
  globe.focus({ preventScroll:true });
}
function suggest() {
  suggestions.replaceChildren();
  const value = fold(search.value);
  const results = [...matches, ...areaMatches];
  suggestions.hidden = !value || results.length < 2 || document.activeElement !== search;
  if (suggestions.hidden) return;
  for (const item of results.sort((a,b) => a.name.localeCompare(b.name))) {
    const button = document.createElement("button");
    const region = document.createElement("small");
    region.textContent = item.bounds ? (item.region || "Region") : item.region;
    button.append(item.name,region);
    button.onclick = () => selectResult(item);
    suggestions.append(button);
  }
}
search.addEventListener("focus", suggest);
search.addEventListener("keydown", e => {
  if (e.key === "Enter" && (matches.length || areaMatches.length)) {
    e.preventDefault();
    const results = [...matches, ...areaMatches];
    selectResult(results.find(p => fold(p.name) === fold(search.value)) || results[0]);
  } else if (e.key === "ArrowDown" && !suggestions.hidden) {
    e.preventDefault();
    suggestions.firstChild.focus();
  }
});
$(".atlas-search").addEventListener("focusout",e => {
  if (!e.currentTarget.contains(e.relatedTarget)) suggestions.hidden = true;
});
document.addEventListener("keydown", e => {
  if (e.key !== "Escape" || !mapMode || viewer.open) return;
  if ($(".map-info").open) $(".map-info").open = false;
  else if (!suggestions.hidden) { suggestions.hidden = true; globe.focus(); }
  else if (document.activeElement === search && search.value) return;
  else if (!badge.hidden) closePanel();
  else if (trip) $("[data-trip-close]").click();
  else location.hash = "stories";
});

function selectPlace(item, center = true) {
  suggestions.hidden = true;
  $(".map-info").open = false;
  centerMap = center;
  choose(mapHash(item, byYear(item)[0]), true);
}
function showTrip() {
  $(".atlas-tools").hidden = !!trip;
  tripStrip.hidden = !trip;
  $("[data-map-hint]").textContent = trip ? "In photo order · Approximate locations" : "Drag to explore · Select a stack to zoom in";
  if (!trip) return;
  $("[data-trip-title]").textContent = trip.title;
  const film = $("[data-trip-frames]");
  if (film.dataset.story !== trip.id) {
    film.dataset.story = trip.id;
    film.replaceChildren();
    for (const frame of trip.frames) {
      const link = document.createElement("a");
      const stop = frameLocation(frame);
      link.href = mapHash(stop,frame.id);
      link.setAttribute("aria-label", stop.name + " · Frame " + frame.number);
      const image = new Image();
      image.alt = frame.alt;
      image.src = smallPhoto(frame);
      link.append(image);
      link.addEventListener("click",event => {
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        centerMap = true;
        choose(link.hash,true);
      });
      film.append(link);
    }
  }
  [...film.children].forEach((link,i) => {
    if (trip.frames[i] === current.photo) link.setAttribute("aria-current","true");
    else link.removeAttribute("aria-current");
  });
  $("[data-trip-close]").onclick = () => {
    choose("#map/" + place.id + "/" + current.photo.id);
    map.reset();
    search.focus({preventScroll:true});
  };
}
function filterPlaces() {
  const query = fold(search.value);
  const alias = visitedRegions.find(item => item.alias && fold(item.alias) === query);
  const value = alias ? fold(alias.name) : query;
  function matchesFilter(item) {
    const { state, district, countries } = regionsOf(item);
    if (regions.value && regions.value !== (state || district) && !countries.includes(regions.value)) return false;
    const terms = [item.name, item.region, item.district, (state || district) && "United States USA"].filter(Boolean).join(" ");
    return (!year || item.years?.includes(year)) && fold(terms).includes(value);
  }
  matches = places.filter(matchesFilter);
  areaMatches = visitedRegions.filter(matchesFilter);
  const target = matches.includes(place) ? place : matches[0];
  years.value = year;
  if (target) {
    const single = matches.length === 1 && !areaMatches.length;
    centerMap = single;
    const next = target === place && byYear(target).includes(current?.photo.id) ? current.photo.id : byYear(target)[0];
    choose(mapHash(target,next),true);
    if (!single) {
      setPanel(false,false);
      if (year || value || regions.value) map.fit([...matches, ...areaMatches]);
      else map.reset();
    }
  } else {
    history.replaceState(null, "", "#map");
    document.title = (areaMatches.length === 1 ? areaMatches[0].name + " · " : "") + "Travel atlas · David Wong";
    $("[data-mode=stories]").href = "#stories";
    showPlace();
    map.fit(areaMatches);
  }
  suggest();
}
for (const value of [0, ...yearList]) {
  years.add(new Option(value || "All years",value));
}
const { states, countries, districts } = coverage([...places, ...visitedRegions]);
for (const [label, names] of [["Countries & regions", countries], ["US states", states], ["US federal district", districts]]) {
  if (!names.length) continue;
  const group = document.createElement("optgroup");
  group.label = label + " (" + names.length + ")";
  for (const name of names) group.append(new Option(name, name));
  regions.append(group);
}
regions.onchange = filterPlaces;
years.onchange = () => { year = +years.value; filterPlaces(); };
search.addEventListener("input", filterPlaces);
function clearFilters() {
  areaMatches = trip ? [] : visitedRegions;
  search.value = "";
  regions.value = "";
  year = 0;
  years.value = 0;
}
$(".empty-atlas button").onclick = () => {
  clearFilters();
  filterPlaces();
  search.focus();
};
document.querySelectorAll("[data-stop]").forEach(button => {
  button.onclick = () => selectPlace(matches[(matches.indexOf(place)+Number(button.dataset.stop)+matches.length)%matches.length]);
});

function nearbyStories() {
  const links = $(".place-nearby nav");
  links.replaceChildren();
  for (const { photo, location, distance } of closestStories(place)) {
    const link = document.createElement("a");
    link.href = storyHash(photo);
    const image = new Image();
    image.src = smallPhoto(photo);
    image.alt = "";
    const name = document.createElement("span");
    name.textContent = location.name + " ↗";
    const description = document.createElement("small");
    description.textContent = photo.date + " · " + (distance < 1 ? "Same place" : "≈ " + Math.max(10, Math.round(distance/10)*10).toLocaleString("en-US") + " km away");
    link.append(image, name, description);
    links.append(link);
  }
}

function showPlace() {
  const count = matches.length;
  const detailRequested = !!location.hash.split("/")[1];
  setPanel(!!count && detailRequested, false);
  reopen.textContent = place.name + " ↗";
  const prints = matches.reduce((n,item) => n + byYear(item).length + Number(!!selectedCover(item)), 0);
  const areaLabel = areaMatches.length === 1 ? areaMatches[0].name : areaMatches.length + " regions";
  $("[data-results]").textContent = !count && areaMatches.length ? areaLabel + " · Visited" :
    count + (count === 1 ? " place" : " places") + " · " + prints + (prints === 1 ? " photograph" : " photographs");
  $("[data-map-hint]").hidden = !count;
  map.update(matches, place, centerMap, item => {
    const frame = (item === place ? current?.photo.id : byYear(item)[0]) || selectedCover(item)?.frame;
    if (frame) return { key: frame, src: "./assets/photos/small/frame-" + frame + ".webp" };
    if (selectedCover(item)) return { key: item.id, src: "./assets/atlas/covers/small/" + item.id + ".webp" };
  }, trip?.frames.map(frameLocation), regions.value, areaMatches);
  centerMap = false;
  $(".empty-atlas").hidden = !!count || !!areaMatches.length;
  if (!count) return;
  const cover = selectedCover(place);
  const hasPhoto = Boolean(current || cover);
  $("[data-entry-number]").textContent = "Place " + number(matches.indexOf(place)+1) + " / " + number(count);
  document.querySelectorAll("[data-stop]").forEach(button => button.disabled = count === 1);
  $(".place-image").hidden = !hasPhoto;
  $(".place-nearby").hidden = hasPhoto;
  badge.querySelector(".story-actions").hidden = !current;
  badge.classList.toggle("has-cover",!!cover);
  badge.classList.toggle("album-record", !hasPhoto);
  $("[data-place-name]").textContent = place.name;
  $("[data-place-date]").textContent = place.region + " · " + (current?.photo.date || cover?.year || dateLabel(place));
  document.title = place.name + " · Travel atlas · David Wong";
  $("[data-place-copy]").hidden = !!cover;
  if (cover) {
    const image = placeImage.querySelector("img");
    placeImage.href = cover.frame ? urlFor({ id:cover.frame }) : "./assets/atlas/covers/" + place.id + ".webp";
    image.removeAttribute("data-id");
    image.alt = cover.alt;
    image.src = cover.frame ? smallPhoto({ id:cover.frame }) : placeImage.href;
    $(".place-switch").hidden = true;
    return;
  }
  if (!hasPhoto) {
    $("[data-place-copy]").textContent = place.note || (place.frames.length || coverFor(place)
      ? "My photos from this stop are from a different year."
      : "This stop is in my albums. I haven’t picked a photo for it yet.");
    nearbyStories();
    return;
  }
  const { photo, story } = current;
  updateImage($("[data-place-open]"), photo);
  $(".place-switch").hidden = photoSet.length < 2;
  $("[data-place-count]").textContent = (photoSet.indexOf(photo.id)+1) + " / " + photoSet.length;
  $("[data-place-copy]").textContent = photo.text;
  $("[data-read-story]").href = storyHash(photo);
  $("[data-map-trip]").hidden = !!trip || new Set(story.frames.map(frameLocation)).size < 2;
  $("[data-map-trip]").href = "#map/" + place.id + "/" + photo.id + "/trip";
  $("[data-read-story]").textContent = "Read “" + story.title + "” →";
  $("[data-place-song]").href = trackLink(story.song);
  $("[data-place-song]").textContent = story.song.title + " · " + story.song.artist + " ↗";
  $("[data-place-card]").href = postcardLink(photo, story.song);
}

for (const [i, story] of stories.entries()) {
  const link = document.createElement("a");
  link.href = storyHash(story.frames[0]);
  const label = document.createElement("span");
  label.textContent = number(i + 1);
  link.append(label, story.title);
  chapters.append(link);
  chapterButtons.push(link);
}

function showStory() {
  const { photo, story } = current;
  const i = story.frames.indexOf(photo);
  updateImage(art, photo);
  $("[data-count]").textContent = number(i+1) + " / " + number(story.frames.length);
  $("[data-period]").textContent = story.period;
  $("[data-title]").textContent = story.title;
  $("[data-intro]").textContent = story.intro;
  $("[data-copy]").textContent = photo.text;
  $("[data-caption-date]").textContent = "Frame " + photo.number + " · " + photo.date;
  const locate = $("[data-locate]");
  locate.hidden = false;
  locate.href = mapHash(place,photo.id);
  locate.textContent = place.name + " ↗";
  $("[data-soundtrack]").href = trackLink(story.song);
  $("[data-soundtrack] span").textContent = story.song.title + " · " + story.song.artist + " ↗";
  $("[data-card]").href = postcardLink(photo, story.song);
  $("[data-next]").setAttribute("aria-label", i === story.frames.length-1 ? "Next story" : "Next photograph");
  $("[data-prev]").setAttribute("aria-label", i === 0 ? "Previous story" : "Previous photograph");
  if (story !== lastChapter) {
    lastChapter = story;
    shelf.replaceChildren();
    shelf.style.setProperty("--prints", story.frames.length);
    chapterButtons.forEach((link, n) => {
      if (story === stories[n]) link.setAttribute("aria-current","true");
      else link.removeAttribute("aria-current");
    });
    for (const frame of story.frames) {
      const link = document.createElement("a");
      link.href = storyHash(frame);
      const image = new Image();
      image.alt = frame.alt;
      image.src = smallPhoto(frame);
      const text = document.createElement("small");
      text.textContent = frameLocation(frame).name + " · " + frame.number;
      link.append(image, text);
      shelf.append(link);
    }
  }
  [...shelf.children].forEach((link,n) => {
    if (n === i) link.setAttribute("aria-current","true");
    else link.removeAttribute("aria-current");
  });
  document.title = story.title + " · Photo stories · David Wong";
}

function render() {
  if (viewer.open) viewer.close();
  const [view, id, frame, mode] = location.hash.slice(1).split("/");
  if (mapMode !== undefined && ["contact","main"].includes(view)) return;
  const wasMap = mapMode;
  const oldTrip = trip;
  trip = view === "map" && mode === "trip" ? findFrame(frame)?.story : undefined;
  if (trip && frameLocation(findFrame(frame).photo).id !== id) trip = undefined;
  if (oldTrip || trip) {
    matches = trip ? [...new Set(trip.frames.map(frameLocation))] : places;
    clearFilters();
  }
  mapMode = view === "map";
  if (mapMode) {
    place = places.find(item => item.id === id && item.frames.includes(frame))
      || (id === "peru" && frame === "47" ? places.find(item => item.id === "maras") : null)
      || places.find(item => item.id === id) || places[0];
    if (!matches.includes(place) || (frame && place.frames.includes(frame) && !byYear(place).includes(frame))) {
      matches = places;
      clearFilters();
    }
    photoSet = byYear(place);
    current = findFrame(photoSet.includes(frame) ? frame : photoSet[0]);
    if (!wasMap && id) centerMap = true;
  } else {
    current = findFrame(id) || findFrame(stories[0].frames[0].id);
    place = frameLocation(current.photo);
  }
  reader.hidden = mapMode;
  atlas.hidden = !mapMode;
  document.body.classList.toggle("atlas-open", mapMode);
  $(".atlas-home").hidden = !mapMode;
  $(".map-info").open = false;
  $("[data-page-heading]").innerHTML = mapMode ? "Travel <em>atlas</em>" : "Photo <em>stories</em>";
  for (const link of document.querySelectorAll("[data-mode]")) {
    if (link.dataset.mode === (mapMode ? "map" : "stories")) link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  }
  if (mapMode) {
    showTrip();
    showPlace();
    if (!id) document.title = "Travel atlas · David Wong";
    if (trip && trip !== oldTrip) map.fit(matches);
    else if (!id && wasMap) map.reset();
  }
  else showStory();
  $("[data-mode=map]").href = mapMode ? "#map" : mapHash(place, current.photo.id);
  $("[data-mode=stories]").href = current ? storyHash(current.photo) : "#stories";
}

function step(direction) {
  const { story, photo } = current;
  const frames = story.frames;
  const next = frames[frames.indexOf(photo) + direction];
  if (next) choose(storyHash(next),true);
  else {
    const chapter = stories[(stories.indexOf(story) + direction + stories.length) % stories.length];
    choose(storyHash(chapter.frames.at(direction === 1 ? 0 : -1)));
  }
}
function switchPhoto(step) {
  const i = photoSet.indexOf(current.photo.id);
  choose(mapHash(place, photoSet[(i+step+photoSet.length)%photoSet.length]),true);
}
for (const nav of [shelf, chapters]) {
  nav.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!link || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    choose(link.hash);
    art.focus({preventScroll:true});
    reader.scrollIntoView({block:"start"});
  });
}
chapters.hidden = false;

$("[data-prev]").addEventListener("click", () => step(-1));
$("[data-next]").addEventListener("click", () => step(1));
$("[data-place-prev]").addEventListener("click", () => switchPhoto(-1));
$("[data-place-next]").addEventListener("click", () => switchPhoto(1));
reader.addEventListener("keydown", event => {
  if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    event.preventDefault();
    step(event.key === "ArrowRight" ? 1 : -1);
  }
});

let start;
let swiped = false;
art.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.button !== 0) return;
  swiped = false;
  start = [event.clientX, event.clientY];
  art.setPointerCapture(event.pointerId);
});
art.addEventListener("pointercancel", () => { start = null; });
art.addEventListener("pointerup", event => {
  if (!event.isPrimary || !start) return;
  const dx = event.clientX - start[0];
  const dy = event.clientY - start[1];
  start = null;
  swiped = Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3;
  if (swiped) step(dx < 0 ? 1 : -1);
});
art.addEventListener("click", event => {
  if (swiped && event.detail) event.preventDefault();
  swiped = false;
});
window.addEventListener("hashchange", () => {
  const fromMap = mapMode;
  render();
  if (fromMap !== mapMode) {
    (mapMode ? globe : $("[data-mode=stories]")).focus({ preventScroll: true });
    window.scrollTo({top:0, behavior:"instant"});
  } else if (trip) {
    $("[data-trip-frames] [aria-current]")?.focus({preventScroll:true});
  }
});
shelf.hidden = false;
$(".turn").hidden = false;
render();
