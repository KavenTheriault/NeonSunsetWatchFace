// Generates every asset of the "Neon Sunset" watch face from the Claude Design source ("Carbon" artboard).
//   cd tools/neon-sunset && bun install && bun gen.mjs
// Outputs into ../../resources and ../../source/NeonSunsetLayout.mc
import { Resvg } from "@resvg/resvg-js";
import opentype from "opentype.js";
import { PNG } from "pngjs";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const RES = path.join(ROOT, "resources");
const S = 416; // Venu 2 Plus screen size
const CX = S / 2;

const font = (f) => opentype.parse(fs.readFileSync(path.join(import.meta.dirname, "fonts", f)).buffer);
const anton = font("Anton-Regular.ttf");
const outfitMedium = font("Outfit-Medium.ttf");
const outfitSemiBold = font("Outfit-SemiBold.ttf");
const outfitBold = font("Outfit-Bold.ttf");

const mkdir = (d) => fs.mkdirSync(d, { recursive: true });
const render = (svg, width) =>
  new Resvg(svg, { fitTo: width ? { mode: "width", value: width } : { mode: "original" }, font: { loadSystemFonts: false } })
    .render()
    .asPng();
const writePng = (file, buf) => { mkdir(path.dirname(file)); fs.writeFileSync(file, buf); };

// ---------------------------------------------------------------- Background
// Gradient + carbon weave + vignette, exactly as the design.
function background() {
  const r = Math.hypot(CX, S - S * 0.46);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#33203f"/><stop offset="0.4" stop-color="#1d1029"/>
      <stop offset="0.75" stop-color="#0b0611"/><stop offset="1" stop-color="#050308"/>
    </linearGradient>
    <pattern id="wA" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45 ${CX} ${CX})">
      <rect width="3" height="8" fill="#000" fill-opacity="0.55"/>
    </pattern>
    <pattern id="wB" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45 ${CX} ${CX})">
      <rect width="3" height="8" fill="rgb(205,160,255)" fill-opacity="0.11"/>
    </pattern>
    <radialGradient id="vig" gradientUnits="userSpaceOnUse" cx="${CX}" cy="${S * 0.46}" r="${r}">
      <stop offset="0.45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.6"/>
    </radialGradient>
  </defs>
  <rect width="${S}" height="${S}" fill="url(#bg)"/>
  <rect width="${S}" height="${S}" fill="url(#wA)"/>
  <rect width="${S}" height="${S}" fill="url(#wB)"/>
  <rect width="${S}" height="${S}" fill="url(#vig)"/>
</svg>`;
  writePng(path.join(RES, "drawables/background.png"), render(svg));
}

// ---------------------------------------------------------------- Layout (CSS flow of the artboard)
// Column: padding-top 62 | date row 28 | +8 | time 126 (line-height 1) | +18 | stats 40 | +26 | icons 30
const TIME_SIZE = 126;
const ROW_DATE_CENTER = 62 + 28 / 2;           // 76
const TIME_TOP = 62 + 28 + 8;                   // 98
const ROW_STATS_CENTER = TIME_TOP + TIME_SIZE + 18 + 40 / 2; // 262
const ROW_ICONS_CENTER = TIME_TOP + TIME_SIZE + 18 + 40 + 26 + 30 / 2; // 323
const ICON_SIZE = 30, STAT_SIZE = 30;

// CSS "line-height: normal" baseline for a line box centered on `center`.
function cssBaseline(f, size, center) {
  const sc = size / f.unitsPerEm;
  const asc = f.tables.hhea.ascender, desc = f.tables.hhea.descender, gap = f.tables.hhea.lineGap;
  const box = (asc - desc + gap) * sc;
  return center - box / 2 + (gap * sc) / 2 + asc * sc;
}

// ---------------------------------------------------------------- Time digits
// Anton ${TIME_SIZE}px, gradient fill, 7px #6a1aa6 stroke underneath, drop-shadow(0 3px 10px rgba(0,0,0,.6)).
function timeDigits() {
  const size = TIME_SIZE, ls = 3, pad = 16;
  const sc = size / anton.unitsPerEm;
  const asc = anton.tables.hhea.ascender, desc = anton.tables.hhea.descender;
  const baseline = (size - (asc - desc) * sc) / 2 + asc * sc; // within the 140px line box
  const chars = "0123456789:".split("");
  const names = { ":": "colon" };
  const out = [];
  for (const ch of chars) {
    const g = anton.charToGlyph(ch);
    const adv = g.advanceWidth * sc;
    const w = Math.ceil(adv) + pad * 2;
    const h = size + pad * 2;
    const d = g.getPath(pad, pad + baseline, size).toPathData(3);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs>
    <linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="${pad}" x2="0" y2="${pad + size}">
      <stop offset="0.14" stop-color="#5b6bff"/><stop offset="0.36" stop-color="#b63cf2"/>
      <stop offset="0.56" stop-color="#ff2fa8"/><stop offset="0.74" stop-color="#ff7a6b"/>
      <stop offset="0.90" stop-color="#ffb347"/>
    </linearGradient>
    <filter id="sh" x="-50%" y="-50%" width="200%" height="200%">
      <feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#000" flood-opacity="0.6"/>
    </filter>
  </defs>
  <g filter="url(#sh)">
    <path d="${d}" fill="#6a1aa6" stroke="#6a1aa6" stroke-width="7" stroke-linejoin="miter"/>
    <path d="${d}" fill="url(#g)"/>
  </g>
</svg>`;
    const png = PNG.sync.read(render(svg));
    out.push({ ch, name: names[ch] ?? ch, png, adv });
  }
  // Crop all digits to the same vertical band (union of painted rows) to save memory.
  let top = Infinity, bottom = -1;
  for (const { png } of out)
    for (let y = 0; y < png.height; y++)
      for (let x = 0; x < png.width; x++)
        if (png.data[(y * png.width + x) * 4 + 3] > 2) { top = Math.min(top, y); bottom = Math.max(bottom, y); }
  const meta = [];
  for (const o of out) {
    const h = bottom - top + 1;
    const c = new PNG({ width: o.png.width, height: h });
    o.png.data.copy(c.data, 0, top * o.png.width * 4, (bottom + 1) * o.png.width * 4);
    writePng(path.join(RES, `drawables/time/digit_${o.name}.png`), PNG.sync.write(c));
    meta.push({ ch: o.ch, name: o.name, advance: Math.round(o.adv + ls) });
  }
  return { meta, pad, top: TIME_TOP - pad + top, letterSpacing: ls };
}

// ---------------------------------------------------------------- Date words
// Outfit SemiBold 22px, uppercase, letter-spacing .24em, white with
// text-shadow: 0 0 5px #d58cff, 0 0 14px #a83cf0. Rendered as whole words so the
// spacing, kerning and glow match the browser. Each image has PAD px around the line box.
const DATE_SIZE = 22, DATE_LS = 22 * 0.24, DATE_PAD = 20;
function textPath(f, text, size, ls, x, baseline) {
  const sc = size / f.unitsPerEm;
  const glyphs = f.stringToGlyphs(text);
  let d = "", pen = x;
  glyphs.forEach((g, i) => {
    d += g.getPath(pen, baseline, size).toPathData(3);
    pen += g.advanceWidth * sc + ls;
    if (i + 1 < glyphs.length) pen += f.getKerningValue(g, glyphs[i + 1]) * sc;
  });
  return { d, width: pen - x }; // width includes the trailing letter-spacing, like CSS
}
function dateImages() {
  const f = outfitSemiBold, size = DATE_SIZE, P = DATE_PAD;
  const sc = size / f.unitsPerEm;
  const { ascender: asc, descender: desc, lineGap: gap } = f.tables.hhea;
  const box = (asc - desc + gap) * sc;
  const baselineInBox = (gap * sc) / 2 + asc * sc;
  const H = Math.ceil(box) + P * 2;
  const words = [];
  const add = (kind, i, text) => words.push({ id: `Date${kind}${i}`, file: `date/${kind.toLowerCase()}_${i}.png`, kind, i, text });
  ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].forEach((t, i) => add("Dow", i + 1, t));
  ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"].forEach((t, i) => add("Month", i + 1, t));
  for (let d = 1; d <= 31; d++) add("Day", d, String(d));
  for (const w of words) {
    const { d, width } = textPath(f, w.text, size, DATE_LS, P, P + baselineInBox);
    w.advance = width;
    const W = Math.ceil(width) + P * 2;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <filter id="glow" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse">
      <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="b2"/>
      <feFlood flood-color="#a83cf0"/><feComposite in2="b2" operator="in" result="g2"/>
      <feGaussianBlur in="SourceAlpha" stdDeviation="2.5" result="b1"/>
      <feFlood flood-color="#d58cff"/><feComposite in2="b1" operator="in" result="g1"/>
      <feMerge><feMergeNode in="g2"/><feMergeNode in="g1"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <path d="${d}" fill="#ffffff" filter="url(#glow)"/>
</svg>`;
    writePng(path.join(RES, `drawables/${w.file}`), render(svg));
  }
  const xml = `<!-- GENERATED by tools/neon-sunset/gen.mjs. Do not edit by hand. -->
<drawables>
${words.map((w) => `    <bitmap id="${w.id}" filename="${w.file}" packingFormat="png" />`).join("\n")}
</drawables>
`;
  fs.writeFileSync(path.join(RES, "drawables/date.xml"), xml);
  const space = f.charToGlyph(" ").advanceWidth * sc + DATE_LS;
  return { words, top: ROW_DATE_CENTER - box / 2 - P, space };
}

// ---------------------------------------------------------------- Bitmap fonts (BMFont text format)
function bmfont({ f, size, chars, letterSpacing = 0, blur = 0, gain = 1, name }) {
  const sc = size / f.unitsPerEm;
  const asc = f.tables.hhea.ascender, desc = f.tables.hhea.descender;
  const base = Math.round(asc * sc);
  const lineHeight = Math.round((asc - desc) * sc);
  const pad = 1 + Math.ceil(blur * 3);
  const glyphs = [];
  for (const ch of chars) {
    const g = f.charToGlyph(ch);
    const bb = g.getBoundingBox();
    const empty = bb.x1 === bb.x2;
    const x0 = Math.floor(bb.x1 * sc), x1 = Math.ceil(bb.x2 * sc);
    const y0 = Math.floor(-bb.y2 * sc), y1 = Math.ceil(-bb.y1 * sc);
    glyphs.push({
      ch, g, empty,
      w: empty ? 1 : x1 - x0 + pad * 2, h: empty ? 1 : y1 - y0 + pad * 2,
      xoffset: empty ? 0 : x0 - pad, yoffset: empty ? 0 : base + y0 - pad,
      xadvance: Math.round(g.advanceWidth * sc + letterSpacing),
    });
  }
  // Shelf packing on a 256-wide page.
  const W = 256; let x = 0, y = 0, rowH = 0;
  for (const gl of glyphs) {
    if (x + gl.w + 1 > W) { x = 0; y += rowH + 1; rowH = 0; }
    gl.x = x; gl.y = y; x += gl.w + 1; rowH = Math.max(rowH, gl.h);
  }
  let H = 16; while (H < y + rowH + 1) H *= 2;
  const paths = glyphs.filter((gl) => !gl.empty).map((gl) => {
    const d = gl.g.getPath(gl.x - gl.xoffset, gl.y - gl.yoffset + base, size).toPathData(3);
    return `<path d="${d}" fill="#fff"/>`;
  }).join("\n");
  const filter = blur ? `<filter id="b" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="${blur}"/></filter>` : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>${filter}</defs>
<g ${blur ? 'filter="url(#b)"' : ""}>${paths}</g></svg>`;
  const rgba = PNG.sync.read(render(svg));
  const gray = new PNG({ width: W, height: H, colorType: 0, inputColorType: 0, inputHasAlpha: false });
  gray.data = Buffer.alloc(W * H);
  for (let i = 0; i < W * H; i++) gray.data[i] = Math.min(255, Math.round(rgba.data[i * 4 + 3] * gain));
  const pngName = `${name}_0.png`;
  fs.writeFileSync(path.join(RES, "resource/fonts", pngName), PNG.sync.write(gray, { colorType: 0, inputColorType: 0, inputHasAlpha: false }));
  const lines = [
    `info face="${name}" size=${size} bold=0 italic=0 charset="" unicode=1 stretchH=100 smooth=1 aa=1 padding=0,0,0,0 spacing=1,1 outline=0`,
    `common lineHeight=${lineHeight} base=${base} scaleW=${W} scaleH=${H} pages=1 packed=0 alphaChnl=1 redChnl=0 greenChnl=0 blueChnl=0`,
    `page id=0 file="${pngName}"`,
    `chars count=${glyphs.length}`,
    ...glyphs.map((gl) => `char id=${gl.ch.codePointAt(0)} x=${gl.x} y=${gl.y} width=${gl.w} height=${gl.h} xoffset=${gl.xoffset} yoffset=${gl.yoffset} xadvance=${gl.xadvance} page=0 chnl=15`),
  ];
  fs.writeFileSync(path.join(RES, "resource/fonts", `${name}.fnt`), lines.join("\n") + "\n");
  return { base, lineHeight };
}

// ---------------------------------------------------------------- Icons (30px line icons from the artboard, 24-unit viewBox scaled up)
const ICONS = {
  heart: ["#ff4fa3", '<path d="M12 20.5C5 15.5 2.5 12 2.5 8.6A4.6 4.6 0 0 1 12 6.6A4.6 4.6 0 0 1 21.5 8.6C21.5 12 19 15.5 12 20.5Z"/><path d="M6 11.5h3l1.5-3l2.5 6l1.5-3h3.5"/>'],
  bluetooth: ["#8c96ff", '<path d="M7 7.5L17 16.5L12 21V3L17 7.5L7 16.5"/>'],
  alarm: ["#c96bff", '<circle cx="12" cy="13.5" r="7"/><path d="M12 10v3.5l2.5 1.5M4 5.5L7 3M20 5.5L17 3"/>'],
  dnd: ["#ff4fa3", '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4A6.8 6.8 0 0 0 20 14.5Z"/>'],
  notification: ["#ffb347", '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3.5 7.5L12 13.5L20.5 7.5"/>'],
};
const BATTERY_BARS = ["M6 10.5v3", "M9.5 10.5v3", "M13 10.5v3"];
function icons() {
  const draw = (name, color, body) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ICON_SIZE}" height="${ICON_SIZE}" viewBox="0 0 24 24"><g fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
    writePng(path.join(RES, `drawables/icons/${name}.png`), render(svg));
  };
  for (const [name, [color, body]] of Object.entries(ICONS)) draw(name, color, body);
  for (let n = 0; n <= 3; n++)
    draw(`battery_${n}`, "#9aa4ff", `<rect x="2" y="7" width="17" height="10" rx="2.5"/><path d="M22 10.5v3${BATTERY_BARS.slice(0, n).map((b) => " " + b).join("")}"/>`);
}

// ---------------------------------------------------------------- Run
background();
const time = timeDigits();
mkdir(path.join(RES, "resource/fonts"));
const date = dateImages();
const stat = bmfont({ f: outfitBold, size: STAT_SIZE, chars: "0123456789-°% ".split(""), name: `outfit_stat_${STAT_SIZE}` });
icons();

// ---------------------------------------------------------------- Weather icons
// Lucide (ISC license, https://lucide.dev) line icons, drawn with the same stroke as the design's icons.
const WEATHER = ["sun", "moon", "cloud-sun", "cloud-moon", "cloud", "cloudy", "cloud-drizzle", "cloud-rain",
  "cloud-rain-wind", "cloud-sun-rain", "cloud-moon-rain", "cloud-snow", "snowflake", "cloud-hail",
  "cloud-lightning", "wind", "cloud-fog", "haze", "tornado"];
const wxId = (n) => "Weather" + n.split("-").map((s) => s[0].toUpperCase() + s.slice(1)).join("");
function weatherIcons() {
  for (const n of WEATHER) {
    const src = fs.readFileSync(path.join(import.meta.dirname, "node_modules/lucide-static/icons", `${n}.svg`), "utf8");
    const body = src.slice(src.indexOf(">", src.indexOf("<svg")) + 1, src.lastIndexOf("</svg>"));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ICON_SIZE}" height="${ICON_SIZE}" viewBox="0 0 24 24"><g fill="none" stroke="#ffb347" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
    writePng(path.join(RES, `drawables/weather/${n}.png`), render(svg));
  }
  fs.writeFileSync(path.join(RES, "drawables/weather.xml"), `<!-- GENERATED by tools/neon-sunset/gen.mjs. Do not edit by hand. -->
<drawables>
${WEATHER.map((n) => `    <bitmap id="${wxId(n)}" filename="weather/${n}.png" packingFormat="png" />`).join("\n")}
</drawables>
`);
}
weatherIcons();

const dateArr = (kind) => date.words.filter((w) => w.kind === kind);
const statBaseline = cssBaseline(outfitBold, STAT_SIZE, ROW_STATS_CENTER);

const mc = `// GENERATED by tools/neon-sunset/gen.mjs. Do not edit by hand.
import Toybox.Lang;

module NeonSunsetLayout {
    const CENTER_X = ${CX};

    // Date row: pre-rendered words (text + glow), ${DATE_PAD}px transparent padding all around.
    // Advances are the CSS widths of each word, trailing letter-spacing included.
    const DATE_Y = ${Math.round(date.top)};
    const DATE_PAD = ${DATE_PAD};
    const DATE_GAP = 14;
    const DATE_SPACE = ${date.space.toFixed(2)};
    const DATE_DOW_ADVANCE = [${dateArr("Dow").map((w) => w.advance.toFixed(2)).join(", ")}];
    const DATE_MONTH_ADVANCE = [${dateArr("Month").map((w) => w.advance.toFixed(2)).join(", ")}];
    const DATE_DAY_ADVANCE = [${dateArr("Day").map((w) => w.advance.toFixed(2)).join(", ")}];

    // Resource ids, indexed by (Gregorian FORMAT_SHORT value - 1)
    function dateDowId(i as Number) as ResourceId {
        return [${dateArr("Dow").map((w) => `Rez.Drawables.${w.id}`).join(", ")}][i];
    }
    function dateMonthId(i as Number) as ResourceId {
        return [${dateArr("Month").map((w) => `Rez.Drawables.${w.id}`).join(", ")}][i];
    }
    function dateDayId(i as Number) as ResourceId {
        return [${dateArr("Day").map((w) => `Rez.Drawables.${w.id}`).join(", ")}][i];
    }

    // Time: one bitmap per glyph, ${time.pad}px transparent padding left and right
    const TIME_Y = ${time.top};
    const TIME_PAD = ${time.pad};
    const TIME_CHARS = "${time.meta.map((m) => m.ch).join("")}";
    const TIME_ADVANCE = [${time.meta.map((m) => m.advance).join(", ")}];

    // Stats row: icon ${ICON_SIZE} + gap 7 + value, groups 22 apart
    const STATS_CENTER_Y = ${ROW_STATS_CENTER};
    // -1: Connect IQ draws bitmap-font text ~1px lower than the CSS baseline (measured in the simulator),
    // which put the digits below the icon centers
    const STATS_TEXT_Y = ${Math.round(statBaseline - stat.base) - 1};
    const STATS_ICON_GAP = 7;
    const STATS_GROUP_GAP = 22;

    // Status icons row
    const ICONS_CENTER_Y = ${ROW_ICONS_CENTER};
    const ICONS_GAP = 20;
    const ICON_SIZE = ${ICON_SIZE};

    // Weather icons (index constants for weatherIconId)
${WEATHER.map((n, i) => `    const WX_${n.toUpperCase().replace(/-/g, "_")} = ${i};`).join("\n")}
    function weatherIconId(i as Number) as ResourceId {
        return [${WEATHER.map((n) => `Rez.Drawables.${wxId(n)}`).join(", ")}][i];
    }
}
`;
fs.writeFileSync(path.join(ROOT, "source/NeonSunsetLayout.mc"), mc);
console.log("done", { time: time.meta, date, stat });
