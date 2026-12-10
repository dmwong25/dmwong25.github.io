import { project, coverage } from "./photo-stories.js";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const wrap = v => v - Math.round(v);
const labels = [
  ["North America", 53, -106, 0], ["South America", -15, -62, 0], ["Asia", 52, 89, 0],
  ["Pacific Ocean", 9, -171, 0], ["Atlantic Ocean", 23, -37, 0], ["Indian Ocean", -20, 78, 0],
  ["Australia", -25, 135, 0], ["Africa", 7, 19, 0], ["Europe", 55, 21, 0],
  ["Alaska", 63, -156, 3],
  ["California", 37, -119, 5], ["Nevada", 39, -116, 5], ["Oregon", 44, -121, 5],
  ["Utah", 39, -111, 5],
  ["Virginia", 37.7, -78.5, 7], ["New Jersey", 40.1, -74.6, 10],
];
const position = location => project(location).map(value => value / 100);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
export function createMap(container, onSelect, onRegion) {
  const terrain = container.querySelector(".terrain");
  const tiles = container.querySelector(".terrain-detail");
  const areas = container.querySelector("#visited-areas");
  const neighbors = container.closest(".map-panel").querySelector(".map-neighbors");
  const nearList = neighbors.querySelector("div");
  const type = container.querySelector(".cartography");
  const points = container.querySelector(".map-points");
  const sequence = container.querySelector(".photo-sequence path");
  const panel = container.parentElement;
  const details = document.querySelector("#place-details");
  const scale = panel.querySelector("[data-scale]");
  const status = panel.querySelector("[data-map-status]");
  const controls = panel.querySelectorAll("[data-zoom]");
  const initial = { x: .963, y: .425, zoom: 1 };
  let view = { ...initial };
  let items = [], selected, width, height, unit, anim, paint, drag, stops;
  let artRequested = false, lastCluster = "";
  const pins = new Map();
  const detail = new Image();
  detail.onload = () => terrain.classList.add("detailed");
  detail.onerror = () => { status.textContent = "Using the overview map."; };
  const overview = new Image();
  overview.onerror = () => {
    container.classList.add("map-unavailable");
    status.textContent = "Map unavailable. Search for a place to explore its photos.";
  };
  const labelData = ([name, lat, lon, level], kind) =>
    ({ name, level, kind, coords: position({lat, lon}) });
  const names = labels.map(entry => labelData(entry, entry[3] ? "state" : entry[0].includes("Ocean") ? "ocean" : "continent"));
  const labelsByName = new Map();
  const visibleTiles = new Map();
  let activeAreas = new Set();
  let smallArea;

  function showAreas() {
    for (const path of areas.parentElement.querySelectorAll("[data-region]")) {
      path.style.display = activeAreas.has(path.dataset.region) ? "" : "none";
    }
  }

  function drawTiles() {
    // Align tile edges on device pixels. The smaller base stays underneath while the tiles load.
    const needed = new Set();
    if (unit > 3800) {
      const size = unit/16, left = width/2 - view.x*unit, top = height/2 - view.y*unit/2;
      for (let j = Math.max(0, Math.floor(-top/size)); j < Math.min(8,(height-top)/size); j++) {
        for (let i = Math.floor(-left/size); i < (width-left)/size; i++) {
          const key = j + "-" + ((i%16+16)%16);
          needed.add(key);
          let tile = visibleTiles.get(key);
          if (!tile) {
            tile = new Image();
            tile.alt = "";
            tile.decoding = "async";
            tile.onerror = () => { tile.hidden = true; };
            tile.src = "./assets/atlas/" + key + ".webp";
            tiles.append(tile);
            visibleTiles.set(key, tile);
          }
          const x = Math.round(left+i*size), y = Math.round(top+j*size);
          tile.style.left = x + "px";
          tile.style.top = y + "px";
          tile.style.width = Math.round(left+(i+1)*size)-x + "px";
          tile.style.height = Math.round(top+(j+1)*size)-y + "px";
        }
      }
    }
    for (const [key,tile] of visibleTiles) {
      if (needed.has(key)) continue;
      tile.remove();
      visibleTiles.delete(key);
    }
  }

  function drawNames(occupied) {
    const used = [];
    const priority = labelsByName.get(smallArea?.name);
    let labelPosition;
    if (smallArea) {
      const [west,south,east,north] = smallArea.bounds;
      const [x,y] = xy(position({ lat:(north+south)/2, lon:(west+east)/2 }));
      used.push([x,y,(east-west)*unit/720]);
      labelPosition = [x, y - 34 - (north-south)*unit/720];
    }
    // Lay out the selected label before nearby cities claim its space.
    if (priority) drawLabel(priority);
    for (const entry of names) {
      if (entry !== priority) drawLabel(entry);
    }
    function drawLabel(entry) {
      const {name,level,coords,kind} = entry;
      const [x,y] = entry === priority ? labelPosition : xy(coords);
      const size = 9 + name.length * (kind === "ocean" ? 5 : 3.9);
      if (level > view.zoom || (kind === "continent" && view.zoom >= 2)
        || x < size || x > width-size || y < 19 || y > height-19
        || (x+size > width-155 && y > height-78) || (x+size > width-67 && y < 90)
        || (x-size < 112 && y > height-56)
        || occupied.some(([a,b]) => Math.abs(x-a) < size+47 && Math.abs(y-b) < 64)
        || used.some(([a,b,w]) => Math.abs(x-a) < w+size+8 && Math.abs(y-b) < 31)) {
        if (entry.element) entry.element.hidden = true;
        return;
      }
      if (!entry.element) {
        const label = document.createElement("span");
        label.textContent = name;
        label.className = kind;
        entry.element = label;
        type.append(label);
      }
      const label = entry.element;
      label.hidden = false;
      label.style.left = x + "px";
      label.style.top = y + "px";
      used.push([x,y,size]);
    }
  }

  function listCluster(members) {
    const key = members.map(item => item.id).join("/") + (members.length ? ":" + selected.id : "");
    if (key === lastCluster) return;
    lastCluster = key;
    neighbors.hidden = members.length < 2;
    nearList.replaceChildren();
    for (const item of members) {
      const button = document.createElement("button");
      button.textContent = item.name;
      button.setAttribute("aria-pressed", String(item === selected));
      button.onclick = () => {
        onSelect(item, false);
        focus(item, view.zoom);
        container.focus({preventScroll:true});
      };
      nearList.append(button);
    }
  }

  function xy([x, y]) {
    return [width / 2 + wrap(x - view.x) * unit, height / 2 + (y - view.y) * unit / 2];
  }
  function drawSequence() {
    if (!stops) return;
    let d = "";
    for (let i=1; i<stops.length; i++) {
      if (stops[i] === stops[i-1]) continue;
      const from = position(stops[i-1]), to = position(stops[i]);
      const [x,y] = xy(from);
      const dx = wrap(to[0]-from[0])*unit, dy = (to[1]-from[1])*unit/2;
      const bend = Math.min(50,Math.hypot(dx,dy)*.18);
      for (const start of [x-unit,x,x+unit]) {
        if (Math.max(start,start+dx)<0 || Math.min(start,start+dx)>width) continue;
        d += "M"+start+","+y+"q"+dx/2+","+(dy/2-bend)+" "+dx+","+dy;
      }
    }
    sequence.setAttribute("d",d);
  }
  function draw() {
    paint = null;
    if (!width || !height) return;
    unit = baseSize() * view.zoom;
    // A tall screen needs room beyond the poles to show both Pacific coasts.
    // Soften the cut at the southern edge of Antarctica.
    const margin = Math.min(.34, height / unit);
    view.y = clamp(view.y, margin, 1 - margin);
    const topEdge = height/2 - view.y*unit/2, bottomEdge = topEdge + unit/2;
    const fade = Math.min(95, unit*.065);
    tiles.style.maskImage = terrain.style.maskImage = topEdge < -fade && bottomEdge > height+fade ? "none"
      : "linear-gradient(to bottom,transparent "+topEdge+"px,black "+(topEdge+fade)+"px,black "+(bottomEdge-fade)+"px,transparent "+bottomEdge+"px)";
    terrain.style.backgroundSize = unit + "px " + unit / 2 + "px";
    terrain.style.backgroundPosition = (width / 2 - view.x * unit) + "px " + (height / 2 - view.y * unit / 2) + "px";
    const origin = width/2 - (view.x - Math.floor(view.x))*unit;
    areas.parentElement.setAttribute("transform", `translate(${origin} ${topEdge}) scale(${unit/36000})`);
    drawTiles();
    drawSequence();
    const occupied = [];
    const order = [...items].sort((a,b) => (b === selected) - (a === selected)
      || pins.get(a).classList.contains("album-pin") - pins.get(b).classList.contains("album-pin"));
    const small = width <= 800;
    const clusterSize = small ? 47 : 65;
    const groups = [];
    for (const item of order) {
      const [x,y] = xy(position(item));
      if (x < -3 || x > width + 3 || y < -3 || y > height + 3) continue;
      const left = clamp(x, small ? 28 : 39, width - (small ? 28 : 39));
      const top = clamp(y, small ? 31 : 40, height - (small ? 31 : 40));
      const group = groups.find(g => Math.abs(g.left-left) < clusterSize && Math.abs(g.top-top) < clusterSize);
      if (group) group.members.push(item);
      else groups.push({ left, top, members: [item] });
    }
    const active = new Set(groups.map(g => g.members[0]));
    for (const [item, button] of pins) {
      button.hidden = !active.has(item);
      button.setAttribute("aria-pressed", String(item === selected && !button.hidden));
    }
    for (const {left,top,members} of groups) {
      const item = members[0], btn = pins.get(item);
      btn.members = members;
      btn.style.left = left + "px";
      btn.style.top = top + "px";
      btn.classList.toggle("is-group", members.length > 1);
      const hint = members.length > 1 ? (view.zoom < 19 ? "Zoom to " : "Explore ") + members.map(m => m.name).join(", ") : item.name;
      btn.setAttribute("aria-label", hint);
      btn.title = members.map(m => m.name).join(" · ");
      btn.querySelector("b").textContent = members.length > 1 ? members.length : "";
      const caption = btn.querySelector("span");
      caption.hidden = item !== selected && (small || members.length > 1 || item.album || groups.some(g =>
        g.members !== members && Math.abs(g.left - left) < 104 && Math.abs(g.top - top) < 90));
      btn.classList.toggle("above", top + 60 > height);
      btn.classList.toggle("left-edge", left < 85);
      btn.classList.toggle("right-edge", left > width - 85);
      occupied.push([left,top]);
    }
    drawNames(occupied);
    listCluster(view.zoom >= 2.4 ? groups.find(g => g.members[0] === selected)?.members || [] : []);
    controls[0].disabled = view.zoom >= 20;
    controls[1].disabled = view.zoom <= 1;
    const km = 40075 * Math.cos((.5-view.y) * Math.PI) * 76 / unit;
    const magnitude = 10 ** Math.floor(Math.log10(km));
    const rounded = Math.max(1, Math.floor(km / magnitude) * magnitude);
    scale.hidden = occupied.some(([x,y]) => x < 135 && y > height - 88);
    scale.style.width = Math.max(30, 76 * rounded / km) + "px";
    scale.textContent = "≈ " + rounded.toLocaleString("en-US") + " km";
  }

  function move(x, y, zoom, immediate = false) {
    cancelAnimationFrame(anim);
    const start = performance.now(), prev = { ...view };
    const dx = wrap(x - prev.x);
    zoom = clamp(zoom, 1, 20);
    function tick(now) {
      const t = reduced.matches || immediate ? 1 : 1 - Math.pow(1 - clamp((now-start)/480,0,1),3);
      view = { x: prev.x + dx*t, y: prev.y + (y-prev.y)*t, zoom: prev.zoom + (zoom-prev.zoom)*t };
      draw();
      if (t < 1) anim = requestAnimationFrame(tick);
      else status.textContent = "Zoom " + Math.round(view.zoom * 100) + " percent";
    }
    tick(start);
  }
  function zoomAt(factor, x, y) {
    const zoom = clamp(view.zoom * factor, 1, 20);
    // Toolbar and keyboard zoom should keep a selected pin above the phone sheet.
    // A double click still zooms around the pointer, even when a card is open.
    if (x == null && !details.hidden && selected) {
      const [px,py] = xy(position(selected));
      const {right,above,below} = insets();
      if (px >= 0 && px <= width-right && py >= above && py <= height-below) {
        focus(selected,zoom);
        return;
      }
    }
    x ??= width/2;
    y ??= height/2;
    const change = 1 - view.zoom/zoom;
    move(view.x + (x-width/2)*change/unit, view.y + 2*(y-height/2)*change/unit, zoom);
  }
  // The desktop overview spans Vienna to Rio across the Pacific. On narrow
  // screens keep enough separation for the photo stacks to remain tappable.
  function baseSize() { return Math.max(width * 1.06, height * .93); }
  function reset() { move(initial.x, initial.y, 1); }
  function insets() {
    const compact = width <= 800 && height > 525;
    const right = details.hidden || compact ? 0 : details.offsetWidth + 42;
    const below = !details.hidden && compact ? Math.min(height*.36,350)+10 : 0;
    const above = width <= 610 ? 116 : 80;
    return {right,above,below};
  }
  function focus(item, zoom = Math.max(2.5, Math.min(view.zoom,6))) {
    const [x,y] = position(item);
    const {right,above,below} = insets();
    const size = baseSize()*clamp(zoom,1,20);
    move(x+right/(size*2),y+(below+68-above)/size,zoom);
  }
  function fit(locations) {
    if (!locations.length || !width || !height) return;
    // The smallest longitude interval can cross the antimeridian.
    const coords = locations.flatMap(item => {
      if (!item.bounds) return [position(item)];
      const [west,south,east,north] = item.bounds;
      return [position({lat:south,lon:west}), position({lat:north,lon:east})];
    }).sort(([a],[b]) => a-b);
    let gap = 0, left = 0;
    coords.forEach(([x],i) => {
      const next = coords[i+1]?.[0] ?? coords[0][0]+1;
      if (next-x > gap) { gap = next-x; left = next; }
    });
    const y = coords.map(p => p[1]);
    const top = Math.min(...y), bottom = Math.max(...y);
    const base = baseSize(), inset = insets();
    const above = inset.above + 53, below = inset.below + (inset.below ? 164 : 113);
    const singleArea = locations.length === 1 && locations[0].bounds;
    const zoom = clamp(Math.min(Math.max(80,width-128-inset.right)/Math.max(.0001,1-gap)/base,
      Math.max(65,height-above-below)*2/Math.max(.0001,bottom-top)/base),1,singleArea ? 20 : 9);
    move(left+(1-gap)/2+inset.right/(base*zoom*2), (top+bottom)/2 + (below-above)/(base*zoom), zoom);
  }
  controls[0].onclick = () => zoomAt(1.8);
  controls[1].onclick = () => zoomAt(1/1.8);
  controls[2].onclick = reset;
  container.addEventListener("keydown", e => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const action = {
      ArrowLeft: () => move(view.x-95/unit,view.y,view.zoom),
      ArrowRight: () => move(view.x+95/unit,view.y,view.zoom),
      ArrowUp: () => move(view.x,view.y-170/unit,view.zoom),
      ArrowDown: () => move(view.x,view.y+170/unit,view.zoom),
      "+": () => zoomAt(1.8), "=": () => zoomAt(1.8), "-": () => zoomAt(1/1.8), Home: reset,
    }[e.key];
    if (action) { e.preventDefault(); action(); }
  });
  container.addEventListener("dblclick", e => {
    if (e.target.closest("button")) return;
    const rect = container.getBoundingClientRect();
    zoomAt(2, e.clientX-rect.left, e.clientY-rect.top);
  });
  container.addEventListener("wheel", e => {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const factor = Math.exp(-clamp(e.deltaY * (e.deltaMode ? 15 : 1),-120,120) * .0026);
    const zoom = clamp(view.zoom*factor,1,20);
    const rect = container.getBoundingClientRect();
    const change = (1-view.zoom/zoom)/unit;
    move(view.x+(e.clientX-rect.left-width/2)*change,
      view.y+2*(e.clientY-rect.top-height/2)*change,zoom,true);
  }, { passive:false });
  const pointers = new Map();
  let regionTap;
  function gesture() {
    const [a,b] = [...pointers.values()];
    if (!b) return a;
    return { x:(a.x+b.x)/2, y:(a.y+b.y)/2, length:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)) };
  }
  function startDrag() {
    if (!pointers.size) {
      drag = null;
      container.classList.remove("moving");
      return;
    }
    const rect = container.getBoundingClientRect();
    drag = { ...gesture(), start:{...view}, unit, cx:rect.left+width/2, cy:rect.top+height/2 };
    container.classList.add("moving");
  }
  container.addEventListener("pointerdown", e => {
    if (e.button !== 0 || pointers.size >= 2 || (!pointers.size && e.target.closest("button"))) return;
    cancelAnimationFrame(anim);
    const region = e.target.dataset.region;
    regionTap = !pointers.size && !stops && region ? {region, x:e.clientX, y:e.clientY} : null;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    container.setPointerCapture(e.pointerId);
    startDrag();
  });
  container.addEventListener("pointermove", e => {
    if (!drag || !pointers.has(e.pointerId)) return;
    if (regionTap && Math.hypot(e.clientX-regionTap.x, e.clientY-regionTap.y) > 6) regionTap = null;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const point = gesture();
    view.zoom = drag.length ? clamp(drag.start.zoom*point.length/drag.length,1,20) : drag.start.zoom;
    const next = drag.unit*view.zoom/drag.start.zoom;
    view.x = drag.start.x + (drag.x-drag.cx)/drag.unit - (point.x-drag.cx)/next;
    view.y = drag.start.y + 2*((drag.y-drag.cy)/drag.unit - (point.y-drag.cy)/next);
    if (!paint) paint = requestAnimationFrame(draw);
  });
  container.addEventListener("pointerup", e => {
    if (regionTap && pointers.has(e.pointerId) && Math.hypot(e.clientX-regionTap.x, e.clientY-regionTap.y) <= 6) {
      onRegion(regionTap.region);
    }
  });
  container.addEventListener("lostpointercapture", e => {
    regionTap = null;
    if (!pointers.delete(e.pointerId)) return;
    draw();
    startDrag();
    if (!drag) status.textContent = "Zoom " + Math.round(view.zoom*100) + " percent";
  });
  function sizing() {
    width = container.clientWidth;
    height = container.clientHeight;
    if (!width) return;
    initial.x = width/height < .6 ? 1.025 : width/height < .87 ? 1.072 : .963;
    if (!artRequested) {
      view.x = initial.x;
      artRequested = true;
      overview.src = "./assets/atlas-overview.webp";
      detail.src = "./assets/atlas-base.webp";
      fetch("./assets/atlas/regions.json").then(response => response.json()).then(outlines => {
        for (const [region, d] of Object.entries(outlines)) {
          const path = document.createElementNS("http://www.w3.org/2000/svg","path");
          path.id = "region-" + areas.childElementCount;
          path.dataset.region = region;
          path.setAttribute("d", d);
          path.setAttribute("vector-effect", "non-scaling-stroke");
          areas.append(path);
          // Individual copies keep a hit target on each side of the dateline.
          for (const x of [-36000,36000]) {
            const copy = document.createElementNS(path.namespaceURI, "use");
            copy.setAttribute("href", "#" + path.id);
            copy.setAttribute("x", x);
            copy.dataset.region = region;
            areas.parentElement.append(copy);
          }
        }
        showAreas();
      }).catch(() => { /* Pins and filtering still work without the outline layer. */ });
      fetch("./assets/atlas/labels.json").then(response => response.json()).then(({countries,cities}) => {
        for (const entry of countries) {
          if (entry[0] === "Cayman Is.") entry[0] = "Cayman Islands";
          names.push(labelData(entry,"country"));
        }
        for (const entry of cities) {
          if (entry[0] === "Washington,  D.C.") entry[0] = "Washington, DC";
          names.push(labelData(entry,"city"));
        }
        for (const label of names) labelsByName.set(label.name, label);
        draw();
      }).catch(() => { /* The terrain and travel pins work without supplementary labels. */ });
    }
    draw();
  }
  new ResizeObserver(sizing).observe(container);

  function update(locations, current, center, pinPhoto, sequenceStops, region, areaMatches) {
    selected = current;
    items = locations;
    const visits = [...items, ...areaMatches];
    const onlyArea = !items.length && areaMatches.length === 1 ? areaMatches[0] : null;
    smallArea = onlyArea && onlyArea.bounds[3] - onlyArea.bounds[1] < 1 ? onlyArea : null;
    const { states, countries, districts } = coverage(visits);
    activeAreas = new Set(region && region !== "United States" && visits.length ? [region] : [...states, ...districts, ...countries]);
    showAreas();
    stops = sequenceStops;
    container.classList.toggle("trip-mode", !!stops);
    if (!stops) sequence.removeAttribute("d");
    for (const item of locations) {
      const first = pinPhoto(item);
      const existing = pins.get(item);
      if (existing) {
        const image = existing.querySelector("img");
        existing.classList.toggle("album-pin", !first);
        image.hidden = !first;
        if (first && image.dataset.frame !== first.key) {
          image.src = first.src;
          image.dataset.frame = first.key;
        }
        continue;
      }
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "map-pin" + (!first ? " album-pin" : "");
      const img = new Image();
      img.draggable = false;
      img.alt = "";
      img.hidden = !first;
      if (first) {
        img.src = first.src;
        img.dataset.frame = first.key;
      }
      btn.append(img);
      const count = document.createElement("b");
      const caption = document.createElement("span");
      caption.textContent = item.name;
      btn.append(count, caption);
      btn.addEventListener("click", () => {
        const group = btn.members;
        if (group.length > 1 && view.zoom >= 19 && item === selected) {
          nearList.querySelector("button:not([aria-pressed=true])")?.focus();
          return;
        }
        onSelect(item, false);
        focus(item, group.length > 1 ? view.zoom * 3 : Math.max(2.45, view.zoom));
      });
      pins.set(item, btn);
      points.append(btn);
    }
    sizing();
    if (center && current) focus(current);
  }
  return { update, reset, fit, focus };
}
