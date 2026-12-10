// Run independently of the terrain build when a visit adds a state or country.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { places, visitedRegions, coverage } from "../photo-stories.js";

const input = process.argv[2];
if (!input) throw new Error("Supply the directory containing the Natural Earth GeoJSON files.");
const load = name => JSON.parse(readFileSync(join(input, "ne_50m_admin_" + name + ".geojson"), "utf8")).features;
const countries = load("0_countries");
const states = load("1_states_provinces").filter(f => f.properties.iso_a2 === "US");
const visited = coverage([...places, ...visitedRegions]);

// Store equirectangular paths in hundredths of a degree. Relative steps keep
// detailed coasts compact. Natural Earth splits the islands at the dateline.
function pathFor({ type, coordinates }) {
  const polygons = type === "Polygon" ? [coordinates] : coordinates;
  return polygons.flatMap(polygon => polygon.map(ring => {
    const points = [];
    for (const [lon,lat] of ring.slice(0,-1)) {
      const x = Math.round((lon+180)*100), y = Math.round((90-lat)*100);
      const prev = points.at(-1);
      if (prev && prev[0] === x && prev[1] === y) continue;
      points.push([x,y]);
    }
    if (points.length < 3) return "";
    const steps = points.slice(1).map(([x,y],i) => (x-points[i][0]) + " " + (y-points[i][1]));
    return "M" + points[0].join(" ") + "l" + steps.join(" ") + "Z";
  })).join("");
}

const outlines = {};
for (const name of visited.countries) {
  if (name === "United States") continue;
  const country = countries.find(f => f.properties.NAME === name || f.properties.ADMIN === name);
  if (!country) throw new Error("Missing country outline for " + name);
  outlines[name] = pathFor(country.geometry);
}
for (const name of [...visited.states, ...visited.districts]) {
  const sourceName = visitedRegions.find(item => item.name === name)?.district || name.replace("ʻ","");
  const state = states.find(f => f.properties.name === sourceName);
  if (!state) throw new Error("Missing state outline for " + name);
  outlines[name] = pathFor(state.geometry);
}
writeFileSync(new URL("../assets/atlas/regions.json",import.meta.url), JSON.stringify(outlines) + "\n");
console.log("Built " + Object.keys(outlines).length + " atlas outlines.");
