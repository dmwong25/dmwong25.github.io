import { coverage, findFrame, places, stories, visitedRegions } from "./photo-stories.js";
import { covers } from "./atlas-covers.js";
import { photoColors } from "./photo-colors.js";

const photoFamily = new Map(Object.entries(photoColors).flatMap(([name, tones]) =>
  tones.map(([id]) => [id, name])));

// A small, local directory. Queries never leave this page.
const destinations = [
  ["Photo map", "Photos", "stories.html#map", "travel atlas locations", "70"],
  ["Jimoa", "Work", "work.html#jimoa", "iPhone app music places TestFlight"],
  ["Make a postcard", "Photos", "archive.html#postcard", "photo message share send", "15"],
  ["Pick a song", "Favorites", "recommendations.html#song-picker", "music library shuffle", "49"],
  ["PwC", "Work", "work.html#pwc", "data analyst Python"],
  ["All photos", "Photos", "archive.html#photo-archive", "photography gallery archive browse by color colour palette", "55"],
  ["Home", "David Wong", "index.html", "cover", "66"],
  ["Selected work", "Work", "work.html", "projects portfolio"],
  ["Revenue recast", "Work", "work.html#recast-heading", "PwC audit financial journal entries"],
  ["P-5C Events", "Work", "work.html#p5c-events", "Pomona student campus events"],
  ["MusicMap", "Work", "work.html#musicmap", "web app song places"],
  ["Itara", "Work", "work.html#itara", "studio ecommerce Shopify"],
  ["Photo stories", "Photos", "stories.html", "travel trips", "28"],
  ["Featured photos", "Photos", "archive.html#main", "slideshow", "15"],
  ["About David", "About", "about.html", "bio golf", "23"],
  ["Experience & education", "About", "about.html#background-heading", "background Pomona College resume skills"],
  ["Field notes", "Notes", "notes.html", "writing journal"],
  ["From film to digital", "Notes", "notes.html#learning-on-film", "camera black and white grayscale slider compare", "09"],
  ["A photo to send", "Notes", "notes.html#photo-postcards", "postcards"],
  ["Favorites", "David Wong", "recommendations.html", "recommendations music gear"],
  ["Favorite songs", "Favorites", "recommendations.html#songs", "music tracks"],
  ["Artists", "Favorites", "recommendations.html#artists", "music"],
  ["Cameras", "Favorites", "recommendations.html#cameras", "photography gear"],
  ["Contact", "David Wong", "index.html#contact", "email GitHub Instagram LinkedIn"],
  ["Play golf", "Home", "index.html#play-golf", "putting game", "18"],
  ["Outside of work", "Home", "index.html#interests", "hobbies interests music photography golf", "49"],
];

for (const { title, frames } of stories) {
  const first = frames[0].id;
  destinations.push([title, "Photo story", "stories.html#stories/" + first, "", first]);
}
for (const place of places) {
  destinations.push([place.name, "Map", "stories.html#map/" + place.id, place.region, place.frames[0] || covers[place.id]?.frame]);
}
const regions = coverage([...places, ...visitedRegions]);
for (const region of [...regions.countries, ...regions.states, ...regions.districts]) {
  if (places.some(place => place.name === region)) continue;
  const alias = visitedRegions.find(item => item.name === region)?.alias;
  destinations.push([region, "Map", "stories.html#map?region=" + encodeURIComponent(region), alias, null, alias]);
}

const normalize = value => value.normalize("NFD").toLowerCase()
  .replace(/[\u0300-\u036fʻ’'.,-]/g, "").replace(/\bframe\s+0*(\d+)\b/g, "frame $1").replace(/\s+/g, " ").trim();

export function createSearch(picks = [], photos = stories.flatMap(story => story.frames)) {
  const items = [...destinations, ...picks.map(({ title, category, id, detail }) =>
    [title, category, "recommendations.html#" + id, detail]),
    ...photos.map(({ id, number, alt, date }) => {
      const place = places.find(item => item.frames.includes(id) || covers[item.id]?.frame === id);
      const frame = "Frame " + number;
      return [place ? frame + " · " + place.name : frame, "Photo", "archive.html#frame-" + id,
        [alt, date, place?.region, findFrame(id)?.photo.text, photoFamily.get(id)].filter(Boolean).join(" "), id, frame];
    })];
  const index = items.map(([title, group, path, keywords, photo, alias]) => ({
    title, group, href: "./" + path, photo,
    name: normalize(title), alias: normalize(alias || ""), text: normalize([title, group, keywords].join(" ")),
  }));
  return function find(query) {
    const text = normalize(query);
    if (!text) return index.slice(0, 6);
    if (/^frame \d+$/.test(text)) return index.filter(item => item.alias === text);
    const words = text.split(" ");
    const rank = item => item.name === text || item.alias === text ? 0 : item.name.startsWith(text) ? 1 :
      item.name.includes(text) ? 2 : item.text.includes(text) ? 3 : 4;
    return index.filter(item => words.every(word => item.text.includes(word)))
      .sort((a, b) => rank(a) - rank(b)).slice(0, 12);
  };
}
