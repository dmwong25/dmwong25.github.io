import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const archive = read("archive.html");
assert.ok(archive.includes('href="./stories.html"'), "Photos links to stories");
assert.ok(archive.includes('href="./stories.html#map"'), "Photos links to the map");
const work = read("work.html");
assert.ok(work.includes("jimoa-app-preview.webp") && work.includes("https://testflight.apple.com/"), "Jimoa keeps its app preview and beta link");
const { stories, places, visitedRegions, songs, findFrame, project, closestStories, coverage } = await import("../photo-stories.js");
const { covers, coverFor } = await import("../atlas-covers.js");
for (const [id,cover] of Object.entries(covers)) {
  const item = places.find(p => p.id === id);
  assert.ok(item?.album && item.years.includes(cover.year), "Cover belongs to a visit at " + id);
  assert.ok(cover.alt && coverFor(item,0) === cover && coverFor(item,cover.year) === cover);
  assert.equal(coverFor(item,cover.year-1), undefined);
  if (cover.frame) {
    const figure = archive.split('id="frame-' + cover.frame + '"')[1]?.split("</figure>")[0];
    assert.ok(figure?.includes('alt="' + cover.alt + '"') && figure.includes(cover.year + "</time>"));
    continue;
  }
  for (const folder of ["","small/"]) {
    const bytes = readFileSync(new URL("../assets/atlas/covers/" + folder + id + ".webp",import.meta.url));
    assert.equal(bytes.toString("ascii",8,12),"WEBP");
    assert.ok(!bytes.includes("EXIF") && !bytes.includes("XMP "), "Metadata stripped for " + id);
  }
}
const tracks = JSON.parse(read("content/liked-songs.json"));
assert.ok(stories.length >= 7 && places.length >= 40, "Travel atlas covers multiple trips and regions");
assert.ok(stories.flatMap(s => s.frames).length >= 28);
assert.ok(places.some(place => place.id === "seoul" && place.frames.includes("71")));
assert.ok(places.some(place => !place.frames.length && place.album), "Album-only places do not borrow photographs");
assert.equal(new Set(stories.map(story => story.id)).size, stories.length);
assert.equal(new Set(places.map(place => place.id)).size, places.length);
for (const song of songs) {
  const track = tracks.find(item => item.url.endsWith(song.id));
  assert.equal(track?.title, song.title);
  assert.equal(track.artists[0].name, song.artist);
}
for (const story of stories) {
  assert.ok(story.frames.length >= 2 && songs.includes(story.song) && story.period && story.intro);
  for (const photo of story.frames) {
    const figure = archive.split('id="frame-' + photo.id + '"')[1]?.split("</figure>")[0];
    assert.ok(figure?.includes("data-gallery-item"), "Approved frame " + photo.id);
    assert.ok(figure.includes('alt="' + photo.alt + '"'), "Matching alt text for " + photo.id);
    assert.ok(figure.includes('width="' + photo.width + '"'), "Matching image width for " + photo.id);
    assert.ok(figure.includes("Frame " + photo.number));
    assert.ok(figure.includes(">" + photo.date + "</time>"));
    assert.ok(photo.text && findFrame(photo.id)?.photo === photo);
    assert.equal(places.filter(place => place.frames.includes(photo.id)).length, 1, "Every story frame has one place");
  }
}
for (const place of places) {
  const [x, y] = project(place);
  assert.ok(x > 0 && x < 100 && y > 0 && y < 100);
  assert.ok(place.frames.every(id => findFrame(id)));
  assert.equal(!place.frames.length, !!place.album);
  assert.equal(place.years.length, new Set(place.years).size);
  for (const id of place.frames) {
    const year = Number(findFrame(id).photo.date.slice(-4));
    assert.ok(place.years.includes(year), place.name + " has a filter for " + year);
  }
  const related = closestStories(place);
  assert.equal(related.length, 3);
  assert.ok(related.every((other,i) => other.location.frames.includes(other.photo.id)
    && (i === 0 || related[i-1].distance <= other.distance)));
  assert.ok(place.years.length && place.region);
}
assert.ok(closestStories(places.find(p => p.id === "las-vegas")).every(entry => entry.distance < 800));
const outlines = JSON.parse(read("assets/atlas/regions.json"));
const { states, countries, districts } = coverage([...places, ...visitedRegions]);
for (const { bounds: [west,south,east,north] } of visitedRegions) {
  assert.ok(-180 <= west && west < east && east <= 180);
  assert.ok(-90 <= south && south < north && north <= 90);
}
assert.deepEqual(districts, ["Washington, DC"]);
assert.ok(states.includes("Washington") && !states.includes("Washington, DC"));
assert.deepEqual(Object.keys(outlines).sort(), [...states,...districts,...countries.filter(name => name !== "United States")].sort());
for (const path of Object.values(outlines)) assert.match(path, /^(M\d+ \d+l[-\d ]+Z)+$/);
assert.deepEqual(coverage(places.filter(p => p.region.includes("Hawaiʻi"))), { states: ["Hawaiʻi"], countries: ["United States"], districts: [] });
assert.deepEqual(coverage(places.filter(p => p.id === "iguazu")).countries, ["Argentina", "Brazil"]);
assert.deepEqual(coverage(places.filter(p => p.id === "singapore")).countries, ["Singapore"]);
for (const name of ["Colorado","Ohio","Kentucky","Tennessee","Virginia","New Jersey"]) assert.ok(states.includes(name));
for (const name of ["Canada","Mexico","Austria","Cayman Islands","United Kingdom","France","Germany",
  "Italy","Switzerland","Netherlands","China","Australia","New Zealand"]) assert.ok(countries.includes(name));
const labels = JSON.parse(read("assets/atlas/labels.json"));
assert.ok(labels.countries.length >= 150 && labels.cities.length > 1000);
for (const [name,lat,lon,zoom] of [...labels.countries,...labels.cities]) {
  assert.ok(name && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && zoom > 0);
}
for (const key of ["-overview", "-base", ...Array.from({length:128},(_,i) => "/" + Math.floor(i/16) + "-" + i%16)]) {
  const bytes = readFileSync(new URL("../assets/atlas" + key + ".webp", import.meta.url));
  assert.equal(bytes.toString("ascii",8,12), "WEBP");
  assert.ok(!bytes.includes("EXIF") && !bytes.includes("XMP "));
}
assert.equal(findFrame("not-a-photo"), undefined);
console.log("Verified story frames, captions, track IDs, places and map positions.");
