// Rebuild the static map from public Natural Earth data. See README.md for the inputs.
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");
const { createCanvas } = require("@napi-rs/canvas");
const input = process.argv[2];
if (!input) throw new Error("Supply a directory containing the Natural Earth source files.");
const data = name => JSON.parse(fs.readFileSync(path.join(input, "ne_" + name + ".geojson"))).features;
const out = path.resolve(__dirname, "../assets/atlas");
const w = 21600, size = w/16;
const ocean = "#dce9ef", landColor = "#f9f8f3";
fs.mkdirSync(out, {recursive:true});

function makeLabels() {
  const round = n => +n.toFixed(2);
  const countries = data("50m_admin_0_countries").map(({properties:p}) =>
    [p.NAME, round(p.LABEL_Y), round(p.LABEL_X), Math.max(2, round(2 ** (p.MIN_LABEL - 1.5)))]);
  const cities = data("50m_populated_places_simple").map(({geometry:g, properties:p}) =>
    [p.name, round(g.coordinates[1]), round(g.coordinates[0]), Math.max(5, 2 * p.scalerank)]);
  const order = (a,b) => a[3] - b[3];
  const labels = { countries: countries.filter(a => a[3] <= 20).sort(order), cities: cities.sort(order) };
  fs.writeFileSync(path.join(out, "labels.json"), JSON.stringify(labels) + "\n");
}

// Project once per resolution. Use simpler coastlines and fewer lakes at world scale.
function paths(name, width, polygon, maxRank = Infinity) {
  const unit = width/360;
  const lines = [];
  for (const {geometry:g, properties} of data(name)) {
    if (properties.scalerank > maxRank) continue;
    const shapes = g.type.startsWith("Multi") ? g.coordinates : [g.coordinates];
    for (const shape of shapes) {
      let min = width/2, max = 0;
      const rings = (polygon ? shape : [shape]).map(ring => ring.map(([lon,lat]) => {
        const x = (lon+180)*unit, y = (90-lat)*unit;
        min = Math.min(min,y);
        max = Math.max(max,y);
        return [x,y];
      }));
      lines.push({ min, max, rings });
    }
  }
  return lines;
}
async function render(width, filename) {
  const detail = !filename;
  const resolution = detail ? "10m_" : "50m_";
  const land = paths(resolution + "land",width,true);
  const water = paths("10m_lakes",width,true,detail ? 7 : 3);
  const boundaries = paths(resolution + "admin_0_boundary_lines_land",width,false);
  const states = paths("50m_admin_1_states_provinces_lines",width,false);
  const height = detail ? size : width/2;
  const line = detail ? 1.8 : width === 1600 ? .75 : 1.15;
  for (let row=0; row < (detail ? 8 : 1); row++) {
    const offset = row*height;
    const canvas = createCanvas(width,height), ctx = canvas.getContext("2d");
    ctx.lineJoin = "round";
    ctx.fillStyle = ocean;
    ctx.fillRect(0,0,width,height);
    function paint(shapes, fill, stroke, lineWidth) {
      ctx.lineWidth = lineWidth || 1;
      if (fill) ctx.fillStyle = fill;
      if (stroke) ctx.strokeStyle = stroke;
      for (const {min,max,rings} of shapes) {
        if (min > offset+height+2 || max < offset-2) continue;
        ctx.beginPath();
        for (const ring of rings) {
          let last;
          for (const [x,y] of ring) {
            if (last === undefined || Math.abs(x-last) > width/2) ctx.moveTo(x,y-offset);
            else ctx.lineTo(x,y-offset);
            last=x;
          }
          if (fill) ctx.closePath();
        }
        if (fill) ctx.fill("evenodd");
        if (stroke) ctx.stroke();
      }
    }
    paint(land,landColor);
    paint(states,null,"#d3d9d8",line*.75);
    paint(boundaries,null,"#b1c0c4",line);
    paint(water,ocean);
    if (!detail) {
      await sharp(canvas.toBuffer("image/png")).webp({lossless:true}).toFile(path.join(out,"..",filename));
      return;
    }
    for (let col=0; col<16; col++) {
      const bytes = ctx.getImageData(col*size,0,size,size).data;
      await sharp(Buffer.from(bytes.buffer), {raw:{width:size,height:size,channels:4}})
        .webp({lossless:true,effort:3}).toFile(path.join(out,row+"-"+col+".webp"));
    }
    console.log("Rendered latitude band", row+1, "of 8");
  }
}

async function build() {
  makeLabels();
  await render(1600,"atlas-overview.webp");
  await render(5400,"atlas-base.webp");
  await render(w);
}
build().catch(error => { console.error(error); process.exitCode = 1; });
